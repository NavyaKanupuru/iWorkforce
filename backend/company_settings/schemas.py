
from datetime import time, datetime
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict


class CompanySettingsUpdate(BaseModel):
    office_start_time: time
    office_end_time: time

    full_day_hours: Decimal = Field(gt=0, le=24)
    half_day_hours: Decimal = Field(gt=0, le=24)

    break_start_time: time
    break_end_time: time

    working_days: list[str]

    require_check_out: bool
    automatic_status: bool


class CompanySettingsResponse(BaseModel):
    setting_id: int

    office_start_time: time
    office_end_time: time

    full_day_hours: Decimal
    half_day_hours: Decimal

    break_start_time: time
    break_end_time: time

    working_days: list[str]

    require_check_out: bool
    automatic_status: bool

    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
