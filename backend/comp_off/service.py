
from datetime import date, datetime
from decimal import Decimal
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from comp_off.comp_off_requests import CompOffRequest
from comp_off.comp_off_balances import CompOffBalance
from comp_off.comp_off_transactions import CompOffTransaction

from comp_off.schemas import (
    CompOffRequestCreate,
    CompOffRequestReview,
    CompOffGrant
)


# --------------------------------------------------
# 0. Indian Standard Time (IST)
# --------------------------------------------------

IST = ZoneInfo("Asia/Kolkata")


def get_today_ist():
    return datetime.now(IST).date()


# --------------------------------------------------
# 1. Expire unreviewed Comp Off requests
# --------------------------------------------------

def expire_pending_comp_off_requests(db: Session):

    today = get_today_ist()

    expired_count = db.query(CompOffRequest).filter(
        CompOffRequest.status == "pending",
        CompOffRequest.requested_date <= today
    ).update(
        {
            CompOffRequest.status: "expired"
        },
        synchronize_session=False
    )

    if expired_count > 0:
        db.commit()

    return expired_count


# --------------------------------------------------
# 2. Get all Comp Off requests
# --------------------------------------------------

def get_all_comp_off_requests(db: Session):

    expire_pending_comp_off_requests(db)

    return db.query(CompOffRequest).order_by(
        CompOffRequest.created_at.desc()
    ).all()


# --------------------------------------------------
# 3. Get Comp Off request by ID
# --------------------------------------------------

def get_comp_off_request_by_id(
    db: Session,
    comp_off_request_id: int
):

    expire_pending_comp_off_requests(db)

    return db.query(CompOffRequest).filter(
        CompOffRequest.comp_off_request_id == comp_off_request_id
    ).first()


# --------------------------------------------------
# 4. Get employee Comp Off requests
# --------------------------------------------------

def get_employee_comp_off_requests(db: Session, employee_id: int):

    expire_pending_comp_off_requests(db)

    return db.query(CompOffRequest).filter(
        CompOffRequest.employee_id == employee_id
    ).order_by(
        CompOffRequest.created_at.desc()
    ).all()


# --------------------------------------------------
# 5. Get employee Comp Off balance
# --------------------------------------------------

def get_employee_comp_off_balance(db: Session, employee_id: int):

    return db.query(CompOffBalance).filter(
        CompOffBalance.employee_id == employee_id
    ).first()


# --------------------------------------------------
# 6. Create a Comp Off request with multiple worked dates
# --------------------------------------------------

def create_comp_off_request(
    db: Session,
    employee_id: int,
    applied_by: int,
    request_data: CompOffRequestCreate
):

    # Expire older requests first.
    expire_pending_comp_off_requests(db)

    worked_dates = request_data.worked_dates

    # At least one worked date is required.
    if not worked_dates:
        raise ValueError("Please select at least one worked date")

    # Prevent duplicate dates in the same submission.
    if len(worked_dates) != len(set(worked_dates)):
        raise ValueError("Duplicate worked dates are not allowed")

    # Validate every worked date.
    for worked_date in worked_dates:

        # Worked date must be in the past.
        if worked_date >= get_today_ist():
            raise ValueError("Worked date must be in the past")

        # Comp Off can only be requested for weekends.
        if worked_date.weekday() < 5:
            raise ValueError(
                "Comp Off can only be requested for eligible weekly holidays"
            )

        # Prevent duplicate pending or approved requests.
        existing_request = db.query(CompOffRequest).filter(
            CompOffRequest.employee_id == employee_id,
            CompOffRequest.worked_date == worked_date,
            CompOffRequest.status.in_(["pending", "approved"])
        ).first()

        if existing_request:
            raise ValueError(
                f"A Comp Off request already exists for {worked_date}"
            )

    # Generate one batch ID for all selected dates.
    batch_id = str(uuid4())

    new_requests = []

    try:

        for worked_date in worked_dates:

            new_request = CompOffRequest(
                batch_id=batch_id,
                employee_id=employee_id,
                worked_date=worked_date,

                # Retained for compatibility with existing database column.
                requested_date=worked_date,

                reason=request_data.reason,
                requested_days=Decimal("1.00"),
                status="pending",
                applied_by=applied_by
            )

            db.add(new_request)
            new_requests.append(new_request)

        db.commit()

        for request in new_requests:
            db.refresh(request)

        return new_requests

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 7. Approve or reject an individual Comp Off request
# --------------------------------------------------

