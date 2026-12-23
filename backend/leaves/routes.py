
from datetime import date
from pathlib import Path
import uuid

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database import get_db
from leaves import service
from leaves.leave_requests import LeaveRequest

from leaves.schemas import (
    LeaveTypeCreate,
    LeaveTypeUpdate,
    LeaveTypeStatusUpdate,
    LeaveTypeResponse,
    EmployeeLeaveBalanceResponse,
    LeaveBalanceUpdate,
    LeaveRequestCreate,
    ManagerLeaveReview,
    HRLeaveReview,
    LeaveRequestResponse,
    LeaveRequestOnBehalfCreate
)

from auth.dependencies import get_current_user, require_roles
from employees.employees import Employee


router = APIRouter(
    prefix="/leaves",
    tags=["Leaves"]
)


# --------------------------------------------------
# Medical certificate settings
# --------------------------------------------------

UPLOAD_DIR = (
    Path(__file__).resolve().parent.parent
    / "uploads"
    / "medical_certificates"
)

ALLOWED_FILES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png"
}

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


# --------------------------------------------------
# Helper: Check employee access
# --------------------------------------------------


def check_employee_access(
    db: Session,
    current_user: Employee,
    employee_id: int
):

    # HR can access all employee records
    if current_user.role == "hr":
        return

    # Employee can access only their own records
    if current_user.role == "employee":

        if current_user.employee_id == employee_id:
            return

        raise HTTPException(
            status_code=403,
            detail="You can only access your own records"
        )

    # Manager can access their own records
    # and records of their assigned employees
    if current_user.role == "manager":

        if current_user.employee_id == employee_id:
            return

        employee = db.query(Employee).filter(
            Employee.employee_id == employee_id
        ).first()

        if (
            employee
            and employee.reporting_manager_id == current_user.employee_id
        ):
            return

        raise HTTPException(
            status_code=403,
            detail="You can only access your own records and your assigned employees' records"
        )

    raise HTTPException(
        status_code=403,
        detail="You do not have permission"
    )



# --------------------------------------------------
# Helper: Validate medical certificate content
# --------------------------------------------------

def validate_file_content(
    extension: str,
    content: bytes
):

    if extension == ".pdf":
        return content.startswith(b"%PDF-")

    if extension in [".jpg", ".jpeg"]:
        return content.startswith(b"\xff\xd8\xff")

    if extension == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")

    return False


# ==================================================
# 1. LEAVE TYPE MANAGEMENT
# ==================================================


