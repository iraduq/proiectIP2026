import pytest

from app.middleware.security import API_CSP, DOCS_CSP


@pytest.mark.asyncio
async def test_short_wrong_password_is_401_not_422(client):
    r = await client.post("/api/auth/login", json={"email": "nobody@univ.ro", "password": "x"})
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_api_paths_get_strict_csp(client):
    r = await client.get("/api/auth/me")
    assert r.headers["content-security-policy"] == API_CSP


@pytest.mark.asyncio
async def test_docs_paths_keep_relaxed_csp(client):
    r = await client.get("/docs")
    assert r.headers["content-security-policy"] == DOCS_CSP


@pytest.mark.asyncio
async def test_non_json_accept_rejected_on_api(client):
    r = await client.get("/api/auth/me", headers={"accept": "text/html"})
    assert r.status_code == 406
