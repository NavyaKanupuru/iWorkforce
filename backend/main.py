from fastapi import FastAPI
from sqlalchemy import text
from database import engine
from sqlalchemy import inspect
from employees.routes import router as employee_router
from teams.routes import router as team_router
from attendance.routes import router as attendance_router
from leaves.routes import router as leave_router
from wfh.routes import router as wfh_router
from comp_off.routes import router as comp_off_router
from auth.routes import router as auth_router
from calendar_module.routes import router as calendar_router
from contextlib import asynccontextmanager
from attendance.scheduler import start_scheduler, stop_scheduler
from fastapi.middleware.cors import CORSMiddleware
from company_settings.routes import router as company_settings_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Start automatic attendance scheduler
    start_scheduler()

    yield

    # Stop scheduler when backend shuts down
    stop_scheduler()


app = FastAPI(
    title="iWorkforce API",
    description="Employee attendance and Leave Management System",
    version="1.0.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173",
    "http://127.0.0.1:5173",],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "Welcome to iWorkforce API"}


@app.get("/test-db")
def test_database():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT DATABASE()"))
        database_name = result.scalar()

    return {
        "message": "Database connected successfully",
        "database": database_name
    }

@app.get("/check-tables")
def check_tables():
    inspector = inspect(engine)

    tables = inspector.get_table_names()

    return {
        "message": "Database tables retrieved successfully",
        "tables": tables
    }

app.include_router(employee_router)

app.include_router(team_router)

app.include_router(attendance_router)

app.include_router(leave_router)

app.include_router(wfh_router)

app.include_router(comp_off_router)

app.include_router(auth_router)

app.include_router(calendar_router)

app.include_router(company_settings_router)