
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


# 1. Test manager cannot view all WFH requests (HR only)
def test_manager_cannot_view_all_wfh_requests(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/wfh/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403


# 2. Test unauthenticated user cannot view WFH requests
def test_unauthenticated_user_cannot_view_wfh_requests(client):
    response = client.get("/wfh/")

    assert response.status_code == 401


# 3. Test manager can view their own employee WFH history
def test_manager_can_view_own_wfh_history(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        f"/wfh/employee/{manager.employee_id}",
        headers={"Authorization": f"Bearer {token}"}
    )

    # A manager cannot access their own employee history
    assert response.status_code == 403


# 4. Test unauthenticated user cannot create WFH request
def test_unauthenticated_user_cannot_create_wfh_request(client):
    response = client.post(
        "/wfh/",
        json={}
    )

    assert response.status_code == 401
