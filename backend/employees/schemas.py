from pydantic import BaseModel, EmailStr
from datetime import date
from typing import Optional, Literal

# 1. Schema for creating an employee
class EmployeeCreate(BaseModel):
    employee_code: str
    full_name: str
    email: EmailStr
    team_id: Optional[int] = None
    reporting_manager_id: Optional[int] = None
    designation: str
    joining_date: Optional[date] = None
    role: Literal["employee", "manager", "hr"] = "employee"


# 2. Schema for updating employee details
class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    team_id: Optional[int] = None
    reporting_manager_id: Optional[int] = None
    designation: Optional[str] = None
    joining_date: Optional[date] = None


# 3. Schema for displaying employee details
class EmployeeResponse(BaseModel):
    employee_id: int
    employee_code: str
    full_name: str
    email: EmailStr
    team_id: Optional[int]
    reporting_manager_id: Optional[int]
    designation: str
    joining_date: Optional[date]
    role: str
    is_active: bool

    class Config:
        from_attributes = True


# 4. Schema for accepting an employee invitation
class EmployeeInvitationAccept(BaseModel):
    token: str
    password: str
    confirm_password: str
