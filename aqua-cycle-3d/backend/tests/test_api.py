from fastapi.testclient import TestClient


def test_health(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["mode"] == "simulation-only"


def test_auth_flow_and_password_hashing(client: TestClient):
    registered = client.post(
        "/api/auth/register",
        json={"email": "one@example.com", "full_name": "One User", "password": "StrongPass123!"},
    )
    assert registered.status_code == 201
    token = registered.json()["access_token"]

    duplicate = client.post(
        "/api/auth/register",
        json={"email": "one@example.com", "full_name": "One User", "password": "StrongPass123!"},
    )
    assert duplicate.status_code == 409

    bad_login = client.post(
        "/api/auth/login", json={"email": "one@example.com", "password": "wrong-password"}
    )
    assert bad_login.status_code == 401

    login = client.post(
        "/api/auth/login", json={"email": "one@example.com", "password": "StrongPass123!"}
    )
    assert login.status_code == 200

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "one@example.com"

    assert client.get("/api/samples").status_code == 401


def test_sample_validation(client: TestClient, auth_headers):
    response = client.post(
        "/api/samples",
        headers=auth_headers,
        json={
            "source": "Kitchen",
            "volume_l": -5,
            "ph": 22,
            "tds_ppm": 500,
            "turbidity_ntu": 100,
        },
    )
    assert response.status_code == 422


def test_sample_crud(client: TestClient, auth_headers):
    created = client.post(
        "/api/samples",
        headers=auth_headers,
        json={
            "source": "Bathroom",
            "volume_l": 60,
            "ph": 7.1,
            "tds_ppm": 320,
            "turbidity_ntu": 90,
        },
    )
    assert created.status_code == 201
    sample = created.json()
    assert sample["sample_code"].startswith("GW-")

    listed = client.get("/api/samples", headers=auth_headers)
    assert len(listed.json()) == 1

    updated = client.patch(
        f"/api/samples/{sample['id']}", headers=auth_headers, json={"turbidity_ntu": 85}
    )
    assert updated.status_code == 200
    assert updated.json()["turbidity_ntu"] == 85

    detail = client.get(f"/api/samples/{sample['id']}", headers=auth_headers)
    assert len(detail.json()["reading_history"]) == 2

    deleted = client.delete(f"/api/samples/{sample['id']}", headers=auth_headers)
    assert deleted.status_code == 200
    assert client.get("/api/samples", headers=auth_headers).json() == []


def test_full_simulation_workflow(client: TestClient, auth_headers, sample):
    session_response = client.post(
        "/api/simulations", headers=auth_headers, json={"sample_id": sample["id"]}
    )
    assert session_response.status_code == 201, session_response.text
    session = session_response.json()

    assert len(session["stages"]) == 8
    assert session["final"]["is_measured"] is False
    assert session["initial"]["is_measured"] is True
    assert session["initial"]["turbidity_ntu"] == 260
    assert session["final"]["turbidity_ntu"] < 260
    assert session["decision"] in {"permitted", "postponed", "further_treatment", "diversion"}
    assert session["decision_detail"]["warnings"]

    detail = client.get(f"/api/simulations/{session['id']}", headers=auth_headers)
    assert detail.status_code == 200

    progress = client.patch(
        f"/api/simulations/{session['id']}/progress",
        headers=auth_headers,
        json={"status": "paused", "current_stage": "sand_filtration", "progress": 45},
    )
    assert progress.status_code == 200
    assert progress.json()["status"] == "paused"

    decision = client.post(
        f"/api/simulations/{session['id']}/decision",
        headers=auth_headers,
        json={"soil_moisture_pct": 20},
    )
    assert decision.status_code == 200
    assert decision.json()["decision"] in {"permitted", "further_treatment", "diversion"}

    report = client.get(f"/api/simulations/{session['id']}/report", headers=auth_headers)
    assert report.status_code == 200
    assert report.headers["content-type"] == "application/pdf"
    assert report.content.startswith(b"%PDF")
    assert len(report.content) > 3000

    history = client.get("/api/simulations", headers=auth_headers)
    assert len(history.json()) == 1


def test_irrigation_flow_and_analytics(client: TestClient, auth_headers, sample):
    session = client.post(
        "/api/simulations", headers=auth_headers, json={"sample_id": sample["id"]}
    ).json()

    clean_sample = client.post(
        "/api/samples",
        headers=auth_headers,
        json={
            "source": "Bathroom",
            "volume_l": 200,
            "ph": 7.0,
            "tds_ppm": 150,
            "turbidity_ntu": 10,
        },
    ).json()
    clean_session = client.post(
        "/api/simulations", headers=auth_headers, json={"sample_id": clean_sample["id"]}
    ).json()
    assert clean_session["decision"] == "permitted"

    preview = client.post(
        "/api/irrigation/simulate",
        headers=auth_headers,
        json={
            "session_id": clean_session["id"],
            "soil_moisture_pct": 35,
            "area_m2": 10,
            "root_depth_mm": 300,
            "efficiency": 0.9,
            "apply": False,
        },
    )
    assert preview.status_code == 200, preview.text
    assert preview.json()["calculation"]["requirement_l"] > 0
    assert preview.json()["record"] is None

    applied = client.post(
        "/api/irrigation/simulate",
        headers=auth_headers,
        json={
            "session_id": clean_session["id"],
            "soil_moisture_pct": 35,
            "area_m2": 10,
            "root_depth_mm": 300,
            "efficiency": 0.9,
            "apply": True,
        },
    )
    assert applied.status_code == 200, applied.text
    assert applied.json()["record"]["applied_l"] > 0

    duplicate = client.post(
        "/api/irrigation/simulate",
        headers=auth_headers,
        json={
            "session_id": clean_session["id"],
            "soil_moisture_pct": 35,
            "apply": True,
        },
    )
    assert duplicate.status_code == 409

    summary = client.get("/api/analytics/summary", headers=auth_headers).json()
    assert summary["totals"]["samples_collected"] == 2
    assert summary["totals"]["freshwater_saved_l"] > 0
    assert summary["totals"]["approved_reuse_l"] > 0

    trends = client.get("/api/analytics/trends?days=14", headers=auth_headers).json()
    assert len(trends) == 14
    monthly = client.get("/api/analytics/monthly?months=3", headers=auth_headers)
    assert monthly.status_code == 200 and len(monthly.json()) == 3

    # Another user cannot access these records.
    other = client.post(
        "/api/auth/register",
        json={"email": "other@aquacycle.example.com", "full_name": "Other", "password": "StrongPass123!"},
    ).json()
    other_headers = {"Authorization": f"Bearer {other['access_token']}"}
    assert client.get(f"/api/simulations/{session['id']}", headers=other_headers).status_code == 404
    assert client.get(f"/api/samples/{sample['id']}", headers=other_headers).status_code == 404
    assert client.delete(f"/api/simulations/{session['id']}", headers=other_headers).status_code == 404


def test_criteria_update_and_demo(client: TestClient, auth_headers):
    config = client.get("/api/config", headers=auth_headers)
    assert config.status_code == 200
    assert len(config.json()["stages"]) == 8

    updated = client.put(
        "/api/config/criteria",
        headers=auth_headers,
        json={"ph_max": 8.0, "soil_moisture_postpone_pct": 55},
    )
    assert updated.status_code == 200
    assert updated.json()["criteria"]["ph_max"] == 8.0

    reset = client.delete("/api/config/criteria", headers=auth_headers)
    assert reset.status_code == 200

    demo = client.post("/api/samples/demo", headers=auth_headers)
    assert demo.status_code == 201
    assert demo.json()["is_demo"] is True
