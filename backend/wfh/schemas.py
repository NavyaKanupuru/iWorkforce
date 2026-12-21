from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, Literal


# 1. Schema for applying WFH
class WFHRequestCreate(BaseModel):
    start_date: date
    end_date: date
    reason: Optional[str] = None


# 2. Schema for reviewing WFH requests
class WFHRequestReview(BaseModel):
    status: Literal["approved", "rejected"]
    comments: Optional[str] = None


# 3. Schema for displaying WFH requests
class WFHRequestResponse(BaseModel):
    wfh_request_id: int
    employee_id: int
    start_date: date
    end_date: date
    reason: Optional[str]
    status: str
    applied_by: int
    reviewed_by: Optional[int]
    reviewed_at: Optional[datetime]
    comments: Optional[str]

    class Config:
        from_attributes = True


class WFHRequestOnBehalfCreate(BaseModel):
    employee_id: int
    start_date: date
    end_date: date
    reason: Optional[str] = None
