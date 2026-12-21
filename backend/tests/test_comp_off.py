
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


# 1. Test manager cannot view all Comp Off requests (HR only)
def test_manager_cannot_view_all_comp_off_requests(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        "/comp-off/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403


# 2. Test unauthenticated user cannot view Comp Off requests
def test_unauthenticated_user_cannot_view_comp_off_requests(client):
    response = client.get("/comp-off/")

    assert response.status_code == 401


# 3. Test manager can view their own Comp Off transaction history
def test_manager_can_view_own_comp_off_transactions(client, manager):
    token = get_manager_token(client, manager)

    response = client.get(
        f"/comp-off/employee/{manager.employee_id}/transactions",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


# 4. Test unauthenticated user cannot create a Comp Off request
def test_unauthenticated_user_cannot_create_comp_off_request(client):
    response = client.post(
        "/comp-off/",
        json={}
    )

    assert response.status_code == 401
