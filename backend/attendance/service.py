
from datetime import date, datetime
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from attendance.attendance import Attendance
from attendance.attendance_settings import attendanceSetting
from company_settings.models import CompanySettings
from leaves.leave_requests import LeaveRequest

from attendance.schemas import (
    attendanceCreate,
    attendanceUpdate,
    attendanceSettingCreate,
    attendanceSettingUpdate
)


# --------------------------------------------------
# 0. Indian Standard Time (IST)
# --------------------------------------------------

IST = ZoneInfo("Asia/Kolkata")


def get_ist_now():
    return datetime.now(IST).replace(tzinfo=None)


def get_indian_datetime():
    return datetime.now(IST).replace(tzinfo=None)


def get_indian_date():
    return get_indian_datetime().date()


# --------------------------------------------------
# 1. Get company attendance settings
# --------------------------------------------------

def get_company_settings(db: Session):
    settings = db.query(CompanySettings).filter(
        CompanySettings.setting_id == 1
    ).first()

    if settings is None:
        raise ValueError("Company settings are not configured")

    return settings


# --------------------------------------------------
# 2. Check whether a date is a working day
# --------------------------------------------------

def is_working_day(target_date: date, settings):
    working_days = [
        day.strip()
        for day in settings.working_days.split(",")
    ]

    return target_date.strftime("%A") in working_days


# --------------------------------------------------
# 3. Get all attendance records
# --------------------------------------------------

def get_all_attendance(db: Session):
    return db.query(Attendance).all()


# --------------------------------------------------
# 4. Get attendance by ID
# --------------------------------------------------

def get_attendance_by_id(db: Session, attendance_id: int):
    return db.query(Attendance).filter(
        Attendance.attendance_id == attendance_id
    ).first()


# --------------------------------------------------
# 5. Get employee attendance
# --------------------------------------------------

def get_employee_attendance(db: Session, employee_id: int):
    return db.query(Attendance).filter(
        Attendance.employee_id == employee_id
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()


# --------------------------------------------------
# 6. Check approved leave
# --------------------------------------------------

def has_approved_leave(
    db: Session,
    employee_id: int,
    target_date: date
):
    return db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id,
        LeaveRequest.status == "approved",
        LeaveRequest.start_date <= target_date,
        LeaveRequest.end_date >= target_date
    ).first() is not None


# --------------------------------------------------
# 7. Mark attendance manually
# --------------------------------------------------

def mark_attendance(db: Session, attendance_data: attendanceCreate):

    try:
        settings = get_company_settings(db)

        existing = db.query(Attendance).filter(
            Attendance.employee_id == attendance_data.employee_id,
            Attendance.attendance_date == attendance_data.attendance_date
        ).first()

        if existing:
            return None

        if not is_working_day(attendance_data.attendance_date, settings):
            raise ValueError(
                "Attendance cannot be marked on a weekly holiday"
            )

        new_attendance = Attendance(
            employee_id=attendance_data.employee_id,
            attendance_date=attendance_data.attendance_date,
            check_in=attendance_data.check_in,
            check_out=attendance_data.check_out,
            status=attendance_data.status,
            remark=attendance_data.remark
        )

        db.add(new_attendance)
        db.commit()
        db.refresh(new_attendance)

        return new_attendance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 8. Update attendance manually
# --------------------------------------------------

def update_attendance(
    db: Session,
    attendance_id: int,
    attendance_data: attendanceUpdate
):
    try:
        existing_attendance = get_attendance_by_id(
            db,
            attendance_id
        )

        if existing_attendance is None:
            return None

        update_data = attendance_data.model_dump(
            exclude_unset=True
        )

        for field, value in update_data.items():
            setattr(existing_attendance, field, value)

        db.commit()
        db.refresh(existing_attendance)

        return existing_attendance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 9. Calculate actual working hours
# --------------------------------------------------

def calculate_working_hours(
    check_in: datetime,
    check_out: datetime,
    attendance_date: date,
    settings
):
    total_seconds = (check_out - check_in).total_seconds()

    break_start = datetime.combine(
        attendance_date,
        settings.break_start_time
    )

    break_end = datetime.combine(
        attendance_date,
        settings.break_end_time
    )

    overlap_start = max(check_in, break_start)
    overlap_end = min(check_out, break_end)

    break_seconds = max(
        0,
        (overlap_end - overlap_start).total_seconds()
    )

    worked_seconds = max(
        0,
        total_seconds - break_seconds
    )

    return worked_seconds / 3600


