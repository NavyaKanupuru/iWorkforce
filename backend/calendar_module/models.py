
from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    text
)

from database import Base


class CompanyHoliday(Base):
    __tablename__ = "company_holidays"

    __table_args__ = (
        UniqueConstraint(
            "holiday_name",
            "holiday_date",
            name="uq_company_holiday_name_date"
        ),
    )

    holiday_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    holiday_name = Column(
        String(150),
        nullable=False
    )

    holiday_date = Column(
        Date,
        nullable=False,
        index=True
    )

    description = Column(Text, nullable=True)

    holiday_type = Column(
        String(50),
        nullable=True
    )

    is_active = Column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    created_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )