
from datetime import date, datetime, timedelta
from decimal import Decimal
from collections import defaultdict
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from leaves.leave_types import LeaveType
from leaves.leave_balances import LeaveBalance
from leaves.leave_requests import LeaveRequest

from comp_off.comp_off_balances import CompOffBalance
from comp_off.comp_off_transactions import CompOffTransaction

from leaves.schemas import (
    LeaveTypeCreate,
    ManagerLeaveReview,
    HRLeaveReview
)


HALF_DAY = Decimal("0.50")
FULL_DAY = Decimal("1.00")
ZERO = Decimal("0.00")

IST = ZoneInfo("Asia/Kolkata")


# --------------------------------------------------
# Helper: Get current date in IST
# --------------------------------------------------

def get_today_ist():
    return datetime.now(IST).date()


# --------------------------------------------------
# Automatically expire unreviewed leave requests
# --------------------------------------------------

def expire_pending_leave_requests(db: Session):

    today = get_today_ist()

    try:

        expired_count = db.query(LeaveRequest).filter(
            LeaveRequest.status == "pending",
            LeaveRequest.start_date <= today,
            LeaveRequest.manager_status.is_(None),
            LeaveRequest.hr_status.is_(None)
        ).update(
            {
                LeaveRequest.status: "expired"
            },
            synchronize_session=False
        )

        if expired_count > 0:
            db.commit()

        return expired_count

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# Helper: Normalize leave type name
# --------------------------------------------------

def normalize_leave_name(leave_type: LeaveType) -> str:
    return leave_type.leave_name.strip().lower().replace("-", " ")


# --------------------------------------------------
# Helper: Identify Casual Leave
# --------------------------------------------------

def is_casual_leave(leave_type: LeaveType) -> bool:
    return normalize_leave_name(leave_type) == "casual leave"


# --------------------------------------------------
# Helper: Identify Sick Leave
# --------------------------------------------------

def is_sick_leave(leave_type: LeaveType) -> bool:
    return normalize_leave_name(leave_type) == "sick leave"


# --------------------------------------------------
# Helper: Check supported leave types
# --------------------------------------------------

def is_supported_leave_type(leave_type: LeaveType) -> bool:
    return (
        is_casual_leave(leave_type)
        or is_sick_leave(leave_type)
    )


# --------------------------------------------------
# Helper: Identify leave types that allow half-day
# --------------------------------------------------

def allows_half_day(leave_type: LeaveType) -> bool:
    return is_supported_leave_type(leave_type)


# --------------------------------------------------
# Helper: Calculate working days (Monday to Friday)
# --------------------------------------------------

def calculate_working_days(start_date: date, end_date: date):

    total_days = 0
    current_date = start_date

    while current_date <= end_date:

        if current_date.weekday() < 5:
            total_days += 1

        current_date += timedelta(days=1)

    return Decimal(str(total_days))


# --------------------------------------------------
# Helper: Calculate working days separately for each year
# --------------------------------------------------

def calculate_yearly_working_days(start_date: date, end_date: date):

    yearly_days = defaultdict(int)
    current_date = start_date

    while current_date <= end_date:

        if current_date.weekday() < 5:
            yearly_days[current_date.year] += 1

        current_date += timedelta(days=1)

    return yearly_days


# --------------------------------------------------
# Helper: Automatically create missing CL and SL balances
# --------------------------------------------------

def ensure_employee_leave_balances(
    db: Session,
    employee_id: int,
    leave_year: int
):

    try:

        leave_types = db.query(LeaveType).filter(
            LeaveType.is_active == True
        ).all()

        existing_balances = db.query(LeaveBalance).filter(
            LeaveBalance.employee_id == employee_id,
            LeaveBalance.leave_year == leave_year
        ).all()

        existing_type_ids = {
            balance.leave_type_id
            for balance in existing_balances
        }

        new_balances = []

        for leave_type in leave_types:

            if not is_supported_leave_type(leave_type):
                continue

            if leave_type.leave_type_id in existing_type_ids:
                continue

            default_days = Decimal(
                str(leave_type.default_days or 0)
            )

            new_balance = LeaveBalance(
                employee_id=employee_id,
                leave_type_id=leave_type.leave_type_id,
                leave_year=leave_year,
                allocated_days=default_days,
                used_days=ZERO
            )

            new_balances.append(new_balance)

        if new_balances:
            db.add_all(new_balances)
            db.commit()

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 1. Get all active leave types
# --------------------------------------------------

def get_all_leave_types(db: Session):

    return db.query(LeaveType).filter(
        LeaveType.is_active == True
    ).all()


# --------------------------------------------------
# 2. Get leave type by ID
# --------------------------------------------------

def get_leave_type_by_id(db: Session, leave_type_id: int):

    return db.query(LeaveType).filter(
        LeaveType.leave_type_id == leave_type_id
    ).first()


# --------------------------------------------------
# 3. Create a leave type
# --------------------------------------------------

def create_leave_type(db: Session, leave_data: LeaveTypeCreate):

    try:

        if leave_data.requires_certificate:

            if leave_data.certificate_after_days is None:
                raise ValueError(
                    "Please specify after how many leave days "
                    "a medical certificate is required"
                )

            if leave_data.certificate_after_days < 1:
                raise ValueError(
                    "Certificate threshold must be at least 1 day"
                )

        else:
            leave_data.certificate_after_days = None

        new_leave_type = LeaveType(
            leave_name=leave_data.leave_name.strip(),
            description=leave_data.description,
            default_days=leave_data.default_days,
            requires_certificate=leave_data.requires_certificate,
            certificate_after_days=leave_data.certificate_after_days,
            is_active=True
        )

        db.add(new_leave_type)
        db.commit()
        db.refresh(new_leave_type)

        return new_leave_type

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 4. Update leave type details (HR)
# --------------------------------------------------

def update_leave_type(
    db: Session,
    leave_type_id: int,
    leave_data
):

    try:

        leave_type = get_leave_type_by_id(db, leave_type_id)

        if leave_type is None:
            raise ValueError("Leave type not found")

        data = leave_data.model_dump(exclude_unset=True)

        if "leave_name" in data:
            data["leave_name"] = data["leave_name"].strip()

        requires_certificate = data.get(
            "requires_certificate",
            leave_type.requires_certificate
        )

        certificate_after_days = data.get(
            "certificate_after_days",
            leave_type.certificate_after_days
        )

        if requires_certificate:

            if certificate_after_days is None:
                raise ValueError(
                    "Please specify the certificate threshold"
                )

            if certificate_after_days < 1:
                raise ValueError(
                    "Certificate threshold must be at least 1 day"
                )

        else:
            data["certificate_after_days"] = None

        for key, value in data.items():

            if hasattr(leave_type, key):
                setattr(leave_type, key, value)

        db.commit()
        db.refresh(leave_type)

        return leave_type

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 5. Activate / Deactivate leave type (HR)
# --------------------------------------------------

def update_leave_type_status(
    db: Session,
    leave_type_id: int,
    is_active: bool
):

    try:

        leave_type = get_leave_type_by_id(db, leave_type_id)

        if leave_type is None:
            raise ValueError("Leave type not found")

        leave_type.is_active = is_active

        db.commit()
        db.refresh(leave_type)

        return leave_type

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 6. Get leave balances for an employee
# --------------------------------------------------

def get_employee_leave_balances(
    db: Session,
    employee_id: int,
    leave_year: int
):

    ensure_employee_leave_balances(
        db,
        employee_id,
        leave_year
    )

    return db.query(LeaveBalance).filter(
        LeaveBalance.employee_id == employee_id,
        LeaveBalance.leave_year == leave_year
    ).all()


# --------------------------------------------------
# 7. Get employee leave balances with leave type details
# --------------------------------------------------

def get_employee_leave_balance_details(
    db: Session,
    employee_id: int,
    leave_year: int
):

    ensure_employee_leave_balances(
        db,
        employee_id,
        leave_year
    )

    balances = db.query(
        LeaveBalance,
        LeaveType.leave_name
    ).join(
        LeaveType,
        LeaveBalance.leave_type_id == LeaveType.leave_type_id
    ).filter(
        LeaveBalance.employee_id == employee_id,
        LeaveBalance.leave_year == leave_year
    ).all()

    result = []

    for balance, leave_name in balances:

        result.append({
            "leave_type_id": balance.leave_type_id,
            "leave_name": leave_name,
            "allocated_days": balance.allocated_days,
            "used_days": balance.used_days,
            "available_days": (
                balance.allocated_days - balance.used_days
            )
        })

    return result


# --------------------------------------------------
# 8. Update individual employee leave allocation (HR)
# --------------------------------------------------

