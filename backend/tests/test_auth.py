
def test_login_with_invalid_credentials(client):
    response = client.post(
        "/auth/login",
        json={
            "email": "wrong@example.com",
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401


def test_login_with_valid_credentials(client, manager):
    response = client.post(
        "/auth/login",
        json={
            "email": manager.email,
            "password": "Manager@123"
        }
    )

    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"