# --------------------------------------------------
# 10. Calculate attendance status
# --------------------------------------------------

def calculate_attendance_status(
    attendance_record,
    settings
):
    if (
        attendance_record.check_in is None
        or attendance_record.check_out is None
    ):
        return attendance_record.status

    worked_hours = calculate_working_hours(
        attendance_record.check_in,
        attendance_record.check_out,
        attendance_record.attendance_date,
        settings
    )

    full_day_hours = float(settings.full_day_hours)
    half_day_hours = float(settings.half_day_hours)

    if worked_hours >= full_day_hours:
        return "present"

    if worked_hours >= half_day_hours:
        return "half_day"

    return "absent"


# --------------------------------------------------
# 11. Employee self check-in
# --------------------------------------------------

def employee_check_in(db: Session, employee_id: int):

    try:
        current_datetime = get_indian_datetime()
        today = current_datetime.date()
        current_time = current_datetime.time()

        settings = get_company_settings(db)

        if not is_working_day(today, settings):
            raise ValueError(
                "Today is not a company working day"
            )

        # Prevent check-in before office opening time
        if current_time < settings.office_start_time:
            raise ValueError(
                "Check-in is not allowed before office opening time."
            )

        # Prevent check-in at or after office closing time
        if current_time >= settings.office_end_time:
            raise ValueError(
                "Office closing time has passed. "
                "Please contact your manager or HR"
            )

        existing = db.query(Attendance).filter(
            Attendance.employee_id == employee_id,
            Attendance.attendance_date == today
        ).first()

        if existing:
            raise ValueError(
                "Attendance has already been marked for today"
            )

        if has_approved_leave(db, employee_id, today):
            raise ValueError(
                "You have approved leave today. "
                "Check-in is not required"
            )

        # Every successful check-in starts with Present.
        # No Late status is assigned.

        new_attendance = Attendance(
            employee_id=employee_id,
            attendance_date=today,
            check_in=current_datetime,
            status="present"
        )

        db.add(new_attendance)
        db.commit()
        db.refresh(new_attendance)

        return new_attendance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 12. Employee self check-out
# --------------------------------------------------

def employee_check_out(db: Session, employee_id: int):

    try:
        current_datetime = get_indian_datetime()
        today = current_datetime.date()
        current_time = current_datetime.time()

        settings = get_company_settings(db)

        # Prevent check-out on weekly holidays
        if not is_working_day(today, settings):
            raise ValueError(
                "Today is not a company working day"
            )

        # Prevent check-out before office opening time
        if current_time < settings.office_start_time:
            raise ValueError(
                "Check-out is not allowed before office opening time."
            )

        # Prevent check-out at or after office closing time
        if current_time >= settings.office_end_time:
            raise ValueError(
                "Office closing time has passed. "
                "Please contact your manager or HR"
            )

        attendance_record = db.query(Attendance).filter(
            Attendance.employee_id == employee_id,
            Attendance.attendance_date == today
        ).first()

        if (
            attendance_record is None
            or attendance_record.check_in is None
        ):
            raise ValueError(
                "Please check in before checking out"
            )

        if attendance_record.check_out is not None:
            raise ValueError(
                "You have already checked out today"
            )

        if current_datetime < attendance_record.check_in:
            raise ValueError(
                "Check-out time cannot be before check-in time"
            )

        attendance_record.check_out = current_datetime

        if settings.automatic_status:
            attendance_record.status = calculate_attendance_status(
                attendance_record,
                settings
            )

        db.commit()
        db.refresh(attendance_record)

        return attendance_record

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 13. Automatically mark employees absent
# --------------------------------------------------

def mark_absent_employees(db: Session):

    try:
        current_datetime = get_indian_datetime()
        today = current_datetime.date()

        settings = get_company_settings(db)

        if not settings.automatic_status:
            return []

        if not is_working_day(today, settings):
            return []

        if current_datetime.time() < settings.office_end_time:
            raise ValueError(
                "Absent cutoff time has not been reached"
            )

        from employees.employees import Employee

        employees = db.query(Employee).filter(
            Employee.is_active == True,
            Employee.role == "employee"
        ).all()

        absent_records = []

        for employee in employees:

            existing = db.query(Attendance).filter(
                Attendance.employee_id == employee.employee_id,
                Attendance.attendance_date == today
            ).first()

            if existing:
                continue

            if has_approved_leave(
                db,
                employee.employee_id,
                today
            ):
                continue

            absent_record = Attendance(
                employee_id=employee.employee_id,
                attendance_date=today,
                status="absent",
                remark=(
                    "Automatically marked absent after "
                    "office closing time"
                )
            )

            db.add(absent_record)
            absent_records.append(absent_record)

        db.commit()

        for record in absent_records:
            db.refresh(record)

        return absent_records

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 14. Get logged-in employee attendance history
# --------------------------------------------------

def get_my_attendance(db: Session, employee_id: int):

    return db.query(Attendance).filter(
        Attendance.employee_id == employee_id
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()


# --------------------------------------------------
# 15. Attendance settings functions
# --------------------------------------------------

def get_attendance_settings(db: Session):
    return db.query(attendanceSetting).first()


def create_attendance_settings(
    db: Session,
    settings_data: attendanceSettingCreate
):
    try:
        existing = get_attendance_settings(db)

        if existing:
            return None

        if not (
            settings_data.work_start_time
            < settings_data.absent_after_time
        ):
            raise ValueError("Invalid attendance time settings")

        settings = attendanceSetting(
            work_start_time=settings_data.work_start_time,
            absent_after_time=settings_data.absent_after_time
        )

        db.add(settings)
        db.commit()
        db.refresh(settings)

        return settings

    except Exception:
        db.rollback()
        raise


def update_attendance_settings(
    db: Session,
    settings_data: attendanceSettingUpdate
):
    try:
        settings = get_attendance_settings(db)

        if settings is None:
            return None

        update_data = settings_data.model_dump(
            exclude_unset=True
        )

        new_work_start = update_data.get(
            "work_start_time",
            settings.work_start_time
        )

        new_absent_after = update_data.get(
            "absent_after_time",
            settings.absent_after_time
        )

        if not new_work_start < new_absent_after:
            raise ValueError("Invalid attendance time settings")

        for field, value in update_data.items():
            setattr(settings, field, value)

        db.commit()
        db.refresh(settings)

        return settings

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 16. Get attendance records pending HR/Manager review
# --------------------------------------------------

def get_pending_attendance(db: Session):

    today = get_indian_date()

    return db.query(Attendance).filter(
        Attendance.attendance_date < today,
        Attendance.check_in.isnot(None),
        Attendance.check_out.is_(None)
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()
from datetime import date, datetime
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from attendance.attendance import Attendance
from attendance.attendance_settings import attendanceSetting
from company_settings.models import CompanySettings
from leaves.leave_requests import LeaveRequest

from attendance.schemas import (
    attendanceCreate,
    attendanceUpdate,
    attendanceSettingCreate,
    attendanceSettingUpdate
)


# --------------------------------------------------
# 0. Indian Standard Time (IST)
# --------------------------------------------------

IST = ZoneInfo("Asia/Kolkata")


def get_ist_now():
    return datetime.now(IST).replace(tzinfo=None)


def get_indian_datetime():
    return datetime.now(IST).replace(tzinfo=None)


def get_indian_date():
    return get_indian_datetime().date()


# --------------------------------------------------
# Helper: Combine attendance date and time
# --------------------------------------------------

def combine_attendance_datetime(
    attendance_date: date,
    attendance_time
):
    if attendance_time is None:
        return None

    return datetime.combine(
        attendance_date,
        attendance_time
    )


# --------------------------------------------------
# 1. Get company attendance settings
# --------------------------------------------------

def get_company_settings(db: Session):
    settings = db.query(CompanySettings).filter(
        CompanySettings.setting_id == 1
    ).first()

    if settings is None:
        raise ValueError("Company settings are not configured")

    return settings


# --------------------------------------------------
# 2. Check whether a date is a working day
# --------------------------------------------------

def is_working_day(target_date: date, settings):
    working_days = [
        day.strip()
        for day in settings.working_days.split(",")
    ]

    return target_date.strftime("%A") in working_days


# --------------------------------------------------
# 3. Get all attendance records
# --------------------------------------------------

def get_all_attendance(db: Session):
    return db.query(Attendance).all()


# --------------------------------------------------
# 4. Get attendance by ID
# --------------------------------------------------

def get_attendance_by_id(db: Session, attendance_id: int):
    return db.query(Attendance).filter(
        Attendance.attendance_id == attendance_id
    ).first()


# --------------------------------------------------
# 5. Get employee attendance
# --------------------------------------------------

def get_employee_attendance(db: Session, employee_id: int):
    return db.query(Attendance).filter(
        Attendance.employee_id == employee_id
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()


# --------------------------------------------------
# 6. Check approved leave
# --------------------------------------------------

def has_approved_leave(
    db: Session,
    employee_id: int,
    target_date: date
):
    return db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id,
        LeaveRequest.status == "approved",
        LeaveRequest.start_date <= target_date,
        LeaveRequest.end_date >= target_date
    ).first() is not None


# --------------------------------------------------
# 7. Mark attendance manually
# --------------------------------------------------

def mark_attendance(db: Session, attendance_data: attendanceCreate):

    try:
        settings = get_company_settings(db)

        existing = db.query(Attendance).filter(
            Attendance.employee_id == attendance_data.employee_id,
            Attendance.attendance_date == attendance_data.attendance_date
        ).first()

        if existing:
            return None

        if not is_working_day(attendance_data.attendance_date, settings):
            raise ValueError(
                "Attendance cannot be marked on a weekly holiday"
            )

        new_attendance = Attendance(
            employee_id=attendance_data.employee_id,
            attendance_date=attendance_data.attendance_date,
            check_in=combine_attendance_datetime(
                attendance_data.attendance_date,
                attendance_data.check_in
            ),
            check_out=combine_attendance_datetime(
                attendance_data.attendance_date,
                attendance_data.check_out
            ),
            status=attendance_data.status,
            remark=attendance_data.remark
        )

        db.add(new_attendance)
        db.commit()
        db.refresh(new_attendance)

        return new_attendance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 8. Update attendance manually
# --------------------------------------------------

def update_attendance(
    db: Session,
    attendance_id: int,
    attendance_data: attendanceUpdate
):
    try:
        existing_attendance = get_attendance_by_id(
            db,
            attendance_id
        )

        if existing_attendance is None:
            return None

        update_data = attendance_data.model_dump(
            exclude_unset=True
        )

        for field, value in update_data.items():

            if field in ("check_in", "check_out"):
                value = combine_attendance_datetime(
                    existing_attendance.attendance_date,
                    value
                )

            setattr(existing_attendance, field, value)

        db.commit()
        db.refresh(existing_attendance)

        return existing_attendance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 9. Calculate actual working hours
# --------------------------------------------------

def calculate_working_hours(
    check_in: datetime,
    check_out: datetime,
    attendance_date: date,
    settings
):
    total_seconds = (check_out - check_in).total_seconds()

    break_start = datetime.combine(
        attendance_date,
        settings.break_start_time
    )

    break_end = datetime.combine(
        attendance_date,
        settings.break_end_time
    )

    overlap_start = max(check_in, break_start)
    overlap_end = min(check_out, break_end)

    break_seconds = max(
        0,
        (overlap_end - overlap_start).total_seconds()
    )

    worked_seconds = max(
        0,
        total_seconds - break_seconds
    )

    return worked_seconds / 3600


# --------------------------------------------------
# 10. Calculate attendance status
# --------------------------------------------------

def calculate_attendance_status(
    attendance_record,
    settings
):
    if (
        attendance_record.check_in is None
        or attendance_record.check_out is None
    ):
        return attendance_record.status

    worked_hours = calculate_working_hours(
        attendance_record.check_in,
        attendance_record.check_out,
        attendance_record.attendance_date,
        settings
    )

    full_day_hours = float(settings.full_day_hours)
    half_day_hours = float(settings.half_day_hours)

    if worked_hours >= full_day_hours:
        return "present"

    if worked_hours >= half_day_hours:
        return "half_day"

    return "absent"


# --------------------------------------------------
# 11. Employee self check-in
# --------------------------------------------------

def employee_check_in(db: Session, employee_id: int):

    try:
        current_datetime = get_indian_datetime()
        today = current_datetime.date()
        current_time = current_datetime.time()

        settings = get_company_settings(db)

        if not is_working_day(today, settings):
            raise ValueError(
                "Today is not a company working day"
            )

        if current_time < settings.office_start_time:
            raise ValueError(
                "Check-in is not allowed before office opening time."
            )

        if current_time >= settings.office_end_time:
            raise ValueError(
                "Office closing time has passed. "
                "Please contact your manager or HR"
            )

        existing = db.query(Attendance).filter(
            Attendance.employee_id == employee_id,
            Attendance.attendance_date == today
        ).first()

        if existing:
            raise ValueError(
                "Attendance has already been marked for today"
            )

        if has_approved_leave(db, employee_id, today):
            raise ValueError(
                "You have approved leave today. "
                "Check-in is not required"
            )

        new_attendance = Attendance(
            employee_id=employee_id,
            attendance_date=today,
            check_in=current_datetime,
            status="present"
        )

        db.add(new_attendance)
        db.commit()
        db.refresh(new_attendance)

        return new_attendance

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 12. Employee self check-out
# --------------------------------------------------

def employee_check_out(db: Session, employee_id: int):

    try:
        current_datetime = get_indian_datetime()
        today = current_datetime.date()
        current_time = current_datetime.time()

        settings = get_company_settings(db)

        if not is_working_day(today, settings):
            raise ValueError(
                "Today is not a company working day"
            )

        if current_time < settings.office_start_time:
            raise ValueError(
                "Check-out is not allowed before office opening time."
            )

        if current_time >= settings.office_end_time:
            raise ValueError(
                "Office closing time has passed. "
                "Please contact your manager or HR"
            )

        attendance_record = db.query(Attendance).filter(
            Attendance.employee_id == employee_id,
            Attendance.attendance_date == today
        ).first()

        if (
            attendance_record is None
            or attendance_record.check_in is None
        ):
            raise ValueError(
                "Please check in before checking out"
            )

        if attendance_record.check_out is not None:
            raise ValueError(
                "You have already checked out today"
            )

        if current_datetime < attendance_record.check_in:
            raise ValueError(
                "Check-out time cannot be before check-in time"
            )

        attendance_record.check_out = current_datetime

        if settings.automatic_status:
            attendance_record.status = calculate_attendance_status(
                attendance_record,
                settings
            )

        db.commit()
        db.refresh(attendance_record)

        return attendance_record

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 13. Automatically mark employees absent
# --------------------------------------------------

def mark_absent_employees(db: Session):

    try:
        current_datetime = get_indian_datetime()
        today = current_datetime.date()

        settings = get_company_settings(db)

        if not settings.automatic_status:
            return []

        if not is_working_day(today, settings):
            return []

        if current_datetime.time() < settings.office_end_time:
            raise ValueError(
                "Absent cutoff time has not been reached"
            )

        from employees.employees import Employee

        employees = db.query(Employee).filter(
            Employee.is_active == True,
            Employee.role == "employee"
        ).all()

        absent_records = []

        for employee in employees:

            existing = db.query(Attendance).filter(
                Attendance.employee_id == employee.employee_id,
                Attendance.attendance_date == today
            ).first()

            if existing:
                continue

            if has_approved_leave(
                db,
                employee.employee_id,
                today
            ):
                continue

            absent_record = Attendance(
                employee_id=employee.employee_id,
                attendance_date=today,
                status="absent",
                remark=(
                    "Automatically marked absent after "
                    "office closing time"
                )
            )

            db.add(absent_record)
            absent_records.append(absent_record)

        db.commit()

        for record in absent_records:
            db.refresh(record)

        return absent_records

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 14. Get logged-in employee attendance history
# --------------------------------------------------

def get_my_attendance(db: Session, employee_id: int):

    return db.query(Attendance).filter(
        Attendance.employee_id == employee_id
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()


# --------------------------------------------------
# 15. Attendance settings functions
# --------------------------------------------------

def get_attendance_settings(db: Session):
    return db.query(attendanceSetting).first()


def create_attendance_settings(
    db: Session,
    settings_data: attendanceSettingCreate
):
    try:
        existing = get_attendance_settings(db)

        if existing:
            return None

        if not (
            settings_data.work_start_time
            < settings_data.absent_after_time
        ):
            raise ValueError("Invalid attendance time settings")

        settings = attendanceSetting(
            work_start_time=settings_data.work_start_time,
            absent_after_time=settings_data.absent_after_time
        )

        db.add(settings)
        db.commit()
        db.refresh(settings)

        return settings

    except Exception:
        db.rollback()
        raise


def update_attendance_settings(
    db: Session,
    settings_data: attendanceSettingUpdate
):
    try:
        settings = get_attendance_settings(db)

        if settings is None:
            return None

        update_data = settings_data.model_dump(
            exclude_unset=True
        )

        new_work_start = update_data.get(
            "work_start_time",
            settings.work_start_time
        )

        new_absent_after = update_data.get(
            "absent_after_time",
            settings.absent_after_time
        )

        if not new_work_start < new_absent_after:
            raise ValueError("Invalid attendance time settings")

        for field, value in update_data.items():
            setattr(settings, field, value)

        db.commit()
        db.refresh(settings)

        return settings

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 16. Get attendance records pending HR/Manager review
# --------------------------------------------------

def get_pending_attendance(db: Session):

    today = get_indian_date()

    return db.query(Attendance).filter(
        Attendance.attendance_date < today,
        Attendance.check_in.isnot(None),
        Attendance.check_out.is_(None)
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()
