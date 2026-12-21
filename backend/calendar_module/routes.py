
from datetime import date
from io import BytesIO

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    UploadFile,
    File
)
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy.orm import Session

from database import get_db
from auth.dependencies import get_current_user, require_roles
from auth.schemas import CurrentUserResponse

from calendar_module import service
from calendar_module.schemas import (
    CalendarResponse,
    CompanyHolidayCreate,
    CompanyHolidayUpdate,
    CompanyHolidayResponse
)

from employees.employees import Employee


router = APIRouter(
    prefix="/calendar",
    tags=["Calendar"]
)


# --------------------------------------------------
# 1. Employee personal calendar
# --------------------------------------------------

@router.get("/my-calendar", response_model=CalendarResponse)
def get_my_calendar(
    start_date: date = Query(...),
    end_date: date = Query(...),
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date"
        )

    events = service.get_employee_calendar(
        db=db,
        employee_id=current_user.employee_id,
        start_date=start_date,
        end_date=end_date
    )

    return {"events": events}


# --------------------------------------------------
# 2. Manager calendar for an assigned employee
# --------------------------------------------------

@router.get(
    "/employee/{employee_id}",
    response_model=CalendarResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_employee_calendar(
    employee_id: int,
    start_date: date = Query(...),
    end_date: date = Query(...),
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date"
        )

    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id,
        Employee.is_active == True
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    if current_user.role == "manager":
        if employee.reporting_manager_id != current_user.employee_id:
            raise HTTPException(
                status_code=403,
                detail="You cannot view this employee's calendar"
            )

    events = service.get_employee_calendar(
        db=db,
        employee_id=employee_id,
        start_date=start_date,
        end_date=end_date
    )

    return {"events": events}


# --------------------------------------------------
# 3. Manager and HR team calendar
# --------------------------------------------------

@router.get(
    "/team-calendar",
    response_model=CalendarResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_team_calendar(
    start_date: date = Query(...),
    end_date: date = Query(...),
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date"
        )

    events = service.get_team_calendar(
        db=db,
        manager_id=current_user.employee_id,
        start_date=start_date,
        end_date=end_date,
        is_hr=current_user.role == "hr"
    )

    return {"events": events}


# --------------------------------------------------
# 4. Get company holidays
# Accessible by logged-in employees, managers and HR
# --------------------------------------------------

@router.get(
    "/holidays",
    response_model=list[CompanyHolidayResponse]
)
def get_company_holidays(
    year: int = Query(None),
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return service.get_company_holidays(
        db=db,
        year=year
    )


# --------------------------------------------------
# 5. Add a company holiday
# HR only
# --------------------------------------------------

@router.post(
    "/holidays",
    response_model=CompanyHolidayResponse,
    status_code=201,
    dependencies=[Depends(require_roles("hr"))]
)
def create_company_holiday(
    holiday_data: CompanyHolidayCreate,
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return service.create_company_holiday(
        db=db,
        holiday_data=holiday_data,
        created_by=current_user.employee_id
    )


# --------------------------------------------------
# 6. Update a company holiday
# HR only
# --------------------------------------------------

@router.put(
    "/holidays/{holiday_id}",
    response_model=CompanyHolidayResponse,
    dependencies=[Depends(require_roles("hr"))]
)
def update_company_holiday(
    holiday_id: int,
    holiday_data: CompanyHolidayUpdate,
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return service.update_company_holiday(
        db=db,
        holiday_id=holiday_id,
        holiday_data=holiday_data
    )


# --------------------------------------------------
# 7. Deactivate a company holiday
# HR only
# --------------------------------------------------

@router.delete(
    "/holidays/{holiday_id}",
    response_model=CompanyHolidayResponse,
    dependencies=[Depends(require_roles("hr"))]
)
def deactivate_company_holiday(
    holiday_id: int,
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return service.deactivate_company_holiday(
        db=db,
        holiday_id=holiday_id
    )


# --------------------------------------------------
# 8. Download Excel template
# HR only
# --------------------------------------------------

@router.get(
    "/holidays/template",
    dependencies=[Depends(require_roles("hr"))]
)
def download_holiday_template(
    current_user: CurrentUserResponse = Depends(get_current_user)
):
    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = "Company Holidays"

    worksheet.append([
        "Holiday Name",
        "Holiday Date",
        "Description",
        "Holiday Type"
    ])

    worksheet.column_dimensions["A"].width = 25
    worksheet.column_dimensions["B"].width = 18
    worksheet.column_dimensions["C"].width = 40
    worksheet.column_dimensions["D"].width = 20

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type=(
            "application/vnd.openxmlformats-officedocument."
            "spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition":
                "attachment; filename=company_holidays_template.xlsx"
        }
    )


# --------------------------------------------------
# 9. Import company holidays from Excel
# HR only
# --------------------------------------------------

@router.post(
    "/holidays/import",
    dependencies=[Depends(require_roles("hr"))]
)
async def import_company_holidays(
    file: UploadFile = File(...),
    current_user: CurrentUserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(
            status_code=400,
            detail="Please upload an Excel file with .xlsx extension"
        )

    file_content = await file.read()

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty"
        )

    if len(file_content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File size cannot exceed 5 MB"
        )

    return service.import_company_holidays(
        db=db,
        file_content=file_content,
        created_by=current_user.employee_id
    )
