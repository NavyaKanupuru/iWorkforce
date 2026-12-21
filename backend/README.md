# iWorkforce – Employee attendance and Leave Management System

## Project Overview

iWorkforce is an employee management application designed to manage employee attendance, leave requests, work-from-home requests, and compensatory off (Comp Off).

The application supports three user roles:
- Employee
- Manager
- HR

## Technologies Used

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- MySQL
- PyJWT
- Argon2 password hashing

### Testing
- Pytest
- FastAPI TestClient
- HTTPX

## Backend Features

### Authentication
- User login
- JWT-based authentication
- Password hashing
- Role-based access control

### Employee Management
- Employee creation and invitation
- Employee account activation
- Employee listing and management

### Team Management
- Team creation
- Team listing and management

### attendance Management
- Employee check-in and check-out
- attendance history
- Manual attendance marking
- attendance settings
- Automatic absence processing

### Leave Management
- Leave types and balances
- Leave requests
- Manager and HR approval
- Medical certificate uploads

### Work From Home
- WFH requests
- Manager and HR approval
- Apply on behalf of employees

### Comp Off
- Comp Off requests
- Approval and direct granting
- Comp Off balance and transaction history

### Calendar
- Personal calendar
- Employee calendar
- Team calendar

## Project Structure

```text
backend/
├── auth/
├── employees/
├── teams/
├── attendance/
├── leaves/
├── wfh/
├── comp_off/
├── calendar_module/
├── tests/
├── main.py
├── database.py
├── .env
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Setup Instructions

### 1. Create and activate virtual environment

```bash
python -m venv venv
```

Windows Command Prompt:

```cmd
venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment variables

Create a `.env` file using `.env.example` as a reference.

Enter your own MySQL database credentials and a secure JWT secret.

### 4. Run the application

```bash
uvicorn main:app --reload
```

### 5. Open API documentation

Visit:

```text
http://127.0.0.1:8000/docs
```

## Running Automated Tests

The project uses a separate test database.

Run:

```bash
pytest -v
```

**Important:** Configure the dedicated test database before running tests. The test setup recreates its tables.

## Database

Database: `iworkforce_db`

The application uses MySQL with SQLAlchemy ORM.

## Email Configuration

Employee invitation emails are currently disabled.

Email sending can be enabled after configuring valid SMTP credentials.

## Security Notes

- Keep `.env` private.
- Never commit database passwords or JWT secrets.
- Use a strong JWT secret.
- Use role-based authorization for protected endpoints.
