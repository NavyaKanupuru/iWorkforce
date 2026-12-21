
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from auth import service
from auth.schemas import LoginRequest, TokenResponse

from auth.dependencies import get_current_user
from auth.schemas import CurrentUserResponse
from employees.employees import Employee


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# Employee login
@router.post("/login", response_model=TokenResponse)
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    employee = service.authenticate_employee(
        db=db,
        email=login_data.email,
        password=login_data.password
    )

    if employee is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    access_token = service.create_access_token(employee)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# Get currently logged-in employee
@router.get("/me", response_model=CurrentUserResponse)
def get_my_profile(
    current_user: Employee = Depends(get_current_user)
):
    return current_user
