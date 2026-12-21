
import os

import jwt
from jwt.exceptions import InvalidTokenError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from database import get_db
from employees.employees import Employee
from auth.service import ALGORITHM


SECRET_KEY = os.getenv("JWT_SECRET_KEY")

security = HTTPBearer()


# 1. Get the currently logged-in employee
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"}
    )

    if not SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY is not configured")

    try:
        token = credentials.credentials

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        employee_id = payload.get("sub")

        if employee_id is None:
            raise credentials_exception

        employee_id = int(employee_id)

    except (InvalidTokenError, TypeError, ValueError):
        raise credentials_exception

    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if employee is None or not employee.is_active:
        raise credentials_exception

    return employee


# 2. Check employee role
def require_roles(*allowed_roles):
    def role_checker(
        current_user: Employee = Depends(get_current_user)
    ):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action"
            )

        return current_user

    return role_checker
