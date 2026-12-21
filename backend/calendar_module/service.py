
from datetime import date, datetime, timedelta
from io import BytesIO

from fastapi import HTTPException
from openpyxl import load_workbook
from sqlalchemy.orm import Session

from attendance.attendance import Attendance
from leaves.leave_requests import LeaveRequest
from wfh.wfh_requests import WFHRequest
from employees.employees import Employee
from comp_off.comp_off_requests import CompOffRequest
from comp_off.comp_off_transactions import CompOffTransaction

from calendar_module.models import CompanyHoliday
from calendar_module.schemas import (
    CompanyHolidayCreate,
    CompanyHolidayUpdate
)


# --------------------------------------------------
# 1. Company Holiday Helper
# --------------------------------------------------

def get_company_holiday_events(
    db: Session,
    start_date: date,
    end_date: date
):
    holidays = db.query(CompanyHoliday).filter(
        CompanyHoliday.is_active == True,
        CompanyHoliday.holiday_date >= start_date,
        CompanyHoliday.holiday_date <= end_date
    ).all()

    events = []

    for holiday in holidays:
        events.append({
            "employee_id": 0,
            "title": holiday.holiday_name,
            "event_type": "holiday",
            "start_date": holiday.holiday_date,
            "end_date": holiday.holiday_date,
            "status": "active",
            "description": holiday.description
        })

    return events


# --------------------------------------------------
# 2. Employee Calendar
# --------------------------------------------------

def get_employee_calendar(
    db: Session,
    employee_id: int,
    start_date: date,
    end_date: date
):
    events = []

    # 1. Attendance records
    attendance_records = db.query(Attendance).filter(
        Attendance.employee_id == employee_id,
        Attendance.attendance_date >= start_date,
        Attendance.attendance_date <= end_date
    ).all()

    for record in attendance_records:
        events.append({
            "employee_id": employee_id,
            "title": "attendance",
            "event_type": "attendance",
            "start_date": record.attendance_date,
            "end_date": None,
            "status": record.status,
            "description": "Daily attendance record"
        })

    # 2. Leave requests
    leave_records = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id,
        LeaveRequest.status.in_(["pending", "approved"]),
        LeaveRequest.start_date <= end_date,
        LeaveRequest.end_date >= start_date
    ).all()

    for record in leave_records:
        events.append({
            "employee_id": employee_id,
            "title": "Leave",
            "event_type": "leave",
            "start_date": record.start_date,
            "end_date": record.end_date,
            "status": record.status,
            "description": record.reason
        })

    # 3. WFH requests
    wfh_records = db.query(WFHRequest).filter(
        WFHRequest.employee_id == employee_id,
        WFHRequest.status.in_(["pending", "approved"]),
        WFHRequest.start_date <= end_date,
        WFHRequest.end_date >= start_date
    ).all()

    for record in wfh_records:
        events.append({
            "employee_id": employee_id,
            "title": "Work From Home",
            "event_type": "wfh",
            "start_date": record.start_date,
            "end_date": record.end_date,
            "status": record.status,
            "description": record.reason
        })

    # 4. Comp-Off requests
    comp_off_records = db.query(CompOffRequest).filter(
        CompOffRequest.employee_id == employee_id,
        CompOffRequest.status.in_(["pending", "approved"]),
        CompOffRequest.worked_date >= start_date,
        CompOffRequest.worked_date <= end_date
    ).all()

    for record in comp_off_records:
        events.append({
            "employee_id": employee_id,
            "title": "Comp Off",
            "event_type": "comp_off",
            "start_date": record.worked_date,
            "end_date": record.worked_date,
            "status": record.status,
            "description": record.reason
        })

    # 5. Comp-Off transactions
    comp_off_transactions = db.query(CompOffTransaction).filter(
        CompOffTransaction.employee_id == employee_id,
        CompOffTransaction.created_at >= start_date,
        CompOffTransaction.created_at < end_date + timedelta(days=1)
    ).all()

    for transaction in comp_off_transactions:
        if transaction.transaction_type == "granted":
            title = "Comp Off Granted"
        else:
            title = "Comp Off Used"

        events.append({
            "employee_id": employee_id,
            "title": title,
            "event_type": "comp_off",
            "start_date": transaction.created_at.date(),
            "end_date": transaction.created_at.date(),
            "status": transaction.transaction_type,
            "description": (
                f"{transaction.days} days - "
                f"{transaction.reason or 'No reason provided'}"
            )
        })

    # 6. Company holidays
    events.extend(
        get_company_holiday_events(
            db,
            start_date,
            end_date
        )
    )

    events.sort(key=lambda event: event["start_date"])

    return events


