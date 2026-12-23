
from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, Literal


# 1. Employee applies for WFH
class WFHRequestCreate(BaseModel):
    start_date: date
    end_date: date
    reason: Optional[str] = None


# 2. Manager or HR reviews WFH
class WFHRequestReview(BaseModel):
    status: Literal["approved", "rejected"]
    comments: Optional[str] = None


# 3. WFH response
class WFHRequestResponse(BaseModel):
    wfh_request_id: int
    employee_id: int

    start_date: date
    end_date: date
    reason: Optional[str]

    status: str
    approval_stage: str

    applied_by: int

    # Manager approval details
    manager_approval_required: bool
    manager_status: Optional[str]
    manager_reviewed_by: Optional[int]
    manager_reviewed_at: Optional[datetime]
    manager_comments: Optional[str]

    # HR approval details
    hr_status: Optional[str]
    hr_reviewed_by: Optional[int]
    hr_reviewed_at: Optional[datetime]
    hr_comments: Optional[str]

    # Existing fields
    reviewed_by: Optional[int]
    reviewed_at: Optional[datetime]
    comments: Optional[str]

    created_at: Optional[datetime]

    class Config:
        from_attributes = True


# 4. Manager or HR applies on behalf of employee
class WFHRequestOnBehalfCreate(BaseModel):
    employee_id: int
    start_date: date
    end_date: date
    reason: Optional[str] = None