
from pydantic import BaseModel, Field
from datetime import date, datetime
from decimal import Decimal
from typing import Optional, Literal


# 1. Schema for requesting Comp Off with multiple worked dates
class CompOffRequestCreate(BaseModel):
    worked_dates: list[date] = Field(min_length=1)
    reason: Optional[str] = None


# 2. Schema for reviewing individual Comp Off requests
class CompOffRequestReview(BaseModel):
    status: Literal["approved", "rejected"]
    comments: Optional[str] = None


# 3. Schema for displaying Comp Off requests
class CompOffRequestResponse(BaseModel):
    comp_off_request_id: int
    batch_id: Optional[str] = None
    employee_id: int
    worked_date: date
    requested_date: date
    reason: Optional[str]
    status: str
    applied_by: int
    reviewed_by: Optional[int]
    reviewed_at: Optional[datetime]
    comments: Optional[str]
    requested_days: Decimal

    class Config:
        from_attributes = True


# 4. Schema for displaying Comp Off balance
class CompOffBalanceResponse(BaseModel):
    comp_off_balance_id: int
    employee_id: int
    granted_days: Decimal
    used_days: Decimal

    class Config:
        from_attributes = True


# 5. Schema for granting Comp Off directly
class CompOffGrant(BaseModel):
    employee_id: int
    days: Decimal = Field(gt=0)
    reason: Optional[str] = None


# 6. Schema for displaying Comp Off transactions
class CompOffTransactionResponse(BaseModel):
    transaction_id: int
    employee_id: int
    transaction_type: Literal["granted", "used"]
    days: Decimal
    reason: Optional[str]
    created_by: int
    comp_off_request_id: Optional[int]
    created_at: Optional[datetime]

    class Config:
        from_attributes = True
