"""Teste de flux între roluri: student -> responsabil laborator -> administrator."""
from datetime import datetime, timedelta, timezone

import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.seed import seed_all

PASSWORD = "Password123!"
BASE = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) + timedelta(days=60)


async def login(client: AsyncClient, email: str) -> dict:
    res = await client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def pages(client: AsyncClient, path: str, headers: dict, **params) -> list[dict]:
    items, skip = [], 0
    while True:
        res = await client.get(path, headers=headers, params={**params, "skip": skip, "limit": 100})
        assert res.status_code == 200, res.text
        data = res.json()
        items += data["items"]
        skip += 100
        if skip >= data["total"]:
            return items


def slot(day: int, hour: int = 0, length: int = 2) -> dict:
    start = BASE + timedelta(days=day, hours=hour)
    return {"data_inceput": start.isoformat(), "data_sfarsit": (start + timedelta(hours=length)).isoformat()}


async def book(client: AsyncClient, headers: dict, resource_id: int, day: int, hour: int = 0):
    return await client.post(
        "/api/reservations",
        headers=headers,
        json={"resursa_id": resource_id, "scop": "test flux", **slot(day, hour)},
    )


async def lab_resource(client: AsyncClient, lab_headers: dict) -> dict:
    """O resursă funcțională din sălile responsabilului autentificat."""
    rooms = {r["id"] for r in await pages(client, "/api/rooms/my", lab_headers)}
    for res in await pages(client, "/api/resources", lab_headers):
        if res["sala_id"] in rooms and res["stare_tehnica"] == "DISPONIBILA":
            return res
    raise AssertionError("responsabilul nu are resurse")


@pytest_asyncio.fixture
async def seeded(client: AsyncClient, db_session: AsyncSession) -> dict:
    await seed_all(db_session)
    names = ["student1", "student2", "prof1", "lab1", "lab2", "admin1"]
    return {n: await login(client, f"{n}@univ.ro") for n in names}


async def listed_ids(client: AsyncClient, headers: dict, **params) -> set[int]:
    return {r["id"] for r in await pages(client, "/api/reservations", headers, **params)}


@pytest.mark.asyncio
async def test_student_request_reaches_only_room_responsible(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    created = await book(client, seeded["student1"], res["id"], 1)
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["stare"] == "IN_ASTEPTARE"
    assert body["resursa_id"] == res["id"] and body["sala_id"] == res["sala_id"]

    rid = body["id"]
    assert rid in await listed_ids(client, seeded["lab1"], stare="IN_ASTEPTARE")
    assert rid in await listed_ids(client, seeded["admin1"])
    assert rid in await listed_ids(client, seeded["student1"])
    assert rid not in await listed_ids(client, seeded["lab2"])
    assert rid not in await listed_ids(client, seeded["student2"])


@pytest.mark.asyncio
async def test_every_resource_reservation_reaches_its_room_responsible(client, seeded) -> None:
    """Pentru fiecare responsabil și fiecare sală: cererea ajunge la cine trebuie."""
    for index, lab in enumerate(["lab1", "lab2"]):
        rooms = await pages(client, "/api/rooms/my", seeded[lab])
        room_ids = {r["id"] for r in rooms}
        resources = [r for r in await pages(client, "/api/resources", seeded[lab]) if r["sala_id"] in room_ids]
        assert resources, f"{lab} nu are resurse"
        seen_rooms: set[int] = set()
        for res in resources:
            if res["sala_id"] in seen_rooms:
                continue
            seen_rooms.add(res["sala_id"])
            who = seeded["student2"] if len(seen_rooms) % 4 else seeded["prof1"]
            created = await book(client, who, res["id"], 10 + index, len(seen_rooms) * 3)
            if created.status_code == 409:  # cotă plină: nu e o problemă de rutare
                continue
            assert created.status_code == 201, created.text
            assert created.json()["sala_id"] == res["sala_id"]
            assert created.json()["id"] in await listed_ids(client, seeded[lab], stare="IN_ASTEPTARE")
            other = "lab2" if lab == "lab1" else "lab1"
            assert created.json()["id"] not in await listed_ids(client, seeded[other], stare="IN_ASTEPTARE")
            await client.post(f"/api/reservations/{created.json()['id']}/cancel", headers=who)


@pytest.mark.asyncio
async def test_approval_and_custody_permissions(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    rid = (await book(client, seeded["student1"], res["id"], 3)).json()["id"]
    for who in ("student1", "student2", "prof1", "lab2"):
        denied = await client.post(f"/api/reservations/{rid}/approve", headers=seeded[who])
        assert denied.status_code == 403, who
    assert (await client.post(f"/api/reservations/{rid}/approve", headers=seeded["lab1"])).status_code == 200

    for who in ("student1", "prof1", "lab2"):
        denied = await client.post(f"/api/reservations/{rid}/handover", headers=seeded[who])
        assert denied.status_code == 403, who
    handed = await client.post(f"/api/reservations/{rid}/handover", headers=seeded["lab1"])
    assert handed.status_code == 200 and handed.json()["preluat_la"]
    again = await client.post(f"/api/reservations/{rid}/handover", headers=seeded["lab1"])
    assert again.status_code in (400, 409)

    assert (await client.post(f"/api/reservations/{rid}/return", headers=seeded["lab2"])).status_code == 403
    done = await client.post(f"/api/reservations/{rid}/return", headers=seeded["lab1"])
    assert done.status_code == 200 and done.json()["stare"] == "FINALIZATA"
    visible = [r for r in await pages(client, "/api/reservations", seeded["student1"]) if r["id"] == rid]
    assert visible and visible[0]["stare"] == "FINALIZATA"


@pytest.mark.asyncio
async def test_return_before_handover_has_clear_message(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    rid = (await book(client, seeded["student1"], res["id"], 5)).json()["id"]
    assert (await client.post(f"/api/reservations/{rid}/approve", headers=seeded["lab1"])).status_code == 200
    early = await client.post(f"/api/reservations/{rid}/return", headers=seeded["lab1"])
    assert early.status_code == 400
    assert early.json()["code"] == "reservation_not_handed_over"
    assert "predarea" in early.json()["detail"]


@pytest.mark.asyncio
async def test_reject_and_cancel(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    rid = (await book(client, seeded["student1"], res["id"], 4)).json()["id"]
    rejected = await client.post(f"/api/reservations/{rid}/reject", headers=seeded["lab1"], params={"reason": "Mentenanță"})
    assert rejected.status_code == 200 and rejected.json()["stare"] == "RESPINSA"
    assert rejected.json()["motiv_respingere"] == "Mentenanță"
    assert (await client.post(f"/api/reservations/{rid}/approve", headers=seeded["lab1"])).status_code in (400, 409)

    other = (await book(client, seeded["student1"], res["id"], 5)).json()["id"]
    assert (await client.post(f"/api/reservations/{other}/cancel", headers=seeded["student2"])).status_code == 403
    assert (await client.post(f"/api/reservations/{other}/cancel", headers=seeded["student1"])).status_code == 200


@pytest.mark.asyncio
async def test_conflicts_and_quota(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    assert (await book(client, seeded["student1"], res["id"], 6)).status_code == 201
    clash = await book(client, seeded["student2"], res["id"], 6, 1)
    assert clash.status_code == 409 and clash.json()["code"] == "reservation_conflict"
    assert (await book(client, seeded["student2"], res["id"], 6, 2)).status_code == 201  # adiacent: permis

    quota = (await client.get("/api/reservations/quota", headers=seeded["student1"])).json()
    limit = quota["max_limit"]
    last = None
    for i in range(limit + 1):
        last = await book(client, seeded["student1"], res["id"], 20 + i)
    assert last.status_code == 400 and last.json()["code"] == "reservation_limit_exceeded", last.text


@pytest.mark.asyncio
async def test_resource_and_room_permissions(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    path = f"/api/resources/{res['id']}"
    assert (await client.patch(path, headers=seeded["student1"], json={"descriere": "x" * 5})).status_code == 403
    allowed = await client.patch(path, headers=seeded["lab1"], json={"descriere": "Descriere actualizată"})
    assert allowed.status_code == 200
    restricted = await client.patch(path, headers=seeded["lab1"], json={"nume": "Nume nou"})
    assert restricted.status_code == 403 and restricted.json()["code"] == "resource_fields_restricted"
    assert (await client.patch(path, headers=seeded["admin1"], json={"nume": "Nume admin"})).status_code == 200
    new = {"nume": "Resursă nouă", "cod_inventar": "TST-NEW-01", "categorie_id": res["categorie_id"], "sala_id": res["sala_id"]}
    assert (await client.post("/api/resources", headers=seeded["lab1"], json=new)).status_code == 403
    assert (await client.post("/api/resources", headers=seeded["admin1"], json=new)).status_code == 201

    own = (await pages(client, "/api/rooms/my", seeded["lab1"]))[0]
    other = (await pages(client, "/api/rooms/my", seeded["lab2"]))[0]
    assert (await client.patch(f"/api/rooms/{own['id']}", headers=seeded["lab1"], json={"capacitate": 30})).status_code == 200
    assert (await client.patch(f"/api/rooms/{other['id']}", headers=seeded["lab1"], json={"capacitate": 30})).status_code == 403
    for who in ("student1", "prof1", "lab1"):
        assert (await client.delete(f"/api/rooms/{own['id']}", headers=seeded[who])).status_code == 403


@pytest.mark.asyncio
async def test_technical_journal_permissions(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    entry = {"resursa_id": res["id"], "tip_interventie": "Verificare", "descriere": "Verificare periodică", "stare_noua": "DISPONIBILA"}
    for who in ("student1", "prof1"):
        assert (await client.post("/api/technical-history", headers=seeded[who], json=entry)).status_code == 403
        assert (await client.get("/api/technical-history", headers=seeded[who])).status_code == 403
    created = await client.post("/api/technical-history", headers=seeded["lab1"], json=entry)
    assert created.status_code == 201, created.text
    ids = {h["id"] for h in await pages(client, "/api/technical-history", seeded["admin1"])}
    assert created.json()["id"] in ids


@pytest.mark.asyncio
async def test_lab_isolation_resources_journal_and_reservations(client, seeded) -> None:
    """Un responsabil nu poate modifica/scrie/citi nimic din laboratorul altuia."""
    res1 = await lab_resource(client, seeded["lab1"])
    created = await book(client, seeded["student1"], res1["id"], 5)
    assert created.status_code == 201
    rid = created.json()["id"]

    # resursă
    forbidden = await client.patch(
        f"/api/resources/{res1['id']}", headers=seeded["lab2"], json={"descriere": "intrus"}
    )
    assert forbidden.status_code == 403
    ok = await client.patch(
        f"/api/resources/{res1['id']}", headers=seeded["lab1"], json={"descriere": "actualizat de proprietar"}
    )
    assert ok.status_code == 200

    # jurnal tehnic: scriere și citire
    entry = {
        "resursa_id": res1["id"], "tip_interventie": "Verificare",
        "descriere": "intervenție test", "stare_noua": "DISPONIBILA",
    }
    assert (await client.post("/api/technical-history", headers=seeded["lab2"], json=entry)).status_code == 403
    mine = await client.post("/api/technical-history", headers=seeded["lab1"], json=entry)
    assert mine.status_code == 201
    hid = mine.json()["id"]
    assert (await client.get(f"/api/technical-history/{hid}", headers=seeded["lab2"])).status_code == 403
    lab2_items = await pages(client, "/api/technical-history", seeded["lab2"])
    assert hid not in {i["id"] for i in lab2_items}
    lab1_items = await pages(client, "/api/technical-history", seeded["lab1"])
    assert hid in {i["id"] for i in lab1_items}
    admin_items = await pages(client, "/api/technical-history", seeded["admin1"])
    assert hid in {i["id"] for i in admin_items}

    # rezervare: nu o poate citi un profesor sau responsabilul altui laborator, dar da titularul/responsabilul/admin
    for who, code in [("student1", 200), ("lab1", 200), ("admin1", 200), ("student2", 403), ("lab2", 403), ("prof1", 403)]:
        got = await client.get(f"/api/reservations/{rid}", headers=seeded[who])
        assert got.status_code == code, who


@pytest.mark.asyncio
async def test_resource_payload_validation(client, seeded) -> None:
    res = await lab_resource(client, seeded["lab1"])
    base = {"nume": "Test resursa", "cod_inventar": "VAL-001", "categorie_id": res["categorie_id"], "sala_id": res["sala_id"]}
    admin = seeded["admin1"]
    assert (await client.post("/api/resources", headers=admin, json={**base, "nume": "   "})).status_code == 422
    bad = {**base, "cod_inventar": "VAL-002", "imagine_url": "javascript:alert(1)"}
    assert (await client.post("/api/resources", headers=admin, json=bad)).status_code == 422
    good = {**base, "cod_inventar": "VAL-003", "imagine_url": "https://exemplu.ro/poza.jpg"}
    assert (await client.post("/api/resources", headers=admin, json=good)).status_code == 201


@pytest.mark.asyncio
async def test_room_responsibles_list_and_admin_room_creation(client, seeded) -> None:
    listed = await client.get("/api/rooms/responsibles", headers=seeded["admin1"])
    assert listed.status_code == 200
    people = listed.json()
    assert people and {p["rol"] for p in people} <= {"RESPONSABIL_LABORATOR", "PROFESOR"}

    # doar administratorul vede lista
    for who in ("lab1", "prof1", "student1"):
        assert (await client.get("/api/rooms/responsibles", headers=seeded[who])).status_code == 403

    room = (await client.get("/api/rooms?limit=1", headers=seeded["admin1"])).json()["items"][0]
    payload = {
        "departament_id": room["departament_id"], "nume": "Laborator Audit", "cod": "AUD-LAB-1",
        "tip_sala": "LABORATOR", "etaj": 1, "capacitate": 10, "responsabil_id": people[0]["id_utilizator"],
    }
    created = await client.post("/api/rooms", headers=seeded["admin1"], json=payload)
    assert created.status_code == 201, created.text

    # administratorul însuși nu poate fi responsabil (regula de rol rămâne)
    me = (await client.get("/api/auth/me", headers=seeded["admin1"])).json()["id_utilizator"]
    bad = await client.post("/api/rooms", headers=seeded["admin1"], json={**payload, "nume": "Laborator Audit 2", "cod": "AUD-LAB-2", "responsabil_id": me})
    assert bad.status_code == 400
