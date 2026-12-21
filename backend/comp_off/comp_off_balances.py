from sqlalchemy import (
    Column, Integer, DECIMAL, DateTime,
    ForeignKey, text
)
from database import Base


class CompOffBalance(Base):
    __tablename__ = "comp_off_balances"

    comp_off_balance_id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        unique=True,
        nullable=False
    )

    granted_days = Column(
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