# 1. Get all active leave types
@router.get(
    "/types",
    response_model=list[LeaveTypeResponse]
)
def get_all_leave_types(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return service.get_all_leave_types(db)


# 2. Get leave type by ID
@router.get(
    "/types/{leave_type_id}",
    response_model=LeaveTypeResponse
)
def get_leave_type_by_id(
    leave_type_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    leave_type = service.get_leave_type_by_id(
        db,
        leave_type_id
    )

    if leave_type is None:
        raise HTTPException(
            status_code=404,
            detail="Leave type not found"
        )

    return leave_type


# 3. Create leave type - HR only
@router.post(
    "/types",
    response_model=LeaveTypeResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("hr"))]
)
def create_leave_type(
    leave_data: LeaveTypeCreate,
    db: Session = Depends(get_db)
):

    try:
        return service.create_leave_type(
            db,
            leave_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 4. Update leave type - HR only
@router.put(
    "/types/{leave_type_id}",
    response_model=LeaveTypeResponse,
    dependencies=[Depends(require_roles("hr"))]
)
def update_leave_type(
    leave_type_id: int,
    leave_data: LeaveTypeUpdate,
    db: Session = Depends(get_db)
):

    try:
        return service.update_leave_type(
            db=db,
            leave_type_id=leave_type_id,
            leave_data=leave_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 5. Activate or deactivate leave type - HR only
@router.patch(
    "/types/{leave_type_id}/status",
    response_model=LeaveTypeResponse,
    dependencies=[Depends(require_roles("hr"))]
)
def update_leave_type_status(
    leave_type_id: int,
    status_data: LeaveTypeStatusUpdate,
    db: Session = Depends(get_db)
):

    try:
        return service.update_leave_type_status(
            db=db,
            leave_type_id=leave_type_id,
            is_active=status_data.is_active
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==================================================
# 2. EMPLOYEE LEAVE BALANCE MANAGEMENT
# ==================================================


# 6. Get employee leave balances
@router.get(
    "/balances/{employee_id}",
    response_model=list[EmployeeLeaveBalanceResponse]
)
def get_employee_leave_balances(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    leave_year: int = date.today().year,
    db: Session = Depends(get_db)
):

    check_employee_access(
        db,
        current_user,
        employee_id
    )

    return service.get_employee_leave_balance_details(
        db=db,
        employee_id=employee_id,
        leave_year=leave_year
    )


# 7. Get logged-in employee leave balances
@router.get(
    "/my-balance",
    response_model=list[EmployeeLeaveBalanceResponse]
)
def get_my_leave_balance(
    current_user: Employee = Depends(get_current_user),
    leave_year: int = date.today().year,
    db: Session = Depends(get_db)
):

    return service.get_employee_leave_balance_details(
        db=db,
        employee_id=current_user.employee_id,
        leave_year=leave_year
    )


# 8. Update an employee's leave allocation - HR only
@router.put(
    "/balances/{employee_id}/{leave_type_id}",
    dependencies=[Depends(require_roles("hr"))]
)
def update_employee_leave_balance(
    employee_id: int,
    leave_type_id: int,
    balance_data: LeaveBalanceUpdate,
    leave_year: int = date.today().year,
    db: Session = Depends(get_db)
):

    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    try:
        return service.update_employee_leave_balance(
            db=db,
            employee_id=employee_id,
            leave_type_id=leave_type_id,
            leave_year=leave_year,
            allocated_days=balance_data.allocated_days
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==================================================
# 3. LEAVE REQUEST MANAGEMENT
# ==================================================


# 9. Get leave requests awaiting the logged-in
# manager's review OR HR's final review
@router.get(
    "/requests",
    response_model=list[LeaveRequestResponse],
    dependencies=[Depends(require_roles("hr", "manager"))]
)
def get_all_leave_requests(
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # HR sees requests already reviewed by a manager
    # but not yet reviewed by HR.
    if current_user.role == "hr":

        return db.query(LeaveRequest).filter(
            LeaveRequest.status == "pending",
            LeaveRequest.manager_status.isnot(None),
            LeaveRequest.hr_status.is_(None)
        ).order_by(
            LeaveRequest.created_at.desc()
        ).all()

    # Manager sees only requests from assigned employees
    # that have not yet received a manager decision.
    return db.query(LeaveRequest).join(
        Employee,
        LeaveRequest.employee_id == Employee.employee_id
    ).filter(
        Employee.reporting_manager_id == current_user.employee_id,
        LeaveRequest.status == "pending",
        LeaveRequest.manager_status.is_(None)
    ).order_by(
        LeaveRequest.created_at.desc()
    ).all()


# 10. Get leave request by ID
@router.get(
    "/requests/{leave_request_id}",
    response_model=LeaveRequestResponse
)
def get_leave_request_by_id(
    leave_request_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    leave_request = service.get_leave_request_by_id(
        db,
        leave_request_id
    )

    if leave_request is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    check_employee_access(
        db,
        current_user,
        leave_request.employee_id
    )

    return leave_request


# 11. Get employee leave requests
@router.get(
    "/employee/{employee_id}/requests",
    response_model=list[LeaveRequestResponse]
)
def get_employee_leave_requests(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    check_employee_access(
        db,
        current_user,
        employee_id
    )

    return service.get_employee_leave_requests(
        db,
        employee_id
    )


# 12. Submit leave request - Employee
@router.post(
    "/requests",
    response_model=LeaveRequestResponse,
    status_code=status.HTTP_201_CREATED
)
def create_leave_request(
    leave_data: LeaveRequestCreate,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:
        return service.create_leave_request(
            db=db,
            employee_id=current_user.employee_id,
            applied_by=current_user.employee_id,
            leave_data=leave_data,
            allow_today=False
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 13. Apply leave on behalf of employee - Manager or HR
@router.post(
    "/requests/on-behalf",
    response_model=LeaveRequestResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def apply_leave_on_behalf(
    leave_data: LeaveRequestOnBehalfCreate,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    check_employee_access(
        db,
        current_user,
        leave_data.employee_id
    )

    try:
        return service.create_leave_request(
            db=db,
            leave_data=leave_data,
            employee_id=leave_data.employee_id,
            applied_by=current_user.employee_id,
            allow_today=True
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==================================================
# 4. MEDICAL CERTIFICATE MANAGEMENT
# ==================================================


# 14. Upload medical certificate
@router.post(
    "/requests/{leave_request_id}/certificate"
)
async def upload_medical_certificate(
    leave_request_id: int,
    file: UploadFile = File(...),
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    leave_request = service.get_leave_request_by_id(
        db,
        leave_request_id
    )

    if leave_request is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    if current_user.role == "employee":

        if current_user.employee_id != leave_request.employee_id:
            raise HTTPException(
                status_code=403,
                detail="You can upload certificates only for your own leave requests"
            )

    elif current_user.role == "manager":

        employee = db.query(Employee).filter(
            Employee.employee_id == leave_request.employee_id,
            Employee.reporting_manager_id == current_user.employee_id
        ).first()

        if not employee:
            raise HTTPException(
                status_code=403,
                detail="You can upload certificates only for your assigned employees"
            )

    elif current_user.role != "hr":

        raise HTTPException(
            status_code=403,
            detail="You are not allowed to upload medical certificates"
        )

    if leave_request.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Certificate can only be uploaded for pending leave requests"
        )

    leave_type = service.get_leave_type_by_id(
        db,
        leave_request.leave_type_id
    )

    if (
        not leave_type
        or not leave_type.requires_certificate
        or leave_type.certificate_after_days is None
        or leave_request.total_days <= leave_type.certificate_after_days
    ):
        raise HTTPException(
            status_code=400,
            detail="A medical certificate is not required for this leave request"
        )

    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_FILES:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, JPG, JPEG and PNG files are allowed"
        )

    if file.content_type != ALLOWED_FILES[extension]:
        raise HTTPException(
            status_code=400,
            detail="File content type does not match its extension"
        )

    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size cannot exceed 5 MB"
        )

    if not validate_file_content(extension, content):
        raise HTTPException(
            status_code=400,
            detail="Invalid file content"
        )

    UPLOAD_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    filename = f"{uuid.uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / filename

    old_filename = leave_request.medical_certificate_path

    try:
        file_path.write_bytes(content)

        leave_request.medical_certificate_path = filename

        db.commit()
        db.refresh(leave_request)

    except Exception:
        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise

    finally:
        await file.close()

    if old_filename and old_filename != filename:

        old_path = UPLOAD_DIR / Path(old_filename).name

        if old_path.exists() and old_path.parent == UPLOAD_DIR:
            old_path.unlink()

    return {
        "message": "Medical certificate uploaded successfully",
        "leave_request_id": leave_request_id,
        "filename": filename
    }


# 15. View or download medical certificate
@router.get(
    "/requests/{leave_request_id}/certificate"
)
def view_medical_certificate(
    leave_request_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    leave_request = service.get_leave_request_by_id(
        db,
        leave_request_id
    )

    if leave_request is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    check_employee_access(
        db,
        current_user,
        leave_request.employee_id
    )

    if not leave_request.medical_certificate_path:
        raise HTTPException(
            status_code=404,
            detail="Medical certificate not uploaded"
        )

    filename = Path(
        leave_request.medical_certificate_path
    ).name

    file_path = UPLOAD_DIR / filename

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Medical certificate file not found"
        )

    extension = file_path.suffix.lower()

    return FileResponse(
        path=file_path,
        media_type=ALLOWED_FILES.get(
            extension,
            "application/octet-stream"
        ),
        filename=filename
    )


# ==================================================
# 5. TWO-STAGE LEAVE APPROVAL
# ==================================================


# 16. Manager review - Manager only
@router.put(
    "/requests/{leave_request_id}/manager-review",
    response_model=LeaveRequestResponse,
    dependencies=[Depends(require_roles("manager"))]
)
def manager_review_leave_request(
    leave_request_id: int,
    review_data: ManagerLeaveReview,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    leave_request = service.get_leave_request_by_id(
        db,
        leave_request_id
    )

    if leave_request is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    # Only the employee's assigned manager can review.
    employee = db.query(Employee).filter(
        Employee.employee_id == leave_request.employee_id,
        Employee.reporting_manager_id == current_user.employee_id
    ).first()

    if employee is None:
        raise HTTPException(
            status_code=403,
            detail="You can review leave requests only for your assigned employees"
        )

    try:
        return service.manager_review_leave_request(
            db=db,
            leave_request_id=leave_request_id,
            reviewer_id=current_user.employee_id,
            review_data=review_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 17. HR final review - HR only
@router.put(
    "/requests/{leave_request_id}/hr-review",
    response_model=LeaveRequestResponse,
    dependencies=[Depends(require_roles("hr"))]
)
def hr_review_leave_request(
    leave_request_id: int,
    review_data: HRLeaveReview,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    leave_request = service.get_leave_request_by_id(
        db,
        leave_request_id
    )

    if leave_request is None:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    try:
        return service.hr_review_leave_request(
            db=db,
            leave_request_id=leave_request_id,
            reviewer_id=current_user.employee_id,
            review_data=review_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==================================================
# 6. CANCEL LEAVE
# ==================================================


# 18. Cancel leave request - Employee only
@router.put(
    "/requests/{leave_request_id}/cancel",
    response_model=LeaveRequestResponse
)
def cancel_leave_request(
    leave_request_id: int,
    current_user: Employee = Depends(
        require_roles("employee")
    ),
    db: Session = Depends(get_db)
):

    try:
        return service.cancel_leave_request(
            db=db,
            leave_request_id=leave_request_id,
            employee_id=current_user.employee_id
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )