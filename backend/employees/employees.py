
from sqlalchemy import (
    Column, Integer, String, Date, Boolean,
    DateTime, Enum, ForeignKey, text
)
from database import Base


class Employee(Base):
    __tablename__ = "employees"

    employee_id = Column(Integer, primary_key=True, index=True)

    employee_code = Column(String(50), unique=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)

    team_id = Column(Integer, ForeignKey("teams.team_id"))
    reporting_manager_id = Column(
        Integer,
        ForeignKey("employees.employee_id")
    )

    designation = Column(String(100), nullable=False)
    joining_date = Column(Date)

    role = Column(
        Enum("employee", "manager", "hr"),
        server_default=text("'employee'")
    )

    is_active = Column(Boolean, server_default=text("1"))
    invitation_token_hash = Column(String(255), nullable=True)
    invitation_expires_at = Column(DateTime, nullable=True)
    invitation_accepted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))
