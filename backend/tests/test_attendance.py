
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


# 1. Test manager can view all attendance records
def test_manager_can_view_all_attendance(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/attendance/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


# 2. Test manager can view their own attendance history
def test_manager_can_view_my_attendance(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/attendance/my-attendance",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


# 3. Test unauthenticated user cannot view attendance
def test_unauthenticated_user_cannot_view_attendance(client):
    response = client.get("/attendance/")

    assert response.status_code == 401


# 4. Test manager receives 404 when attendance settings do not exist
def test_attendance_settings_not_found(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/attendance/settings/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 404