# --------------------------------------------------
# 3. Team Calendar
# --------------------------------------------------

def get_team_calendar(
    db: Session,
    manager_id: int,
    start_date: date,
    end_date: date,
    is_hr: bool = False
):
    employees_query = db.query(Employee).filter(
        Employee.is_active == True
    )

    if not is_hr:
        employees_query = employees_query.filter(
            Employee.reporting_manager_id == manager_id
        )

    employees = employees_query.all()

    team_events = []

    today = datetime.now().date()
    last_date = min(end_date, today)

    # Get company holidays once for the entire team calendar
    holidays = db.query(CompanyHoliday).filter(
        CompanyHoliday.is_active == True,
        CompanyHoliday.holiday_date >= start_date,
        CompanyHoliday.holiday_date <= end_date
    ).all()

    holiday_dates = {
        holiday.holiday_date for holiday in holidays
    }

    for employee in employees:

        employee_events = get_employee_calendar(
            db,
            employee.employee_id,
            start_date,
            end_date
        )

        # Do not repeat company holidays for every employee
        for event in employee_events:

            if event["event_type"] == "holiday":
                continue

            event["employee_name"] = employee.full_name
            team_events.append(event)

        # Attendance records
        attendance_records = db.query(Attendance).filter(
            Attendance.employee_id == employee.employee_id,
            Attendance.attendance_date >= start_date,
            Attendance.attendance_date <= last_date
        ).all()

        marked_dates = {
            record.attendance_date for record in attendance_records
        }

        # Approved leave dates
        approved_leaves = db.query(LeaveRequest).filter(
            LeaveRequest.employee_id == employee.employee_id,
            LeaveRequest.status == "approved",
            LeaveRequest.start_date <= last_date,
            LeaveRequest.end_date >= start_date
        ).all()

        approved_leave_dates = set()

        for leave in approved_leaves:
            current_date = max(start_date, leave.start_date)
            leave_end = min(last_date, leave.end_date)

            while current_date <= leave_end:
                if current_date.weekday() < 5:
                    approved_leave_dates.add(current_date)

                current_date += timedelta(days=1)

        # Approved WFH dates
        approved_wfh_dates = set()

        for event in employee_events:

            event_type = str(
                event.get("event_type", "")
            ).lower()

            event_status = str(
                event.get("status", "")
            ).lower()

            if (
                event_status == "approved"
                and (
                    "wfh" in event_type
                    or "work_from_home" in event_type
                )
            ):
                event_start = event.get("start_date")
                event_end = event.get("end_date") or event_start

                if event_start is not None:
                    current_date = max(start_date, event_start)
                    wfh_end = min(last_date, event_end)

                    while current_date <= wfh_end:
                        if current_date.weekday() < 5:
                            approved_wfh_dates.add(current_date)

                        current_date += timedelta(days=1)

        # Attendance Not Marked events
        current_date = start_date

        while current_date <= last_date:

            if (
                current_date.weekday() < 5
                and current_date not in holiday_dates
                and current_date not in marked_dates
                and current_date not in approved_leave_dates
                and current_date not in approved_wfh_dates
            ):
                team_events.append({
                    "employee_id": employee.employee_id,
                    "employee_name": employee.full_name,
                    "title": "attendance Not Marked",
                    "event_type": "attendance_not_marked",
                    "start_date": current_date,
                    "end_date": current_date,
                    "status": "not_marked",
                    "description": "No attendance record found"
                })

            current_date += timedelta(days=1)

    # Add company holidays once
    team_events.extend(
        get_company_holiday_events(
            db,
            start_date,
            end_date
        )
    )

    team_events.sort(key=lambda event: event["start_date"])

    return team_events


