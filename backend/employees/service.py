
import secrets
import hashlib
import hmac

from auth.service import hash_password
from employees.schemas import EmployeeInvitationAccept

from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from employees.employees import Employee
from employees.schemas import EmployeeCreate, EmployeeUpdate
from auth.service import hash_password

# 1. Get employees based on logged-in user's role
def get_all_employees(db: Session, current_user):

    query = db.query(Employee)

    if current_user.role == "manager":
        query = query.filter(
            Employee.reporting_manager_id == current_user.employee_id
        )

    elif current_user.role == "employee":
        query = query.filter(
            Employee.employee_id == current_user.employee_id
        )

    return query.all()


# 2. Get employee by ID
def get_employee_by_id(db: Session, employee_id: int):
    return db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()


#3. Create a new employee
def create_employee(db: Session, employee_data: EmployeeCreate):
    invitation_token = secrets.token_urlsafe(32)

    token_hash = hashlib.sha256(
        invitation_token.encode()
    ).hexdigest()

    temporary_password = secrets.token_urlsafe(32)

    new_employee = Employee(
        employee_code=employee_data.employee_code,
        full_name=employee_data.full_name,
        email=employee_data.email,
        password_hash=hash_password(temporary_password),
        team_id=employee_data.team_id,
        reporting_manager_id=employee_data.reporting_manager_id,
        designation=employee_data.designation,
        joining_date=employee_data.joining_date,
        role=employee_data.role,
        is_active=False,
        invitation_token_hash=token_hash,
        invitation_expires_at=datetime.now() + timedelta(hours=48)
    )

    try:
        db.add(new_employee)
        db.commit()
        db.refresh(new_employee)

        return new_employee, invitation_token

    except Exception:
        db.rollback()
        raise



# 4. Update employee details
def update_employee(
    db: Session,
    employee_id: int,
    employee_data: EmployeeUpdate
):
    employee = get_employee_by_id(db, employee_id)

    if employee is None:
        return None

    update_data = employee_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(employee, field, value)

    try:
        db.commit()
        db.refresh(employee)
        return employee

    except Exception:
        db.rollback()
        raise


# 5. Deactivate employee
def deactivate_employee(db: Session, employee_id: int):

    employee = get_employee_by_id(db, employee_id)

    if employee is None:
        return None

    employee.is_active = False

    try:
        db.commit()
        db.refresh(employee)
        return employee

    except Exception:
        db.rollback()
        raise


# 6. Accept employee invitation
def accept_employee_invitation(
    db: Session,
    invitation_data: EmployeeInvitationAccept
):

    # Check password confirmation
    if invitation_data.password != invitation_data.confirm_password:
        raise ValueError("Passwords do not match")

    # Basic password length validation
    if len(invitation_data.password) < 8:
        raise ValueError("Password must contain at least 8 characters")

    # Hash the received invitation token
    token_hash = hashlib.sha256(
        invitation_data.token.encode()
    ).hexdigest()

    # Find employee using the invitation token hash
    employee = db.query(Employee).filter(
        Employee.invitation_token_hash == token_hash
    ).first()

    if employee is None:
        raise ValueError("Invalid invitation token")

    # Check whether invitation was already accepted
    if employee.invitation_accepted_at is not None:
        raise ValueError("This invitation has already been accepted")

    # Check invitation expiry
    if (
        employee.invitation_expires_at is None
        or employee.invitation_expires_at < datetime.now()
    ):
        raise ValueError("Invitation has expired")

    try:
        # Set the employee's new password
        employee.password_hash = hash_password(
            invitation_data.password
        )

        # Activate employee account
        employee.is_active = True

        # Record invitation acceptance
        employee.invitation_accepted_at = datetime.now()

        # Invalidate the invitation token
        employee.invitation_token_hash = None
        employee.invitation_expires_at = None

        db.commit()
        db.refresh(employee)

        return employee

    except Exception:
        db.rollback()
        raise


def regenerate_invitation_token(db: Session, employee_id: int):
    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if employee is None:
        raise ValueError("Employee not found")

    if employee.is_active:
        raise ValueError("Employee account is already active")

    token = secrets.token_urlsafe(32)

    employee.invitation_token_hash = hashlib.sha256(
        token.encode()
    ).hexdigest()

    employee.invitation_expires_at = datetime.now() + timedelta(hours=48)
    employee.invitation_accepted_at = None

    db.commit()
    db.refresh(employee)

    return token

# 7. Activate employee
def activate_employee(db: Session, employee_id: int):

    employee = get_employee_by_id(db, employee_id)

    if employee is None:
        return None

    employee.is_active = True

    try:
        db.commit()
        db.refresh(employee)
        return employee

    except Exception:
        db.rollback()
        raise