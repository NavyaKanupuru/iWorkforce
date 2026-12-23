
from sqlalchemy import (
    Column, Integer, String, Date, DateTime,
    DECIMAL, Enum, ForeignKey, Text, Boolean, text
)
from database import Base


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    leave_request_id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    leave_type_id = Column(
        Integer,
        ForeignKey("leave_types.leave_type_id"),
        nullable=False
    )

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    total_days = Column(DECIMAL(5, 2), nullable=False)

    # Half-day support
    is_half_day = Column(
        Boolean,
        nullable=False,
        server_default=text("0")
    )

    half_day_period = Column(
        Enum("first_half", "second_half"),
        nullable=True
    )

    paid_days = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("0.00")
    )

    lop_days = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("0.00")
    )

    reason = Column(Text)

    # Overall leave workflow status
    status = Column(
        Enum("pending", "approved", "rejected", "cancelled","expired"),
        server_default=text("'pending'"),
        nullable=False
    )

    applied_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    # --------------------------------------------------
    # MANAGER REVIEW
    # --------------------------------------------------

    manager_status = Column(
        Enum("approved", "rejected"),
        nullable=True
    )

    manager_reviewed_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=True
    )

    manager_reviewed_at = Column(DateTime, nullable=True)

    manager_comments = Column(String(1000), nullable=True)

    # --------------------------------------------------
    # HR FINAL REVIEW
    # --------------------------------------------------

    hr_status = Column(
        Enum("approved", "rejected"),
        nullable=True
    )

    hr_reviewed_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=True
    )

    hr_reviewed_at = Column(DateTime, nullable=True)

    hr_comments = Column(String(1000), nullable=True)

    # Existing review fields retained for compatibility
    reviewed_by = Column(
        Integer,
        ForeignKey("employees.employee_id")
    )

    reviewed_at = Column(DateTime)

    comments = Column(String(1000))

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )

    medical_certificate_path = Column(String(500))

    comp_off_days_used = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("0.00")
    )

    leave_balance_days_used = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("0.00")
    )