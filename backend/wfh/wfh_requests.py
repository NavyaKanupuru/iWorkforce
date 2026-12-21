
from sqlalchemy import (
    Column, Integer, String, Date, DateTime,
    Enum, ForeignKey, Text, text
)
from database import Base


class WFHRequest(Base):
    __tablename__ = "wfh_requests"

    wfh_request_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    reason = Column(Text)

    status = Column(
        Enum("pending", "approved", "rejected", "cancelled"),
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
