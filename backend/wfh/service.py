
from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from wfh.wfh_requests import WFHRequest
from wfh.schemas import WFHRequestCreate, WFHRequestReview
from leaves.leave_requests import LeaveRequest


# Check whether two date ranges overlap on a working day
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


# 1. Get all WFH requests
def get_all_wfh_requests(db: Session):
    return db.query(WFHRequest).order_by(
        WFHRequest.created_at.desc()
    ).all()


# 2. Get WFH request by ID
def get_wfh_request_by_id(db: Session, wfh_request_id: int):
    return db.query(WFHRequest).filter(
        WFHRequest.wfh_request_id == wfh_request_id
    ).first()


# 3. Get WFH requests for an employee
def get_employee_wfh_requests(db: Session, employee_id: int):
    return db.query(WFHRequest).filter(
        WFHRequest.employee_id == employee_id
    ).order_by(WFHRequest.created_at.desc()).all()


# 4. Validate WFH dates
def validate_wfh_dates(
    db: Session,
    employee_id: int,
    start_date: date,
    end_date: date
):
    # Check existing pending or approved WFH requests
    existing_wfh = db.query(WFHRequest).filter(
        WFHRequest.employee_id == employee_id,
        WFHRequest.status.in_(["pending", "approved"]),
        WFHRequest.start_date <= end_date,
        WFHRequest.end_date >= start_date
    ).all()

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

    # Check approved leave requests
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


# 5. Create a WFH request
def create_wfh_request(
    db: Session,
    employee_id: int,
    applied_by: int,
    wfh_data: WFHRequestCreate,
    allow_today: bool = False
):
    today = date.today()

    if wfh_data.start_date > wfh_data.end_date:
        raise ValueError("Start date cannot be after end date")

    if wfh_data.start_date < today:
        raise ValueError("Past WFH dates are not allowed")

    if not allow_today and wfh_data.start_date <= today:
        raise ValueError(
            "Employees can request WFH only for future dates"
        )

    # Check that the selected period contains working days
    working_days = 0
    current_date = wfh_data.start_date

    while current_date <= wfh_data.end_date:
        if current_date.weekday() < 5:
            working_days += 1

        current_date += timedelta(days=1)

    if working_days == 0:
        raise ValueError("Selected dates contain no working days")

    # Check overlapping WFH and approved leave
    validate_wfh_dates(
        db=db,
        employee_id=employee_id,
        start_date=wfh_data.start_date,
        end_date=wfh_data.end_date
    )

    new_request = WFHRequest(
        employee_id=employee_id,
        start_date=wfh_data.start_date,
        end_date=wfh_data.end_date,
        reason=wfh_data.reason,
        status="pending",
        applied_by=applied_by
    )

    try:
        db.add(new_request)
        db.commit()
        db.refresh(new_request)
        return new_request
    except Exception:
        db.rollback()
        raise


# 6. Approve or reject a WFH request
def review_wfh_request(
    db: Session,
    wfh_request_id: int,
    reviewer_id: int,
    review_data: WFHRequestReview
):
    wfh_request = get_wfh_request_by_id(db, wfh_request_id)

    if wfh_request is None:
        return None

    if wfh_request.status != "pending":
        raise ValueError(
            "This WFH request has already been reviewed"
        )

    if review_data.status == "approved":
        validate_wfh_dates(
            db=db,
            employee_id=wfh_request.employee_id,
            start_date=wfh_request.start_date,
            end_date=wfh_request.end_date
        )

    try:
        wfh_request.status = review_data.status
        wfh_request.reviewed_by = reviewer_id
        wfh_request.reviewed_at = datetime.now()
        wfh_request.comments = review_data.comments

        db.commit()
        db.refresh(wfh_request)

        return wfh_request

    except Exception:
        db.rollback()
        raise