def update_employee_leave_balance(
    db: Session,
    employee_id: int,
    leave_type_id: int,
    leave_year: int,
    allocated_days: Decimal
):

    try:

        if allocated_days < ZERO:
            raise ValueError(
                "Allocated leave days cannot be negative"
            )

        leave_type = get_leave_type_by_id(db, leave_type_id)

        if leave_type is None:
            raise ValueError("Leave type not found")

        if not leave_type.is_active:
            raise ValueError("Cannot allocate an inactive leave type")

        balance = db.query(LeaveBalance).filter(
            LeaveBalance.employee_id == employee_id,
            LeaveBalance.leave_type_id == leave_type_id,
            LeaveBalance.leave_year == leave_year
        ).with_for_update().first()

        if balance is None:

            balance = LeaveBalance(
                employee_id=employee_id,
                leave_type_id=leave_type_id,
                leave_year=leave_year,
                allocated_days=allocated_days,
                used_days=ZERO
            )

            db.add(balance)

        else:

            balance.allocated_days = allocated_days

        db.commit()
        db.refresh(balance)

        return balance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 9. Get all leave requests
# --------------------------------------------------

def get_all_leave_requests(db: Session):

    expire_pending_leave_requests(db)

    return db.query(LeaveRequest).order_by(
        LeaveRequest.created_at.desc()
    ).all()


# --------------------------------------------------
# 10. Get one leave request
# --------------------------------------------------

def get_leave_request_by_id(db: Session, leave_request_id: int):

    expire_pending_leave_requests(db)

    return db.query(LeaveRequest).filter(
        LeaveRequest.leave_request_id == leave_request_id
    ).first()


# --------------------------------------------------
# 11. Get leave requests for an employee
# --------------------------------------------------

def get_employee_leave_requests(db: Session, employee_id: int):

    expire_pending_leave_requests(db)

    return db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id
    ).order_by(
        LeaveRequest.created_at.desc()
    ).all()


# --------------------------------------------------
# 12. Create a leave request
# --------------------------------------------------

def create_leave_request(
    db: Session,
    leave_data,
    employee_id: int,
    applied_by: int,
    allow_today: bool = False
):

    today = get_today_ist()

    try:

        if leave_data.start_date > leave_data.end_date:
            raise ValueError("Start date cannot be after end date")

        if leave_data.start_date < today:
            raise ValueError("Past leave dates are not allowed")

        if not allow_today and leave_data.start_date <= today:
            raise ValueError(
                "Employees can request leave only for future dates"
            )

        if leave_data.start_date.year != leave_data.end_date.year:
            raise ValueError(
                "Leave requests must be within the same calendar year"
            )

        leave_type = get_leave_type_by_id(
            db,
            leave_data.leave_type_id
        )

        if leave_type is None or not leave_type.is_active:
            raise ValueError("Invalid or inactive leave type")

        if not is_supported_leave_type(leave_type):
            raise ValueError(
                "Only Casual Leave and Sick Leave are supported"
            )

        is_half_day = getattr(leave_data, "is_half_day", False)
        half_day_period = getattr(leave_data, "half_day_period", None)

        if is_half_day:

            if not allows_half_day(leave_type):
                raise ValueError(
                    "Half-day leave is allowed only for Casual Leave "
                    "and Sick Leave"
                )

            if leave_data.start_date != leave_data.end_date:
                raise ValueError(
                    "Half-day leave must be requested for a single date"
                )

            if leave_data.start_date.weekday() >= 5:
                raise ValueError(
                    "Half-day leave can only be requested on working days"
                )

            if half_day_period not in ["first_half", "second_half"]:
                raise ValueError(
                    "Please select First Half or Second Half"
                )

            total_days = HALF_DAY

        else:

            if half_day_period is not None:
                raise ValueError(
                    "Half-day period must be empty for a full-day request"
                )

            total_days = calculate_working_days(
                leave_data.start_date,
                leave_data.end_date
            )

            if total_days <= ZERO:
                raise ValueError(
                    "Selected dates contain no working days"
                )

        overlapping_request = db.query(LeaveRequest).filter(
            LeaveRequest.employee_id == employee_id,
            LeaveRequest.status.in_(["pending", "approved"]),
            LeaveRequest.start_date <= leave_data.end_date,
            LeaveRequest.end_date >= leave_data.start_date
        ).first()

        if overlapping_request:
            raise ValueError(
                "An overlapping pending or approved leave request already exists"
            )

        leave_year = leave_data.start_date.year

        ensure_employee_leave_balances(
            db,
            employee_id,
            leave_year
        )

        balance = db.query(LeaveBalance).filter(
            LeaveBalance.employee_id == employee_id,
            LeaveBalance.leave_type_id == leave_data.leave_type_id,
            LeaveBalance.leave_year == leave_year
        ).first()

        if balance is None:
            raise ValueError(
                f"Leave balance not found for year {leave_year}"
            )

        new_request = LeaveRequest(
            employee_id=employee_id,
            leave_type_id=leave_data.leave_type_id,
            start_date=leave_data.start_date,
            end_date=leave_data.end_date,
            total_days=total_days,
            is_half_day=is_half_day,
            half_day_period=half_day_period,
            paid_days=ZERO,
            lop_days=ZERO,
            comp_off_days_used=ZERO,
            leave_balance_days_used=ZERO,
            reason=leave_data.reason,
            status="pending",
            applied_by=applied_by,
            medical_certificate_path=None
        )

        db.add(new_request)
        db.commit()
        db.refresh(new_request)

        return new_request

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 13. Manager review
# --------------------------------------------------

