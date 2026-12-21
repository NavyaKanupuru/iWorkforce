from sqlalchemy import (
    Column, Integer, Time, DateTime,
    ForeignKey, text
)
from database import Base


class attendanceSetting(Base):
    __tablename__ = "attendance_settings"

    setting_id = Column(Integer, primary_key=True, index=True)

    work_start_time = Column(Time, nullable=False)

    late_after_time = Column(Time, nullable=False)

    absent_after_time = Column(Time, nullable=False)

    updated_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=True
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