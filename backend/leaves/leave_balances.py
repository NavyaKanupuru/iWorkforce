
from sqlalchemy import (
    Column, Integer, DECIMAL, DateTime,
    ForeignKey, UniqueConstraint, text
)
from sqlalchemy.dialects.mysql import YEAR
from database import Base


class LeaveBalance(Base):
    __tablename__ = "leave_balances"

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "leave_type_id",
            "leave_year"
        ),
    )

    leave_balance_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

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

    leave_year = Column(YEAR, nullable=False)

    allocated_days = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("0.00")
    )

    used_days = Column(
        DECIMAL(5, 2),
        nullable=False,
        server_default=text("0.00")
    )

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )

    updated_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP")
    )
