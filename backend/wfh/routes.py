
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from wfh import service

from wfh.schemas import (
    WFHRequestCreate,
    WFHRequestReview,
    WFHRequestResponse,
    WFHRequestOnBehalfCreate
)

from auth.dependencies import get_current_user, require_roles
from employees.employees import Employee


router = APIRouter(
    prefix="/wfh",
    tags=["Work From Home"]
)


# --------------------------------------------------
# Helper: Employee access control
# --------------------------------------------------

def check_employee_access(
    db: Session,
    current_user: Employee,
    employee_id: int
):

    # HR can access everyone
    if current_user.role == "hr":
        return

    # Employees can access their own records
    if current_user.role == "employee":

        if current_user.employee_id == employee_id:
            return

        raise HTTPException(
            status_code=403,
            detail="You can only access your own WFH requests"
        )

    # Managers can access their own records
    # and records of assigned employees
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
            detail="You can only access your assigned employees"
        )

    raise HTTPException(
        status_code=403,
        detail="You do not have permission"
    )


# --------------------------------------------------
# 1. Get all WFH requests - Manager and HR
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[WFHRequestResponse]
)
def get_all_wfh_requests(
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):

    requests = service.get_all_wfh_requests(db)

    # HR sees all WFH requests
    if current_user.role == "hr":
        return requests

    # Manager sees only assigned employees
    assigned_employee_ids = {
        employee_id
        for (employee_id,) in db.query(
            Employee.employee_id
        ).filter(
            Employee.reporting_manager_id == current_user.employee_id
        ).all()
    }

    return [
        request
        for request in requests
        if request.employee_id in assigned_employee_ids
    ]


# --------------------------------------------------
# 2. Get WFH request by ID
# --------------------------------------------------

@router.get(
    "/{wfh_request_id}",
    response_model=WFHRequestResponse
)
def get_wfh_request_by_id(
    wfh_request_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    wfh_request = service.get_wfh_request_by_id(
        db,
        wfh_request_id
    )

    if wfh_request is None:

        raise HTTPException(
            status_code=404,
            detail="WFH request not found"
        )

    check_employee_access(
        db,
        current_user,
        wfh_request.employee_id
    )

    return wfh_request


# --------------------------------------------------
# 3. Get employee WFH history
# --------------------------------------------------

@router.get(
    "/employee/{employee_id}",
    response_model=list[WFHRequestResponse]
)
def get_employee_wfh_requests(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    check_employee_access(
        db,
        current_user,
        employee_id
    )

    return service.get_employee_wfh_requests(
        db,
        employee_id
    )


# --------------------------------------------------
# 4. Employee applies for WFH
# --------------------------------------------------

@router.post(
    "/",
    response_model=WFHRequestResponse,
    status_code=201
)
def create_wfh_request(
    wfh_data: WFHRequestCreate,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:

        return service.create_wfh_request(
            db=db,
            employee_id=current_user.employee_id,
            applied_by=current_user.employee_id,
            wfh_data=wfh_data
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# --------------------------------------------------
# 5. Manager / HR review WFH request
# --------------------------------------------------

@router.put(
    "/{wfh_request_id}/review",
    response_model=WFHRequestResponse
)
def review_wfh_request(
    wfh_request_id: int,
    review_data: WFHRequestReview,
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):

    try:

        wfh_request = service.get_wfh_request_by_id(
            db,
            wfh_request_id
        )

        if wfh_request is None:

            raise HTTPException(
                status_code=404,
                detail="WFH request not found"
            )

        check_employee_access(
            db,
            current_user,
            wfh_request.employee_id
        )

        return service.review_wfh_request(
            db=db,
            wfh_request_id=wfh_request_id,
            reviewer_id=current_user.employee_id,
            reviewer_role=current_user.role,
            review_data=review_data
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# --------------------------------------------------
# 6. Apply WFH on behalf of an employee
# --------------------------------------------------

@router.post(
    "/apply-on-behalf",
    response_model=WFHRequestResponse,
    status_code=201
)
def create_wfh_on_behalf(
    wfh_data: WFHRequestOnBehalfCreate,
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):

    try:

        check_employee_access(
            db,
            current_user,
            wfh_data.employee_id
        )

        return service.create_wfh_request(
            db=db,
            employee_id=wfh_data.employee_id,
            applied_by=current_user.employee_id,
            wfh_data=wfh_data,
            allow_today=True
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )