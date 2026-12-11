from sqlalchemy.ext.asyncio import AsyncSession
from app.db.seed import seed_all
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_user_success(client: AsyncClient):
    payload = {
        "first_name": "Ion",
        "last_name": "Popescu",
        "email": "ion.popescu@student.usv.ro",
        "password": "Password123!",
        "rol": "STUDENT",
        "numar_matricol": "CS123456",
    }
    response = await client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == payload["email"]
    assert data["nume"] == "Ion Popescu"
    assert data["rol"] == "STUDENT"
    assert data["numar_matricol"] == "CS123456"
    assert "bookings:create" in data["permissions"]
    assert "id_utilizator" in data


@pytest.mark.asyncio
async def test_register_weak_password(client: AsyncClient):
    payload = {
        "first_name": "Ion",
        "last_name": "Popescu",
        "email": "ion.weak@student.usv.ro",
        "password": "simple",
        "rol": "STUDENT",
    }
    response = await client.post("/api/auth/register", json=payload)
    assert response.status_code in (400, 422)


@pytest.mark.asyncio
async def test_register_duplicate_email(client: AsyncClient):
    payload = {
        "first_name": "Ion",
        "last_name": "Popescu",
        "email": "ion.duplicate@student.usv.ro",
        "password": "Password123!",
        "rol": "STUDENT",
    }
    first_response = await client.post("/api/auth/register", json=payload)
    assert first_response.status_code == 201

    second_response = await client.post("/api/auth/register", json=payload)
    assert second_response.status_code == 409
    data = second_response.json()
    assert data["code"] == "user_email_already_exists"
    assert "Autentifică-te" in data["detail"]


@pytest.mark.asyncio
async def test_login_success(client: AsyncClient):
    register_payload = {
        "first_name": "Maria",
        "last_name": "Ionescu",
        "email": "maria.ionescu@student.usv.ro",
        "password": "SecurePassword123!",
        "rol": "STUDENT",
    }
    await client.post("/api/auth/register", json=register_payload)

    login_payload = {
        "email": "maria.ionescu@student.usv.ro",
        "password": "SecurePassword123!",
    }
    response = await client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_login_invalid_password(client: AsyncClient):
    register_payload = {
        "first_name": "George",
        "last_name": "Dan",
        "email": "george.dan@student.usv.ro",
        "password": "CorrectPassword123!",
        "rol": "STUDENT",
    }
    await client.post("/api/auth/register", json=register_payload)

    login_payload = {
        "email": "george.dan@student.usv.ro",
        "password": "WrongPassword123!",
    }
    response = await client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401
    assert response.json()["code"] == "invalid_credentials"


@pytest.mark.asyncio
async def test_get_me_authenticated(client: AsyncClient, db_session: AsyncSession):
    await seed_all(db_session)

    login_response = await client.post(
        "/api/auth/login",
        json={"email": "admin1@univ.ro", "password": "Password123!"},
    )
    token = login_response.json()["access_token"]

    me_response = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["email"] == "admin1@univ.ro"
    assert me_data["rol"] == "ADMINISTRATOR"
    assert "users:manage" in me_data["permissions"]


@pytest.mark.asyncio
async def test_get_me_unauthorized(client: AsyncClient):
    response = await client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.json()["code"] == "invalid_token"


@pytest.mark.asyncio
async def test_security_headers_present(client: AsyncClient):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.headers.get("X-Frame-Options") == "DENY"
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("Referrer-Policy") == "no-referrer"


def _payload(email: str) -> dict:
    return {
        "first_name": "Victor",
        "last_name": "Pamparau",
        "email": email,
        "password": "Password123!",
        "rol": "STUDENT",
    }


@pytest.mark.asyncio
async def test_register_rejects_non_institutional_email(client: AsyncClient):
    response = await client.post("/api/auth/register", json=_payload("victor@yahoo.com"))
    assert response.status_code == 422
    assert response.json()["code"] == "invalid_institutional_email"


@pytest.mark.asyncio
async def test_register_rejects_lookalike_domain(client: AsyncClient):
    response = await client.post("/api/auth/register", json=_payload("victor@student.usv.ro.evil.com"))
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_register_accepts_institutional_email_any_case(client: AsyncClient):
    response = await client.post("/api/auth/register", json=_payload("Victor.Pamparau@Student.USV.ro"))
    assert response.status_code == 201
    assert response.json()["email"] == "victor.pamparau@student.usv.ro"
