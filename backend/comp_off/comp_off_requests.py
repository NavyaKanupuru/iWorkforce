
from sqlalchemy import (
    Column, Integer, String, Date, DateTime,
    DECIMAL, Enum, ForeignKey, Text, text
)
from database import Base


class CompOffRequest(Base):
    __tablename__ = "comp_off_requests"

    comp_off_request_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    batch_id = Column(String(36), nullable=True)

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    worked_date = Column(Date, nullable=False)
    requested_date = Column(Date, nullable=False)

    reason = Column(Text)

    status = Column(
        Enum(
            "pending",
            "approved",
            "rejected",
            "cancelled",
            "expired"
        ),
        nullable=False,
        server_default=text("'pending'")
    )

    applied_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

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

    requested_days = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("1.00")
    )
