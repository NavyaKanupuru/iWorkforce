from pydantic import BaseModel, EmailStr
from typing import Optional

# 1. Schema for creating a team
class TeamCreate(BaseModel):
    team_name: str
    description: Optional[str] = None


# 2. Schema for updating a team
class TeamUpdate(BaseModel):
    team_name: Optional[str] = None
    description: Optional[str] = None


# 3. Schema for displaying team details
class TeamResponse(BaseModel):
    team_id: int
    team_name: str
    description: Optional[str] = None

    class Config:
        from_attributes = True


# Details of an employee inside a team
class TeamMemberResponse(BaseModel):
    employee_id: int
    employee_code: str
    full_name: str
    email: EmailStr
    designation: str
    role: str
    is_active: bool
    reporting_manager_id: Optional[int] = None

    class Config:
        from_attributes = True


# Complete team details for HR Team Management
class TeamManagementResponse(BaseModel):
    team_id: int
    team_name: str
    description: Optional[str] = None
    employee_count: int
    manager: Optional[TeamMemberResponse] = None
    members: list[TeamMemberResponse]

# Assign a manager to a team
class TeamManagerAssign(BaseModel):
    employee_id: int