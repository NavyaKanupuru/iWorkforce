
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


# 1. Test manager can view their personal calendar
def test_manager_can_view_my_calendar(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/calendar/my-calendar",
        params={
            "start_date": "2026-12-01",
            "end_date": "2026-12-10"
        },
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert "events" in response.json()
    assert isinstance(response.json()["events"], list)


# 2. Test unauthenticated user cannot view personal calendar
def test_unauthenticated_user_cannot_view_my_calendar(client):
    response = client.get(
        "/calendar/my-calendar",
        params={
            "start_date": "2026-12-01",
            "end_date": "2026-12-10"
        }
    )

    assert response.status_code == 401


# 3. Test invalid date range
def test_calendar_rejects_invalid_date_range(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/calendar/my-calendar",
        params={
            "start_date": "2026-12-10",
            "end_date": "2026-12-01"
        },
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 400


# 4. Test manager gets 404 for an employee who does not exist
def test_manager_gets_404_for_nonexistent_employee_calendar(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/calendar/employee/999999",
        params={
            "start_date": "2026-12-01",
            "end_date": "2026-12-10"
        },
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 404


# 5. Test manager can view team calendar
def test_manager_can_view_team_calendar(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/calendar/team-calendar",
        params={
            "start_date": "2026-12-01",
            "end_date": "2026-12-10"
        },
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert "events" in response.json()
    assert isinstance(response.json()["events"], list)


# 6. Test unauthenticated user cannot view team calendar
def test_unauthenticated_user_cannot_view_team_calendar(client):
    response = client.get(
        "/calendar/team-calendar",
        params={
            "start_date": "2026-12-01",
            "end_date": "2026-12-10"
        }
    )

    assert response.status_code == 401
