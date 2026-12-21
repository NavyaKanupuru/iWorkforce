import os
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from employees.email_service import send_invitation_email

from database import get_db

from employees import service
from employees.schemas import (
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeResponse,
    EmployeeInvitationAccept
)

from auth.dependencies import require_roles


router = APIRouter(
    prefix="/employees",
    tags=["Employees"]
)


# 1. Get employees based on logged-in user's role
@router.get(
    "/",
    response_model=list[EmployeeResponse]
)
def get_all_employees(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("manager", "hr", "employee"))
):
    return service.get_all_employees(db, current_user)


@router.get(
    "/{employee_id}",
    response_model=EmployeeResponse
)
def get_employee_by_id(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("manager", "hr", "employee"))
):
    if current_user.role == "employee" and current_user.employee_id != employee_id:
        raise HTTPException(
            status_code=403,
            detail="You can only view your own profile."
        )

    employee = service.get_employee_by_id(db, employee_id)

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee




@router.post("/", response_model=EmployeeResponse, status_code=201)
def create_employee(
    employee_data: EmployeeCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("manager", "hr"))
):
    try:
        if current_user.role == "manager":
            if current_user.team_id is None:
                raise HTTPException(
                    status_code=400,
                    detail="Manager is not assigned to a team."
                )

            if employee_data.role != "employee":
                raise HTTPException(
                    status_code=403,
                    detail="Managers can only add employees."
                )

            if employee_data.team_id is not None and employee_data.team_id != current_user.team_id:
                raise HTTPException(
                    status_code=403,
                    detail="Managers can only add employees to their own team."
                )

            if employee_data.reporting_manager_id is not None and employee_data.reporting_manager_id != current_user.employee_id:
                raise HTTPException(
                    status_code=403,
                    detail="Invalid reporting manager."
                )

            employee_data.team_id = current_user.team_id
            employee_data.reporting_manager_id = current_user.employee_id

        employee, invitation_token = service.create_employee(db, employee_data)

        email_enabled = os.getenv("EMAIL_ENABLED", "false").lower() == "true"

        if email_enabled:
            background_tasks.add_task(
                send_invitation_email,
                employee.full_name,
                employee.email,
                invitation_token
            )

        return employee

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to create employee. Please check the submitted details."
        )



# 4. Update employee
@router.put(
    "/{employee_id}",
    response_model=EmployeeResponse
)
def update_employee(
    employee_id: int,
    employee_data: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("manager", "hr", "employee"))
):
    # Employees can update only their own profile.
    if current_user.role == "employee":
        if current_user.employee_id != employee_id:
            raise HTTPException(
                status_code=403,
                detail="You can only update your own profile."
            )

        # Employees can edit only these fields.
        allowed_fields = {
            "full_name",
            "email",
            "designation"
        }

        submitted_fields = set(
            employee_data.model_dump(exclude_unset=True).keys()
        )

        if not submitted_fields.issubset(allowed_fields):
            raise HTTPException(
                status_code=403,
                detail="You are not allowed to update these employee details."
            )

    employee = service.update_employee(
        db,
        employee_id,
        employee_data
    )

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee


# 5. Deactivate employee
@router.delete(
    "/{employee_id}",
    response_model=EmployeeResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def deactivate_employee(
    employee_id: int,
    db: Session = Depends(get_db)
):

    employee = service.deactivate_employee(
        db,
        employee_id
    )

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee

# 6. Activate employee
@router.patch(
    "/{employee_id}/activate",
    response_model=EmployeeResponse,
    dependencies=[Depends(require_roles("manager", "hr"))]
)
def activate_employee(
    employee_id: int,
    db: Session = Depends(get_db)
):

    employee = service.activate_employee(
        db,
        employee_id
    )

    if employee is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee

# 6. Accept employee invitation
@router.post("/invitation/accept")
def accept_employee_invitation(
    invitation_data: EmployeeInvitationAccept,
    db: Session = Depends(get_db)
):

    try:
        employee = service.accept_employee_invitation(
            db,
            invitation_data
        )

        return {
            "message": "Invitation accepted successfully. You can now log in.",
            "employee_id": employee.employee_id,
            "email": employee.email,
            "is_active": employee.is_active
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.post("/dev/regenerate-invitation/{employee_id}")
def regenerate_invitation(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    if os.getenv("ENVIRONMENT", "development").lower() != "development":
        raise HTTPException(
            status_code=403,
            detail="This endpoint is only available in development."
        )

    try:
        token = service.regenerate_invitation_token(db, employee_id)

        return {
            "message": "Invitation token generated successfully",
            "employee_id": employee_id,
            "invitation_token": token
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
