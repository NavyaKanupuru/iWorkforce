
from sqlalchemy.orm import Session

from company_settings.models import CompanySettings
from company_settings.schemas import CompanySettingsUpdate


def get_or_create_settings(db: Session):
    settings = db.query(CompanySettings).filter(
        CompanySettings.setting_id == 1
    ).first()

    if settings is None:
        settings = CompanySettings(setting_id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings


def get_settings(db: Session):
    return get_or_create_settings(db)


def update_settings(db: Session, settings_data: CompanySettingsUpdate):
    settings = get_or_create_settings(db)

    data = settings_data.model_dump()

    # Convert the working days list into comma-separated text.
    data["working_days"] = ",".join(data["working_days"])

    for key, value in data.items():
        setattr(settings, key, value)

    db.commit()
    db.refresh(settings)

    return settings
