
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from comp_off import service

from comp_off.schemas import (
    CompOffRequestCreate,
    CompOffRequestReview,
    CompOffRequestResponse,
    CompOffBalanceResponse,
    CompOffGrant,
    CompOffTransactionResponse
)

from auth.dependencies import get_current_user, require_roles
from employees.employees import Employee


router = APIRouter(
    prefix="/comp-off",
    tags=["Comp Off"]
)


# Helper: Check whether a user can access another employee's records
def check_employee_access(
    db: Session,
    current_user: Employee,
    employee_id: int
):
    # Users can always access their own records
    if current_user.employee_id == employee_id:
        return

    # HR can access all employee records
    if current_user.role == "hr":
        return

    # Managers can access their directly assigned employees
    if current_user.role == "manager":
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
            detail="You can only access your own records and your assigned employees"
        )

    raise HTTPException(
        status_code=403,
        detail="You can only access your own records"
    )


# 1. Get all Comp Off requests
@router.get(
    "/",
    response_model=list[CompOffRequestResponse]
)
def get_all_comp_off_requests(
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):
    requests = service.get_all_comp_off_requests(db)

    # HR can see all requests
    if current_user.role == "hr":
        return requests

    # Get only employees assigned to this manager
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


# 2. Get Comp Off request by ID
@router.get(
    "/{comp_off_request_id}",
    response_model=CompOffRequestResponse
)
def get_comp_off_request_by_id(
    comp_off_request_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    request = service.get_comp_off_request_by_id(
        db,
        comp_off_request_id
    )

    if request is None:
        raise HTTPException(
            status_code=404,
            detail="Comp Off request not found"
        )

    check_employee_access(
        db,
        current_user,
        request.employee_id
    )

    return request


# 3. Get employee Comp Off requests
@router.get(
    "/employee/{employee_id}/requests",
    response_model=list[CompOffRequestResponse]
)
def get_employee_comp_off_requests(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    check_employee_access(
        db,
        current_user,
        employee_id
    )

    return service.get_employee_comp_off_requests(
        db,
        employee_id
    )


# 4. Get employee Comp Off balance
@router.get(
    "/employee/{employee_id}/balance",
    response_model=CompOffBalanceResponse
)
def get_employee_comp_off_balance(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    check_employee_access(
        db,
        current_user,
        employee_id
    )

    balance = service.get_employee_comp_off_balance(
        db,
        employee_id
    )

    # Return zero balance if no Comp-Off record exists
    if balance is None:
        return {
            "comp_off_balance_id": 0,
            "employee_id": employee_id,
            "granted_days": Decimal("0.00"),
            "used_days": Decimal("0.00")
        }

    return balance


# 5. Create multiple Comp Off requests in one submission
@router.post(
    "/",
    response_model=list[CompOffRequestResponse],
    status_code=201
)
def create_comp_off_request(
    request_data: CompOffRequestCreate,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        return service.create_comp_off_request(
            db=db,
            employee_id=current_user.employee_id,
            applied_by=current_user.employee_id,
            request_data=request_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 6. Approve or reject an individual worked date
@router.put(
    "/{comp_off_request_id}/review",
    response_model=CompOffRequestResponse
)
def review_comp_off_request(
    comp_off_request_id: int,
    review_data: CompOffRequestReview,
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):
    try:
        request = service.get_comp_off_request_by_id(
            db,
            comp_off_request_id
        )

        if request is None:
            raise HTTPException(
                status_code=404,
                detail="Comp Off request not found"
            )

        check_employee_access(
            db,
            current_user,
            request.employee_id
        )

        return service.review_comp_off_request(
            db=db,
            comp_off_request_id=comp_off_request_id,
            reviewer_id=current_user.employee_id,
            review_data=review_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 7. Directly grant Comp Off
@router.post(
    "/grant",
    response_model=CompOffBalanceResponse,
    status_code=201
)
def grant_comp_off(
    grant_data: CompOffGrant,
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):
    try:
        check_employee_access(
            db,
            current_user,
            grant_data.employee_id
        )

        return service.grant_comp_off(
            db=db,
            created_by=current_user.employee_id,
            grant_data=grant_data
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 8. Use Comp Off days
@router.post(
    "/employee/{employee_id}/use",
    response_model=CompOffBalanceResponse
)
def use_comp_off(
    employee_id: int,
    days: Decimal,
    reason: str = None,
    current_user: Employee = Depends(
        require_roles("manager", "hr")
    ),
    db: Session = Depends(get_db)
):
    try:
        check_employee_access(
            db,
            current_user,
            employee_id
        )

        return service.use_comp_off(
            db=db,
            employee_id=employee_id,
            days=days,
            created_by=current_user.employee_id,
            reason=reason
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# 9. Get Comp Off transaction history
@router.get(
    "/employee/{employee_id}/transactions",
    response_model=list[CompOffTransactionResponse]
)
def get_comp_off_transactions(
    employee_id: int,
    current_user: Employee = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    check_employee_access(
        db,
        current_user,
        employee_id
    )

    return service.get_comp_off_transactions(
        db,
        employee_id
    )