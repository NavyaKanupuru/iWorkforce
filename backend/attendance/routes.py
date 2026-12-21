
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db

from attendance import service
from attendance.schemas import (
    attendanceCreate,
    attendanceUpdate,
    attendanceResponse,
    attendanceSettingCreate,
    attendanceSettingUpdate,
    attendanceSettingResponse
)

from auth.dependencies import get_current_user, require_roles
from employees.employees import Employee


router = APIRouter(
    prefix="/attendance",
    tags=["attendance"]
)

# Helper: Check whether a user can access an employee's attendance
def check_attendance_employee_access(
    db: Session,
    current_user: Employee,
    employee_id: int
):
    if current_user.role == "hr":
        return

    if current_user.role == "manager":
        employee = db.query(Employee).filter(
            Employee.employee_id == employee_id,
            Employee.reporting_manager_id == current_user.employee_id
        ).first()

        if employee:
            return

        raise HTTPException(
            status_code=403,
            detail="You can only access your assigned employees"
        )

    raise HTTPException(
        status_code=403,
        detail="You do not have permission"
    )


# 1. Get all attendance records
@router.get(
    "/",
    response_model=list[attendanceResponse],
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_all_attendance(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    records = service.get_all_attendance(db)

    if current_user.role == "hr":
        return records

    return [
        record for record in records
        if db.query(Employee).filter(
            Employee.employee_id == record.employee_id,
            Employee.reporting_manager_id == current_user.employee_id
        ).first()
    ]

# 1.1 Get attendance records pending HR/Manager review
@router.get(
    "/pending-review",
    response_model=list[attendanceResponse],
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_pending_attendance(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    records = service.get_pending_attendance(db)

    if current_user.role == "hr":
        return records

    return [
        record for record in records
        if db.query(Employee).filter(
            Employee.employee_id == record.employee_id,
            Employee.reporting_manager_id == current_user.employee_id
        ).first()
    ]

# 2. Get logged-in employee attendance history
@router.get(
    "/my-attendance",
    response_model=list[attendanceResponse]
)
def get_my_attendance(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return service.get_my_attendance(
        db,
        current_user.employee_id
    )


# 3. Get attendance by ID
@router.get(
    "/{attendance_id}",
    response_model=attendanceResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_attendance_by_id(
    attendance_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    attendance = service.get_attendance_by_id(db, attendance_id)

    if attendance is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="attendance record not found"
        )

    check_attendance_employee_access(
        db,
        current_user,
        attendance.employee_id
    )

    return attendance

# 4. Get attendance history for an employee
@router.get(
    "/employee/{employee_id}",
    response_model=list[attendanceResponse],
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_employee_attendance(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    check_attendance_employee_access(
        db,
        current_user,
        employee_id
    )

    return service.get_employee_attendance(db, employee_id)


# 5. Mark attendance manually
@router.post(
    "/",
    response_model=attendanceResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def mark_attendance(
    attendance_data: attendanceCreate,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    check_attendance_employee_access(
        db,
        current_user,
        attendance_data.employee_id
    )

    try:
        attendance = service.mark_attendance(db, attendance_data)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )

    if attendance is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="attendance already exists for this employee and date"
        )

    return attendance


# 6. Update attendance
@router.put(
    "/{attendance_id}",
    response_model=attendanceResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def update_attendance(
    attendance_id: int,
    attendance_data: attendanceUpdate,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    existing_attendance = service.get_attendance_by_id(
        db,
        attendance_id
    )

    if existing_attendance is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="attendance record not found"
        )

    check_attendance_employee_access(
        db,
        current_user,
        existing_attendance.employee_id
    )

    attendance = service.update_attendance(
        db,
        attendance_id,
        attendance_data
    )

    if attendance is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="attendance record not found"
        )

    return attendance


# 7. Get attendance settings
@router.get(
    "/settings/",
    response_model=attendanceSettingResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def get_attendance_settings(db: Session = Depends(get_db)):
    settings = service.get_attendance_settings(db)

    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="attendance settings not found"
        )

    return settings


# 8. Create attendance settings
@router.post(
    "/settings/",
    response_model=attendanceSettingResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("hr"))]
)
def create_attendance_settings(
    settings_data: attendanceSettingCreate,
    db: Session = Depends(get_db)
):
    try:
        settings = service.create_attendance_settings(
            db,
            settings_data
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )

    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="attendance settings already exist"
        )

    return settings


# 9. Update attendance settings
@router.put(
    "/settings/",
    response_model=attendanceSettingResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def update_attendance_settings(
    settings_data: attendanceSettingUpdate,
    db: Session = Depends(get_db)
):
    try:
        settings = service.update_attendance_settings(
            db,
            settings_data
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )

    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="attendance settings not found"
        )

    return settings


# 10. Employee self check-in
@router.post(
    "/check-in",
    response_model=attendanceResponse,
    status_code=status.HTTP_201_CREATED
)
def employee_check_in(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return service.employee_check_in(
            db,
            current_user.employee_id
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )


# 11. Employee self check-out
@router.post(
    "/check-out",
    response_model=attendanceResponse
)
def employee_check_out(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return service.employee_check_out(
            db,
            current_user.employee_id
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )


# 12. Automatically mark employees absent
@router.post(
    "/mark-absent",
    dependencies=[Depends(require_roles("hr"))]
)
def mark_absent_employees(
    db: Session = Depends(get_db)
):
    try:
        records = service.mark_absent_employees(db)

        return {
            "message": "absent attendance records processed successfully",
            "total_absent": len(records),
            "records": records
        }

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )
