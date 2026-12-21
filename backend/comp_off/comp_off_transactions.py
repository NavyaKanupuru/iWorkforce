
from sqlalchemy import (
    Column, Integer, String, DECIMAL,
    DateTime, Enum, ForeignKey, text
)
from database import Base


class CompOffTransaction(Base):
    __tablename__ = "comp_off_transactions"

    transaction_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    transaction_type = Column(
        Enum("granted", "used", "restored"),
        nullable=False
    )

    days = Column(DECIMAL(5, 2), nullable=False)

    reason = Column(String(500))

    created_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    comp_off_request_id = Column(
        Integer,
        ForeignKey("comp_off_requests.comp_off_request_id")
    )

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )