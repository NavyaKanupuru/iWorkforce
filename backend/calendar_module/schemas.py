
from pydantic import BaseModel, Field, ConfigDict
from datetime import date, datetime
from typing import Optional


# --------------------------------------------------
# Calendar Event Schemas
# --------------------------------------------------

class CalendarEventResponse(BaseModel):
    employee_id: int
    employee_name: Optional[str] = None
    title: str
    event_type: str
    start_date: date
    end_date: Optional[date] = None
    status: str
    description: Optional[str] = None


class CalendarResponse(BaseModel):
    events: list[CalendarEventResponse]


# --------------------------------------------------
# Company Holiday Schemas
# --------------------------------------------------

class CompanyHolidayCreate(BaseModel):
    holiday_name: str = Field(min_length=1, max_length=150)
    holiday_date: date
    description: Optional[str] = None
    holiday_type: Optional[str] = None


class CompanyHolidayUpdate(BaseModel):
    holiday_name: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=150
    )
    holiday_date: Optional[date] = None
    description: Optional[str] = None
    holiday_type: Optional[str] = None


class CompanyHolidayResponse(BaseModel):
    holiday_id: int
    holiday_name: str
    holiday_date: date
    description: Optional[str] = None
    holiday_type: Optional[str] = None
    is_active: bool
    created_by: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
