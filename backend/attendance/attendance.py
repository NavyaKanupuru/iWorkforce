from sqlalchemy import (
    Column, Integer, String, Date, DateTime,
    Enum, ForeignKey, UniqueConstraint, text
)
from database import Base


class Attendance(Base):
    __tablename__ = "attendance"

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "attendance_date"
        ),
    )

    attendance_id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    attendance_date = Column(Date, nullable=False)

    check_in = Column(DateTime)
    check_out = Column(DateTime)

    status = Column(
        Enum("present", "late", "half_day", "absent"),
        server_default=text("'present'")
    )

    remark = Column(String(255))

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )
