from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models import (
    Category,
    Department,
    Faculty,
    Institution,
    Permission,
    Reservation,
    Resource,
    Role,
    Room,
    StareRezervare,
    User,
    UserRole,
)
from app.db.seed import purge_demo_data, seed_all, seed_production
from app.services.report_services import sanitize_csv_cell


async def _login_headers(client: AsyncClient, email: str, password: str = "Password123!") -> dict[str, str]:
    resp = await client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


@pytest.mark.asyncio
async def test_production_seed_and_purge_demo_removes_all_test_data(db_session: AsyncSession) -> None:
    await seed_all(db_session)
    assert len((await db_session.execute(select(User))).scalars().all()) > 5
    assert len((await db_session.execute(select(Institution))).scalars().all()) >= 3
    assert len((await db_session.execute(select(Reservation))).scalars().all()) > 0

    deleted = await purge_demo_data(db_session)
    assert deleted["users"] > 0
    assert deleted["institutions"] >= 3
    assert deleted["reservations"] > 0

    created = await seed_production(
        db_session,
        admin_email="admin.prod@institutie.ro",
        admin_password="ProdAdmin2026!",
        admin_name="Administrator Producție",
    )
    assert created is True

    # Verifică absența datelor demo și păstrarea RBAC + admin unic
    roles = (await db_session.execute(select(Role))).scalars().all()
    perms = (await db_session.execute(select(Permission))).scalars().all()
    users = (await db_session.execute(select(User))).scalars().all()
    assert len(roles) == len(UserRole)
    assert len(perms) > 0
    assert len(users) == 1
    assert users[0].email == "admin.prod@institutie.ro"
    assert len((await db_session.execute(select(Institution))).scalars().all()) == 0
    assert len((await db_session.execute(select(Faculty))).scalars().all()) == 0
    assert len((await db_session.execute(select(Department))).scalars().all()) == 0
    assert len((await db_session.execute(select(Room))).scalars().all()) == 0
    assert len((await db_session.execute(select(Category))).scalars().all()) == 0
    assert len((await db_session.execute(select(Resource))).scalars().all()) == 0
    assert len((await db_session.execute(select(Reservation))).scalars().all()) == 0

    # A doua rulare este idempotentă și nu dublează administratorul
    created_again = await seed_production(
        db_session,
        admin_email="alt.admin@institutie.ro",
        admin_password="ProdAdmin2026!",
    )
    assert created_again is False
    assert len((await db_session.execute(select(User))).scalars().all()) == 1


@pytest.mark.asyncio
async def test_update_profile_and_change_password(client: AsyncClient) -> None:
    headers = await _login_headers(client, "student1@univ.ro")

    # Actualizare nume profil
    r_upd = await client.patch(
        "/api/auth/me",
        headers=headers,
        json={"first_name": "Andrei", "last_name": "Ionescu"},
    )
    assert r_upd.status_code == 200, r_upd.text
    assert r_upd.json()["nume"] == "Andrei Ionescu"

    # Schimbare parolă cu parolă curentă greșită -> 401
    r_bad = await client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "WrongPassword1!", "new_password": "NewPassword2026!"},
    )
    assert r_bad.status_code == 401

    # Refolosire aceeași parolă -> 400
    r_same = await client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "Password123!", "new_password": "Password123!"},
    )
    assert r_same.status_code == 400

    # Schimbare parolă validă -> 200 + autentificare cu parola nouă
    r_ok = await client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "Password123!", "new_password": "NewPassword2026!"},
    )
    assert r_ok.status_code == 200

    r_old_login = await client.post(
        "/api/auth/login", json={"email": "student1@univ.ro", "password": "Password123!"}
    )
    assert r_old_login.status_code == 401

    r_new_login = await client.post(
        "/api/auth/login", json={"email": "student1@univ.ro", "password": "NewPassword2026!"}
    )
    assert r_new_login.status_code == 200


@pytest.mark.asyncio
async def test_reports_summary_and_csv_export_with_rbac_and_formula_sanitization(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await seed_all(db_session)

    admin_headers = await _login_headers(client, "admin1@univ.ro")
    student1_headers = await _login_headers(client, "student1@univ.ro")
    lab1_headers = await _login_headers(client, "lab1@univ.ro")

    # Summary global (admin) vs student vs responsabil laborator
    r_admin = await client.get("/api/reports/summary", headers=admin_headers)
    assert r_admin.status_code == 200, r_admin.text
    admin_data = r_admin.json()
    assert admin_data["scope"] == "global"
    assert admin_data["total_reservations"] > 0
    assert admin_data["total_resources"] > 0
    assert len(admin_data["top_resources"]) > 0

    r_stud = await client.get("/api/reports/summary", headers=student1_headers)
    assert r_stud.status_code == 200
    assert r_stud.json()["scope"] == "student"
    assert r_stud.json()["total_reservations"] <= admin_data["total_reservations"]

    r_lab = await client.get("/api/reports/summary", headers=lab1_headers)
    assert r_lab.status_code == 200
    assert r_lab.json()["scope"] == "lab"

    # Test CSV formula injection protection + izolare student la export CSV
    res_list = await client.get("/api/resources", params={"limit": 10, "stare_tehnica": "DISPONIBILA"}, headers=student1_headers)
    res_id = res_list.json()["items"][0]["id"]
    start = (datetime.now(timezone.utc) + timedelta(days=20)).replace(hour=10, minute=0, second=0, microsecond=0)
    await client.post(
        "/api/reservations",
        headers=student1_headers,
        json={
            "resursa_id": res_id,
            "data_inceput": start.isoformat(),
            "data_sfarsit": (start + timedelta(hours=2)).isoformat(),
            "scop": "=CMD|' /C calc'!A0",
        },
    )

    r_csv = await client.get(
        "/api/reports/reservations.csv",
        headers={**student1_headers, "Accept": "text/csv"},
    )
    assert r_csv.status_code == 200, r_csv.text
    assert "text/csv" in r_csv.headers["content-type"]
    csv_text = r_csv.text
    assert "student1@univ.ro" in csv_text
    assert "student2@univ.ro" not in csv_text
    assert "'=CMD|' /C calc'!A0" in csv_text

    # Filtrare după stare
    r_csv_filtered = await client.get(
        "/api/reports/reservations.csv",
        params={"stare": StareRezervare.APROBATA.value},
        headers=admin_headers,
    )
    assert r_csv_filtered.status_code == 200
    assert "IN_ASTEPTARE" not in r_csv_filtered.text


def test_sanitize_csv_cell_neutralizes_formulas() -> None:
    assert sanitize_csv_cell("=1+1") == "'=1+1"
    assert sanitize_csv_cell("+SUM(A1:A2)") == "'+SUM(A1:A2)"
    assert sanitize_csv_cell("-2+3") == "'-2+3"
    assert sanitize_csv_cell("@SUM(1,2)") == "'@SUM(1,2)"
    assert sanitize_csv_cell("Laborator AI") == "Laborator AI"
