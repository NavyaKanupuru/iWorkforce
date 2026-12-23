
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from wfh.wfh_requests import WFHRequest
from wfh.schemas import WFHRequestCreate, WFHRequestReview
from leaves.leave_requests import LeaveRequest
from employees.employees import Employee


# --------------------------------------------------
# 0. Indian Standard Time (IST)
# --------------------------------------------------

IST = ZoneInfo("Asia/Kolkata")


def get_today_ist():
    return datetime.now(IST).date()


# --------------------------------------------------
# 1. Expire unreviewed WFH requests
# --------------------------------------------------

def expire_pending_wfh_requests(db: Session):

    today = get_today_ist()

    expired_count = db.query(WFHRequest).filter(
        WFHRequest.status == "pending",
        WFHRequest.start_date <= today,
        WFHRequest.manager_status.is_(None),
        WFHRequest.hr_status.is_(None)
    ).update(
        {
            WFHRequest.status: "expired"
        },
        synchronize_session=False
    )

    if expired_count > 0:
        db.commit()

    return expired_count


# --------------------------------------------------
# 2. Check working-day overlap
# --------------------------------------------------

def has_working_day_overlap(start1, end1, start2, end2):

    overlap_start = max(start1, start2)
    overlap_end = min(end1, end2)

    if overlap_start > overlap_end:
        return False

    current_date = overlap_start

    while current_date <= overlap_end:

        if current_date.weekday() < 5:
            return True

        current_date += timedelta(days=1)

    return False


# --------------------------------------------------
# 3. Get all WFH requests
# --------------------------------------------------

def get_all_wfh_requests(db: Session):

    expire_pending_wfh_requests(db)

    return db.query(WFHRequest).order_by(
        WFHRequest.created_at.desc()
    ).all()


# --------------------------------------------------
# 4. Get WFH request by ID
# --------------------------------------------------

def get_wfh_request_by_id(
    db: Session,
    wfh_request_id: int
):

    expire_pending_wfh_requests(db)

    return db.query(WFHRequest).filter(
        WFHRequest.wfh_request_id == wfh_request_id
    ).first()


# --------------------------------------------------
# 5. Get employee WFH requests
# --------------------------------------------------

def get_employee_wfh_requests(
    db: Session,
    employee_id: int
):

    expire_pending_wfh_requests(db)

    return db.query(WFHRequest).filter(
        WFHRequest.employee_id == employee_id
    ).order_by(
        WFHRequest.created_at.desc()
    ).all()


# --------------------------------------------------
# 6. Validate WFH dates
# --------------------------------------------------

def validate_wfh_dates(
    db: Session,
    employee_id: int,
    start_date: date,
    end_date: date,
    exclude_request_id: int = None
):

    # Expire old unreviewed requests before checking overlap.
    expire_pending_wfh_requests(db)

    # Check existing pending or approved WFH requests.
    query = db.query(WFHRequest).filter(
        WFHRequest.employee_id == employee_id,
        WFHRequest.status.in_(["pending", "approved"]),
        WFHRequest.start_date <= end_date,
        WFHRequest.end_date >= start_date
    )

    if exclude_request_id is not None:

        query = query.filter(
            WFHRequest.wfh_request_id != exclude_request_id
        )

    existing_wfh = query.all()

    for request in existing_wfh:

        if has_working_day_overlap(
            start_date,
            end_date,
            request.start_date,
            request.end_date
        ):

            raise ValueError(
                "This employee already has a pending or approved "
                "WFH request for overlapping working days"
            )

    # Check approved leave requests.
    approved_leaves = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id,
        LeaveRequest.status == "approved",
        LeaveRequest.start_date <= end_date,
        LeaveRequest.end_date >= start_date
    ).all()

    for leave in approved_leaves:

        if has_working_day_overlap(
            start_date,
            end_date,
            leave.start_date,
            leave.end_date
        ):

            raise ValueError(
                "WFH cannot be requested on dates with approved leave"
            )


# --------------------------------------------------
# 7. Create WFH request
# --------------------------------------------------

def create_wfh_request(
    db: Session,
    employee_id: int,
    applied_by: int,
    wfh_data: WFHRequestCreate,
    allow_today: bool = False
):

    today = get_today_ist()

    if wfh_data.start_date > wfh_data.end_date:

        raise ValueError(
            "Start date cannot be after end date"
        )

    if wfh_data.start_date < today:

        raise ValueError(
            "Past WFH dates are not allowed"
        )

    if not allow_today and wfh_data.start_date <= today:

        raise ValueError(
            "Employees can request WFH only for future dates"
        )

    # Check working days.
    working_days = 0
    current_date = wfh_data.start_date

    while current_date <= wfh_data.end_date:

        if current_date.weekday() < 5:
            working_days += 1

        current_date += timedelta(days=1)

    if working_days == 0:

        raise ValueError(
            "Selected dates contain no working days"
        )

    # Validate overlapping requests.
    validate_wfh_dates(
        db=db,
        employee_id=employee_id,
        start_date=wfh_data.start_date,
        end_date=wfh_data.end_date
    )

    # Get employee details.
    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if employee is None:

        raise ValueError("Employee not found")

    # A manager's own WFH request goes directly to HR.
    manager_approval_required = (
        employee.role != "manager"
    )

    new_request = WFHRequest(
        employee_id=employee_id,
        start_date=wfh_data.start_date,
        end_date=wfh_data.end_date,
        reason=wfh_data.reason,
        status="pending",
        applied_by=applied_by,
        manager_approval_required=manager_approval_required
    )

    try:

        db.add(new_request)
        db.commit()
        db.refresh(new_request)

        return new_request

    except Exception:

        db.rollback()
        raise


# --------------------------------------------------
# 8. Manager / HR review WFH request
# --------------------------------------------------

def review_wfh_request(
    db: Session,
    wfh_request_id: int,
    reviewer_id: int,
    reviewer_role: str,
    review_data: WFHRequestReview
):

    # Expire eligible requests before allowing a review.
    expire_pending_wfh_requests(db)

    wfh_request = db.query(WFHRequest).filter(
        WFHRequest.wfh_request_id == wfh_request_id
    ).first()

    if wfh_request is None:
        return None

    if wfh_request.status == "expired":

        raise ValueError(
            "This WFH request has expired because it was not reviewed "
            "before the requested start date"
        )

    if wfh_request.status != "pending":

        raise ValueError(
            "This WFH request has already been completed"
        )

    try:

        # ==========================================
        # MANAGER REVIEW
        # ==========================================

        if reviewer_role == "manager":

            if not wfh_request.manager_approval_required:

                raise ValueError(
                    "This request goes directly to HR"
                )

            if wfh_request.manager_status is not None:

                raise ValueError(
                    "Manager has already reviewed this request"
                )

            wfh_request.manager_status = review_data.status

            wfh_request.manager_reviewed_by = reviewer_id

            wfh_request.manager_reviewed_at = datetime.now()

            wfh_request.manager_comments = review_data.comments

            # Manager decision is recorded.
            # HR makes the final decision.

        # ==========================================
        # HR REVIEW
        # ==========================================

        elif reviewer_role == "hr":

            if wfh_request.manager_approval_required:

                if wfh_request.manager_status is None:

                    raise ValueError(
                        "Manager must review this request first"
                    )

            if wfh_request.hr_status is not None:

                raise ValueError(
                    "HR has already reviewed this request"
                )

            # Validate dates before final approval.
            if review_data.status == "approved":

                validate_wfh_dates(
                    db=db,
                    employee_id=wfh_request.employee_id,
                    start_date=wfh_request.start_date,
                    end_date=wfh_request.end_date,
                    exclude_request_id=wfh_request.wfh_request_id
                )

            wfh_request.hr_status = review_data.status

            wfh_request.hr_reviewed_by = reviewer_id

            wfh_request.hr_reviewed_at = datetime.now()

            wfh_request.hr_comments = review_data.comments

            # HR makes the final decision.
            wfh_request.status = review_data.status

            # Keep existing fields updated for compatibility.
            wfh_request.reviewed_by = reviewer_id

            wfh_request.reviewed_at = datetime.now()

            wfh_request.comments = review_data.comments

        else:

            raise ValueError(
                "Invalid reviewer role"
            )

        db.commit()
        db.refresh(wfh_request)

        return wfh_request

    except Exception:

        db.rollback()
        raise
