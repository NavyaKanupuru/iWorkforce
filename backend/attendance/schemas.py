
from pydantic import BaseModel, field_validator
from datetime import date, datetime, time
from typing import Optional, Literal
from zoneinfo import ZoneInfo


IST = ZoneInfo("Asia/Kolkata")


# 1. Schema for marking attendance
class attendanceCreate(BaseModel):
    employee_id: int
    attendance_date: date
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    status: Literal["present", "late", "half_day", "absent"] = "present"
    remark: Optional[str] = None


# 2. Schema for updating attendance
class attendanceUpdate(BaseModel):
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    status: Optional[Literal["present", "late", "half_day", "absent"]] = None
    remark: Optional[str] = None


# 3. Schema for displaying attendance
class attendanceResponse(BaseModel):
    attendance_id: int
    employee_id: int
    attendance_date: date
    check_in: Optional[datetime]
    check_out: Optional[datetime]
    status: str
    remark: Optional[str]

    @field_validator("check_in", "check_out", mode="before")
    @classmethod
    def convert_to_ist(cls, value):
        if value is None:
            return None

        if value.tzinfo is None:
            return value.replace(tzinfo=IST)

        return value.astimezone(IST)

    class Config:
        from_attributes = True


# 4. Schema for attendance settings
class attendanceSettingCreate(BaseModel):
    work_start_time: time
    late_after_time: time
    absent_after_time: time


# 5. Schema for updating attendance settings
class attendanceSettingUpdate(BaseModel):
    work_start_time: Optional[time] = None
    late_after_time: Optional[time] = None
    absent_after_time: Optional[time] = None


# 6. Schema for displaying attendance settings
class attendanceSettingResponse(BaseModel):
    setting_id: int
    work_start_time: time
    late_after_time: time
    absent_after_time: time
    updated_by: Optional[int]

    class Config:
        from_attributes = True