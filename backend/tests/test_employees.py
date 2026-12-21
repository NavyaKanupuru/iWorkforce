
# 1. Test manager can view all employees
def test_manager_can_view_all_employees(client, manager):
    response = client.post(
        "/auth/login",
        json={
            "email": manager.email,
            "password": "Manager@123"
        }
    )

    token = response.json()["access_token"]

    employees_response = client.get(
        "/employees/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert employees_response.status_code == 200
    assert isinstance(employees_response.json(), list)


# 2. Test manager can view employee details
def test_manager_can_view_employee_by_id(client, manager):
    response = client.post(
        "/auth/login",
        json={
            "email": manager.email,
            "password": "Manager@123"
        }
    )

    token = response.json()["access_token"]

    employee_response = client.get(
        f"/employees/{manager.employee_id}",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert employee_response.status_code == 200
    assert employee_response.json()["email"] == manager.email


# 3. Test employee creation is not allowed without authentication
def test_create_employee_without_token(client):
    response = client.post(
        "/employees/",
        json={}
    )

    assert response.status_code == 401