# --------------------------------------------------
# 4. Get All Company Holidays
# --------------------------------------------------

def get_company_holidays(
    db: Session,
    year: int | None = None
):
    query = db.query(CompanyHoliday).filter(
        CompanyHoliday.is_active == True
    )

    if year is not None:
        query = query.filter(
            CompanyHoliday.holiday_date >= date(year, 1, 1),
            CompanyHoliday.holiday_date <= date(year, 12, 31)
        )

    return query.order_by(
        CompanyHoliday.holiday_date
    ).all()


# --------------------------------------------------
# 5. Create Company Holiday
# --------------------------------------------------

def create_company_holiday(
    db: Session,
    holiday_data: CompanyHolidayCreate,
    created_by: int
):
    holiday_name = holiday_data.holiday_name.strip()

    if not holiday_name:
        raise HTTPException(
            status_code=400,
            detail="Holiday name cannot be empty"
        )

    existing = db.query(CompanyHoliday).filter(
        CompanyHoliday.holiday_name == holiday_name,
        CompanyHoliday.holiday_date == holiday_data.holiday_date
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="This holiday already exists"
        )

    holiday = CompanyHoliday(
        holiday_name=holiday_name,
        holiday_date=holiday_data.holiday_date,
        description=holiday_data.description,
        holiday_type=holiday_data.holiday_type,
        created_by=created_by
    )

    try:
        db.add(holiday)
        db.commit()
        db.refresh(holiday)
        return holiday

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 6. Update Company Holiday
# --------------------------------------------------

def update_company_holiday(
    db: Session,
    holiday_id: int,
    holiday_data: CompanyHolidayUpdate
):
    holiday = db.query(CompanyHoliday).filter(
        CompanyHoliday.holiday_id == holiday_id,
        CompanyHoliday.is_active == True
    ).first()

    if holiday is None:
        raise HTTPException(
            status_code=404,
            detail="Company holiday not found"
        )

    update_data = holiday_data.model_dump(
        exclude_unset=True
    )

    if (
        "holiday_name" in update_data
        and (
            update_data["holiday_name"] is None
            or not update_data["holiday_name"].strip()
        )
    ):
        raise HTTPException(
            status_code=400,
            detail="Holiday name cannot be empty"
        )

    if (
        "holiday_date" in update_data
        and update_data["holiday_date"] is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Holiday date cannot be empty"
        )

    if "holiday_name" in update_data:
        update_data["holiday_name"] = (
            update_data["holiday_name"].strip()
        )

    new_name = update_data.get(
        "holiday_name",
        holiday.holiday_name
    )

    new_date = update_data.get(
        "holiday_date",
        holiday.holiday_date
    )

    duplicate = db.query(CompanyHoliday).filter(
        CompanyHoliday.holiday_id != holiday_id,
        CompanyHoliday.holiday_name == new_name,
        CompanyHoliday.holiday_date == new_date
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=400,
            detail="Another holiday with the same name and date already exists"
        )

    for key, value in update_data.items():
        setattr(holiday, key, value)

    try:
        db.commit()
        db.refresh(holiday)
        return holiday

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 7. Deactivate Company Holiday
# --------------------------------------------------

def deactivate_company_holiday(
    db: Session,
    holiday_id: int
):
    holiday = db.query(CompanyHoliday).filter(
        CompanyHoliday.holiday_id == holiday_id,
        CompanyHoliday.is_active == True
    ).first()

    if holiday is None:
        raise HTTPException(
            status_code=404,
            detail="Company holiday not found"
        )

    holiday.is_active = False

    try:
        db.commit()
        db.refresh(holiday)
        return holiday

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 8. Excel Date Helper
# --------------------------------------------------

def parse_excel_date(value):
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        value = value.strip()

        for date_format in (
            "%Y-%m-%d",
            "%d-%m-%Y",
            "%d/%m/%Y",
            "%d.%m.%Y"
        ):
            try:
                return datetime.strptime(
                    value,
                    date_format
                ).date()
            except ValueError:
                continue

    raise ValueError("Invalid holiday date format")


# --------------------------------------------------
# 9. Import Company Holidays From Excel
# --------------------------------------------------

def import_company_holidays(
    db: Session,
    file_bytes: bytes,
    created_by: int
):
    try:
        workbook = load_workbook(
            BytesIO(file_bytes),
            data_only=True
        )

        worksheet = workbook.active

        if worksheet.max_row < 2:
            raise HTTPException(
                status_code=400,
                detail="Excel file does not contain holiday records"
            )

        headers = {}

        for column_index, cell in enumerate(
            worksheet[1],
            start=1
        ):
            if cell.value is not None:
                header = str(cell.value).strip().lower()
                header = header.replace(" ", "_")
                headers[header] = column_index

        if (
            "holiday_name" not in headers
            or "holiday_date" not in headers
        ):
            raise HTTPException(
                status_code=400,
                detail=(
                    "Excel must contain Holiday Name "
                    "and Holiday Date columns"
                )
            )

        imported_rows = []
        file_duplicates = set()

        for row_number in range(2, worksheet.max_row + 1):

            name_value = worksheet.cell(
                row_number,
                headers["holiday_name"]
            ).value

            date_value = worksheet.cell(
                row_number,
                headers["holiday_date"]
            ).value

            if (
                name_value is None
                and date_value is None
            ):
                continue

            if name_value is None or date_value is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"Missing holiday name or date in row {row_number}"
                )

            holiday_name = str(name_value).strip()

            if not holiday_name:
                raise HTTPException(
                    status_code=400,
                    detail=f"Empty holiday name in row {row_number}"
                )

            try:
                holiday_date = parse_excel_date(date_value)
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid date in row {row_number}. Use YYYY-MM-DD format."
                )

            description = None
            holiday_type = None

            if "description" in headers:
                value = worksheet.cell(
                    row_number,
                    headers["description"]
                ).value

                description = (
                    str(value).strip()
                    if value is not None
                    else None
                )

            if "holiday_type" in headers:
                value = worksheet.cell(
                    row_number,
                    headers["holiday_type"]
                ).value

                holiday_type = (
                    str(value).strip()
                    if value is not None
                    else None
                )

            duplicate_key = (
                holiday_name.lower(),
                holiday_date
            )

            if duplicate_key in file_duplicates:
                raise HTTPException(
                    status_code=400,
                    detail=f"Duplicate holiday in Excel row {row_number}"
                )

            file_duplicates.add(duplicate_key)

            imported_rows.append({
                "holiday_name": holiday_name,
                "holiday_date": holiday_date,
                "description": description,
                "holiday_type": holiday_type,
                "created_by": created_by
            })

        if not imported_rows:
            raise HTTPException(
                status_code=400,
                detail="No valid holiday records found in Excel"
            )

        # Check existing database records before inserting
        for item in imported_rows:
            existing = db.query(CompanyHoliday).filter(
                CompanyHoliday.holiday_name == item["holiday_name"],
                CompanyHoliday.holiday_date == item["holiday_date"]
            ).first()

            if existing:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Holiday '{item['holiday_name']}' "
                        f"already exists for {item['holiday_date']}"
                    )
                )

        # Insert all records together
        for item in imported_rows:
            db.add(CompanyHoliday(**item))

        db.commit()

        return {
            "message": "Company holidays imported successfully",
            "imported_count": len(imported_rows)
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=f"Unable to process Excel file: {str(error)}"
        )
