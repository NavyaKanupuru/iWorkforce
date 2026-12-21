
import os
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from employees.employees import Employee


# Password hashing configuration
password_hash = PasswordHash.recommended()


# JWT configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60


# 1. Hash a password
def hash_password(password: str):
    return password_hash.hash(password)


# 2. Verify a password
def verify_password(plain_password: str, hashed_password: str):
    return password_hash.verify(plain_password, hashed_password)


# 3. Get employee using email
def get_employee_by_email(db: Session, email: str):
    return db.query(Employee).filter(
        Employee.email == email
    ).first()


# 4. Authenticate employee
def authenticate_employee(db: Session, email: str, password: str):
    employee = get_employee_by_email(db, email)

    if employee is None:
        return None

    if not employee.is_active:
        return None

    if not employee.password_hash:
        return None

    if not verify_password(password, employee.password_hash):
        return None

    return employee


# 5. Generate JWT access token
def create_access_token(employee: Employee):
    if not SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY is not configured")

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(employee.employee_id),
        "role": employee.role,
        "exp": expire
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token
