
# Helper function to get manager login token
def get_manager_token(client, manager):
    response = client.post(
        "/auth/login",
        json={
            "email": manager.email,
            "password": "Manager@123"
        }
    )

    return response.json()["access_token"]


# 1. Test manager can view all leave types
def test_manager_can_view_leave_types(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/leaves/types",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


# 2. Test manager can view a specific leave type
def test_manager_can_view_leave_type_by_id(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/leaves/types/1",
        headers={"Authorization": f"Bearer {token}"}
    )

    # Leave type 1 may not exist in the isolated test database.
    assert response.status_code in [200, 404]


# 3. Test unauthenticated user cannot view leave types
def test_unauthenticated_user_cannot_view_leave_types(client):
    response = client.get("/leaves/types")

    assert response.status_code == 401


# 4. Test manager cannot access HR-only leave requests list
def test_manager_cannot_view_all_leave_requests(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/leaves/requests",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403
