
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from auth.dependencies import require_roles

from company_settings import service
from company_settings.schemas import (
    CompanySettingsUpdate,
    CompanySettingsResponse
)


router = APIRouter(
    prefix="/company-settings",
    tags=["Company Settings"]
)


def format_settings(settings):
    return {
        "setting_id": settings.setting_id,
        "office_start_time": settings.office_start_time,
        "office_end_time": settings.office_end_time,
        "full_day_hours": settings.full_day_hours,
        "half_day_hours": settings.half_day_hours,
        "break_start_time": settings.break_start_time,
        "break_end_time": settings.break_end_time,
        "working_days": settings.working_days.split(","),
        "require_check_out": settings.require_check_out,
        "automatic_status": settings.automatic_status,
        "updated_at": settings.updated_at
    }


@router.get("/", response_model=CompanySettingsResponse)
def get_company_settings(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    settings = service.get_settings(db)
    return format_settings(settings)


@router.put("/", response_model=CompanySettingsResponse)
def update_company_settings(
    settings_data: CompanySettingsUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    settings = service.update_settings(db, settings_data)
    return format_settings(settings)