def review_comp_off_request(
    db: Session,
    comp_off_request_id: int,
    reviewer_id: int,
    review_data: CompOffRequestReview
):

    try:

        # Expire eligible requests before reviewing.
        expire_pending_comp_off_requests(db)

        # Lock the request to prevent simultaneous reviews.
        request = db.query(CompOffRequest).filter(
            CompOffRequest.comp_off_request_id == comp_off_request_id
        ).with_for_update().first()

        if request is None:
            return None

        if request.status == "expired":
            raise ValueError(
                "This Comp Off request has expired because it was not "
                "reviewed before the requested date"
            )

        if request.status != "pending":
            raise ValueError(
                "This Comp Off request has already been reviewed"
            )

        if request.requested_days <= 0:
            raise ValueError(
                "Comp Off days must be greater than zero"
            )

        if review_data.status == "approved":

            # Lock employee balance.
            balance = db.query(CompOffBalance).filter(
                CompOffBalance.employee_id == request.employee_id
            ).with_for_update().first()

            if balance is None:
                raise ValueError("Comp Off balance not found")

            # Add granted days.
            balance.granted_days += request.requested_days

            # Record the grant.
            transaction = CompOffTransaction(
                employee_id=request.employee_id,
                transaction_type="granted",
                days=request.requested_days,
                reason="Approved Comp Off request",
                created_by=reviewer_id,
                comp_off_request_id=request.comp_off_request_id
            )

            db.add(transaction)

        request.status = review_data.status
        request.reviewed_by = reviewer_id
        request.reviewed_at = datetime.now(IST)
        request.comments = review_data.comments

        db.commit()
        db.refresh(request)

        return request

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 8. Directly grant Comp Off
# --------------------------------------------------

def grant_comp_off(
    db: Session,
    created_by: int,
    grant_data: CompOffGrant
):

    if grant_data.days <= 0:
        raise ValueError(
            "Comp Off days must be greater than zero"
        )

    try:

        # Lock employee balance.
        balance = db.query(CompOffBalance).filter(
            CompOffBalance.employee_id == grant_data.employee_id
        ).with_for_update().first()

        if balance is None:
            raise ValueError("Comp Off balance not found")

        # Update granted days.
        balance.granted_days += grant_data.days

        # Create transaction history.
        transaction = CompOffTransaction(
            employee_id=grant_data.employee_id,
            transaction_type="granted",
            days=grant_data.days,
            reason=grant_data.reason or "Direct Comp Off grant",
            created_by=created_by
        )

        db.add(transaction)
        db.commit()
        db.refresh(balance)

        return balance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 9. Use Comp Off days
# --------------------------------------------------

def use_comp_off(
    db: Session,
    employee_id: int,
    days: Decimal,
    created_by: int,
    reason: str = None
):

    if days <= 0:
        raise ValueError(
            "Comp Off days must be greater than zero"
        )

    try:

        # Lock employee balance.
        balance = db.query(CompOffBalance).filter(
            CompOffBalance.employee_id == employee_id
        ).with_for_update().first()

        if balance is None:
            raise ValueError("Comp Off balance not found")

        # Calculate available days.
        available_days = (
            balance.granted_days - balance.used_days
        )

        if available_days < days:
            raise ValueError(
                "Insufficient Comp Off balance"
            )

        # Update used days.
        balance.used_days += days

        # Record usage.
        transaction = CompOffTransaction(
            employee_id=employee_id,
            transaction_type="used",
            days=days,
            reason=reason or "Comp Off used",
            created_by=created_by
        )

        db.add(transaction)
        db.commit()
        db.refresh(balance)

        return balance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 10. Get employee Comp Off transaction history
# --------------------------------------------------

def get_comp_off_transactions(db: Session, employee_id: int):

    return db.query(CompOffTransaction).filter(
        CompOffTransaction.employee_id == employee_id
    ).order_by(
        CompOffTransaction.created_at.desc()
    ).all()