def manager_review_leave_request(
    db: Session,
    leave_request_id: int,
    review_data: ManagerLeaveReview,
    reviewer_id: int
):

    try:

        expire_pending_leave_requests(db)

        leave_request = db.query(LeaveRequest).filter(
            LeaveRequest.leave_request_id == leave_request_id
        ).with_for_update().first()

        if leave_request is None:
            raise ValueError("Leave request not found")

        if leave_request.status != "pending":
            raise ValueError(
                "Only pending leave requests can be reviewed"
            )

        if leave_request.manager_status is not None:
            raise ValueError(
                "Manager has already reviewed this leave request"
            )

        if leave_request.hr_status is not None:
            raise ValueError(
                "HR has already reviewed this leave request"
            )

        leave_request.manager_status = review_data.status
        leave_request.manager_reviewed_by = reviewer_id
        leave_request.manager_reviewed_at = datetime.now(IST)
        leave_request.manager_comments = review_data.comments

        db.commit()
        db.refresh(leave_request)

        return leave_request

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 14. Apply leave balance deductions after HR approval
# --------------------------------------------------

def apply_approved_leave_balance_deductions(
    db: Session,
    leave_request: LeaveRequest,
    reviewer_id: int
):

    leave_type = get_leave_type_by_id(
        db,
        leave_request.leave_type_id
    )

    if leave_type is None or not leave_type.is_active:
        raise ValueError("Invalid or inactive leave type")

    if not is_supported_leave_type(leave_type):
        raise ValueError(
            "Only Casual Leave and Sick Leave are supported"
        )

    if (
        leave_type.requires_certificate
        and not leave_request.medical_certificate_path
        and leave_type.certificate_after_days is not None
        and leave_request.total_days > (
            Decimal(str(leave_type.certificate_after_days))
        )
    ):
        raise ValueError(
            "Medical certificate is required for this leave type"
        )

    requested_days = Decimal(str(leave_request.total_days))

    leave_year = leave_request.start_date.year

    ensure_employee_leave_balances(
        db,
        leave_request.employee_id,
        leave_year
    )

    balance = db.query(LeaveBalance).filter(
        LeaveBalance.employee_id == leave_request.employee_id,
        LeaveBalance.leave_type_id == leave_request.leave_type_id,
        LeaveBalance.leave_year == leave_year
    ).with_for_update().first()

    if balance is None:
        raise ValueError(
            f"Leave balance not found for year {leave_year}"
        )

    available_leave_days = max(
        Decimal(str(balance.allocated_days))
        - Decimal(str(balance.used_days)),
        ZERO
    )

    comp_off_days_used = ZERO
    leave_balance_days_used = ZERO

    if is_casual_leave(leave_type):

        comp_balance = db.query(CompOffBalance).filter(
            CompOffBalance.employee_id == leave_request.employee_id
        ).with_for_update().first()

        if comp_balance is not None:

            available_comp_off = max(
                Decimal(str(comp_balance.granted_days))
                - Decimal(str(comp_balance.used_days)),
                ZERO
            )

            comp_off_days_used = min(
                requested_days,
                available_comp_off
            )

            if comp_off_days_used > ZERO:

                comp_balance.used_days = (
                    Decimal(str(comp_balance.used_days))
                    + comp_off_days_used
                )

                transaction = CompOffTransaction(
                    employee_id=leave_request.employee_id,
                    transaction_type="used",
                    days=comp_off_days_used,
                    reason=(
                        f"Comp-Off used for Casual Leave request "
                        f"#{leave_request.leave_request_id}"
                    ),
                    created_by=reviewer_id
                )

                db.add(transaction)

        remaining_days = (
            requested_days - comp_off_days_used
        )

        leave_balance_days_used = min(
            remaining_days,
            available_leave_days
        )

    elif is_sick_leave(leave_type):

        leave_balance_days_used = min(
            requested_days,
            available_leave_days
        )

    balance.used_days = (
        Decimal(str(balance.used_days))
        + leave_balance_days_used
    )

    paid_days = (
        comp_off_days_used + leave_balance_days_used
    )

    lop_days = requested_days - paid_days

    leave_request.comp_off_days_used = comp_off_days_used
    leave_request.leave_balance_days_used = (
        leave_balance_days_used
    )

    leave_request.paid_days = paid_days
    leave_request.lop_days = lop_days


# --------------------------------------------------
# 15. HR final review
# --------------------------------------------------

def hr_review_leave_request(
    db: Session,
    leave_request_id: int,
    review_data: HRLeaveReview,
    reviewer_id: int
):

    try:

        expire_pending_leave_requests(db)

        leave_request = db.query(LeaveRequest).filter(
            LeaveRequest.leave_request_id == leave_request_id
        ).with_for_update().first()

        if leave_request is None:
            raise ValueError("Leave request not found")

        if leave_request.status != "pending":
            raise ValueError(
                "Only pending leave requests can receive HR review"
            )

        if leave_request.manager_status is None:
            raise ValueError(
                "Manager must review this leave request first"
            )

        if leave_request.hr_status is not None:
            raise ValueError(
                "HR has already reviewed this leave request"
            )

        if review_data.status == "approved":

            apply_approved_leave_balance_deductions(
                db,
                leave_request,
                reviewer_id
            )

        else:

            leave_request.paid_days = ZERO
            leave_request.lop_days = ZERO
            leave_request.comp_off_days_used = ZERO
            leave_request.leave_balance_days_used = ZERO

        leave_request.hr_status = review_data.status
        leave_request.hr_reviewed_by = reviewer_id
        leave_request.hr_reviewed_at = datetime.now(IST)
        leave_request.hr_comments = review_data.comments

        leave_request.status = review_data.status

        leave_request.reviewed_by = reviewer_id
        leave_request.reviewed_at = datetime.now(IST)
        leave_request.comments = review_data.comments

        db.commit()
        db.refresh(leave_request)

        return leave_request

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 16. Cancel an employee leave request
# --------------------------------------------------

def cancel_leave_request(
    db: Session,
    leave_request_id: int,
    employee_id: int
):

    try:

        expire_pending_leave_requests(db)

        leave_request = db.query(LeaveRequest).filter(
            LeaveRequest.leave_request_id == leave_request_id,
            LeaveRequest.employee_id == employee_id
        ).with_for_update().first()

        if leave_request is None:
            raise ValueError("Leave request not found")

        if leave_request.status not in ["pending", "approved"]:
            raise ValueError(
                "Only pending or approved leave requests can be cancelled"
            )

        if leave_request.status == "approved":

            comp_off_days_used = Decimal(
                str(leave_request.comp_off_days_used or ZERO)
            )

            leave_balance_days_used = Decimal(
                str(leave_request.leave_balance_days_used or ZERO)
            )

            if comp_off_days_used > ZERO:

                comp_balance = db.query(CompOffBalance).filter(
                    CompOffBalance.employee_id == employee_id
                ).with_for_update().first()

                if comp_balance is None:
                    raise ValueError("Comp-Off balance not found")

                current_used = Decimal(str(comp_balance.used_days))

                if current_used < comp_off_days_used:
                    raise ValueError(
                        "Comp-Off balance is inconsistent; "
                        "restoration cannot be completed"
                    )

                comp_balance.used_days = (
                    current_used - comp_off_days_used
                )

                transaction = CompOffTransaction(
                    employee_id=employee_id,
                    transaction_type="restored",
                    days=comp_off_days_used,
                    reason=(
                        f"Comp-Off restored after cancelling "
                        f"leave request #{leave_request.leave_request_id}"
                    ),
                    created_by=employee_id
                )

                db.add(transaction)

            if leave_balance_days_used > ZERO:

                leave_year = leave_request.start_date.year

                balance = db.query(LeaveBalance).filter(
                    LeaveBalance.employee_id == employee_id,
                    LeaveBalance.leave_type_id == leave_request.leave_type_id,
                    LeaveBalance.leave_year == leave_year
                ).with_for_update().first()

                if balance is None:
                    raise ValueError(
                        f"Leave balance not found for year {leave_year}"
                    )

                current_used = Decimal(str(balance.used_days))

                if current_used < leave_balance_days_used:
                    raise ValueError(
                        "Leave balance is inconsistent; "
                        "restoration cannot be completed"
                    )

                balance.used_days = (
                    current_used - leave_balance_days_used
                )

        leave_request.status = "cancelled"

        db.commit()
        db.refresh(leave_request)

        return leave_request

    except Exception:
        db.rollback()
        raise