
from pydantic import BaseModel, Field, ConfigDict
from datetime import date, datetime
from typing import Optional, Literal
from decimal import Decimal


# --------------------------------------------------
# Leave Type Schemas
# --------------------------------------------------

class LeaveTypeCreate(BaseModel):
    leave_name: str
    description: Optional[str] = None
    default_days: int = Field(default=0, ge=0)
    requires_certificate: bool = False
    certificate_after_days: Optional[int] = Field(default=None, ge=1)


class LeaveTypeResponse(BaseModel):
    leave_type_id: int
    leave_name: str
    description: Optional[str]
    default_days: int
    requires_certificate: bool
    certificate_after_days: Optional[int] = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# Leave Balance Schemas
# --------------------------------------------------

class LeaveBalanceCreate(BaseModel):
    employee_id: int
    leave_type_id: int
    leave_year: int
    allocated_days: Decimal = Field(default=Decimal("0.00"), ge=0)


class LeaveBalanceResponse(BaseModel):
    leave_balance_id: int
    employee_id: int
    leave_type_id: int
    leave_year: int
    allocated_days: Decimal
    used_days: Decimal

    model_config = ConfigDict(from_attributes=True)


class EmployeeLeaveBalanceResponse(BaseModel):
    leave_type_id: int
    leave_name: str
    allocated_days: Decimal
    used_days: Decimal
    available_days: Decimal

    model_config = ConfigDict(from_attributes=True)


class LeaveBalanceUpdate(BaseModel):
    allocated_days: Decimal = Field(ge=0)


# --------------------------------------------------
# Leave Request Create
# --------------------------------------------------

class LeaveRequestCreate(BaseModel):
    leave_type_id: int
    start_date: date
    end_date: date
    total_days: Decimal = Field(gt=0)
    reason: Optional[str] = None
    medical_certificate_path: Optional[str] = None
    is_half_day: bool = False

    half_day_period: Optional[
        Literal["first_half", "second_half"]
    ] = None


# --------------------------------------------------
# Manager Review
# --------------------------------------------------

class ManagerLeaveReview(BaseModel):
    status: Literal["approved", "rejected"]
    comments: Optional[str] = None


# --------------------------------------------------
# HR Final Review
# --------------------------------------------------

class HRLeaveReview(BaseModel):
    status: Literal["approved", "rejected"]
    comments: Optional[str] = None


# --------------------------------------------------
# Backward-compatible review schema
# --------------------------------------------------

class LeaveRequestReview(BaseModel):
    status: Literal["approved", "rejected"]
    comments: Optional[str] = None


# --------------------------------------------------
# Leave Request Response
# --------------------------------------------------

class LeaveRequestResponse(BaseModel):
    leave_request_id: int

    employee_id: int
    leave_type_id: int

    start_date: date
    end_date: date

    total_days: Decimal
    paid_days: Decimal
    lop_days: Decimal

    is_half_day: bool
    half_day_period: Optional[str]

    reason: Optional[str]
    status: str

    applied_by: int

    # Manager decision
    manager_status: Optional[str] = None
    manager_reviewed_by: Optional[int] = None
    manager_reviewed_at: Optional[datetime] = None
    manager_comments: Optional[str] = None

    # HR decision
    hr_status: Optional[str] = None
    hr_reviewed_by: Optional[int] = None
    hr_reviewed_at: Optional[datetime] = None
    hr_comments: Optional[str] = None

    # Existing fields
    reviewed_by: Optional[int] = None
    reviewed_at: Optional[datetime] = None
    comments: Optional[str] = None

    medical_certificate_path: Optional[str]

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# Apply Leave on Behalf of Employee
# --------------------------------------------------

class LeaveRequestOnBehalfCreate(BaseModel):
    employee_id: int
    leave_type_id: int
    start_date: date
    end_date: date
    reason: Optional[str] = None
    medical_certificate_path: Optional[str] = None
    is_half_day: bool = False

    half_day_period: Optional[
        Literal["first_half", "second_half"]
    ] = None


# --------------------------------------------------
# HR Leave Type Update
# --------------------------------------------------

class LeaveTypeUpdate(BaseModel):
    leave_name: Optional[str] = None
    description: Optional[str] = None
    default_days: Optional[int] = Field(default=None, ge=0)
    requires_certificate: Optional[bool] = None
    certificate_after_days: Optional[int] = Field(default=None, ge=1)


# --------------------------------------------------
# HR Leave Type Status Update
# --------------------------------------------------

class LeaveTypeStatusUpdate(BaseModel):
    is_active: bool