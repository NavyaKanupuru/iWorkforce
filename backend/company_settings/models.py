
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    Numeric,
    Time,
    DateTime,
    text
)

from database import Base


class CompanySettings(Base):
    __tablename__ = "company_settings"

    setting_id = Column(Integer, primary_key=True, index=True)

    office_start_time = Column(
        Time,
        nullable=False,
        server_default=text("'09:00:00'")
    )

    office_end_time = Column(
        Time,
        nullable=False,
        server_default=text("'18:00:00'")
    )

    full_day_hours = Column(
        Numeric(4, 2),
        nullable=False,
        server_default=text("8.00")
    )

    half_day_hours = Column(
        Numeric(4, 2),
        nullable=False,
        server_default=text("4.00")
    )

    break_start_time = Column(
        Time,
        nullable=False,
        server_default=text("'13:00:00'")
    )

    break_end_time = Column(
        Time,
        nullable=False,
        server_default=text("'14:00:00'")
    )

    working_days = Column(
        String(100),
        nullable=False,
        server_default=text(
            "'Monday,Tuesday,Wednesday,Thursday,Friday'"
        )
    )

    require_check_out = Column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    automatic_status = Column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    updated_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP"),
        onupdate=text("CURRENT_TIMESTAMP")
    )
