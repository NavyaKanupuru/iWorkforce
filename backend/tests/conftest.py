
import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

from database import Base, DATABASE_URL, get_db
from main import app

from employees.employees import Employee
from teams.teams import Team
from auth.service import hash_password


# 1. Connect to the separate test database
TEST_DATABASE_URL = DATABASE_URL.set(
    database="iworkforce_test_db"
)

test_engine = create_engine(
    TEST_DATABASE_URL,
    echo=False,
    pool_pre_ping=True
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False
)


# 2. Create tables in the test database
@pytest.fixture(scope="session", autouse=True)
def setup_test_database():

    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    yield

    test_engine.dispose()


# 3. Provide an isolated database session for each test
@pytest.fixture()
def db():

    connection = test_engine.connect()
    transaction = connection.begin()

    database = TestingSessionLocal(
        bind=connection,
        join_transaction_mode="create_savepoint"
    )

    try:
        yield database
    finally:
        database.close()
        transaction.rollback()
        connection.close()


# 4. Provide a FastAPI test client
@pytest.fixture()
def client(db):

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    test_client = TestClient(app)

    yield test_client

    app.dependency_overrides.pop(get_db, None)


# 5. Create a sample manager account for authentication tests
@pytest.fixture()
def manager(db):

    team = Team(
        team_name="Development",
        description="Development Team"
    )

    db.add(team)
    db.flush()

    employee = Employee(
        employee_code="EMP001",
        full_name="Rahul Kumar",
        email="rahul@example.com",
        password_hash=hash_password("Manager@123"),
        team_id=team.team_id,
        designation="Development Manager",
        role="manager",
        is_active=True
    )

    db.add(employee)
    db.flush()

    return employee
