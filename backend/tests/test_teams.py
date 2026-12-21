
# 1. Test manager can view their assigned team
def test_manager_can_view_own_team(client, manager):
    response = client.post(
        "/auth/login",
        json={
            "email": manager.email,
            "password": "Manager@123"
        }
    )

    token = response.json()["access_token"]

    teams_response = client.get(
        "/teams/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert teams_response.status_code == 200
    assert isinstance(teams_response.json(), list)
    assert len(teams_response.json()) == 1


# 2. Test manager can view their team details
def test_manager_can_view_own_team_details(client, manager):
    response = client.post(
        "/auth/login",
        json={
            "email": manager.email,
            "password": "Manager@123"
        }
    )

    token = response.json()["access_token"]

    team_id = manager.team_id

    team_response = client.get(
        f"/teams/{team_id}",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert team_response.status_code == 200
    assert team_response.json()["team_id"] == team_id


# 3. Test employee cannot access the team list
def test_employee_cannot_view_teams_without_permission(client):
    response = client.get("/teams/")

    assert response.status_code == 401
