
from pydantic import BaseModel, EmailStr


# Data received during login
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Data returned after successful login
class TokenResponse(BaseModel):
    access_token: str
    token_type: str


# Information about the logged-in employee
class CurrentUserResponse(BaseModel):
    employee_id: int
    employee_code: str
    full_name: str
    email: EmailStr
    role: str
