"""Tests for FastAPI REST endpoints (progress, bookmarks, notes, certs, sources, settings)."""


def test_health_and_dashboard_api(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    data = dash.json()
    assert data["modules_total"] == 15
    assert data["days_total"] == 35
    assert data["next_day_number"] == 1


def test_module_progress_quiz_and_notes(client):
    resp = client.patch(
        "/api/modules/de-fundamentals",
        json={"is_completed": True, "quiz_score": 100, "notes": "Reviewed SCD2 and ELT."},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["is_completed"] is True
    assert body["quiz_score"] == 100
    assert body["notes"] == "Reviewed SCD2 and ELT."


def test_video_progress_and_bookmark(client):
    resp = client.patch(
        "/api/videos/1",
        json={"watch_progress": 95, "watched_seconds": 1200, "is_bookmarked": True},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["watch_progress"] == 95
    assert body["is_completed"] is True
    assert body["is_bookmarked"] is True


def test_roadmap_day_update(client):
    resp = client.patch(
        "/api/roadmap/1",
        json={"is_completed": True, "notes": "Completed Day 1 OLTP vs OLAP lab."},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["is_completed"] is True
    assert body["hours_logged"] == 3.0


def test_certification_skill_toggle(client):
    resp = client.post(
        "/api/certifications/DP-700/skill",
        json={"skill_index": 0, "completed": True},
    )
    assert resp.status_code == 200
    assert resp.json()["progress_pct"] == 33


def test_approved_source_create_and_toggle(client):
    create_resp = client.post(
        "/api/sources",
        json={
            "name": "Qdrant Documentation",
            "base_url": "https://qdrant.tech/documentation/",
            "category": "Artificial Intelligence",
        },
    )
    assert create_resp.status_code == 200
    src_id = create_resp.json()["id"]

    toggle_resp = client.post(f"/api/sources/{src_id}/toggle")
    assert toggle_resp.status_code == 200
    assert toggle_resp.json()["is_enabled"] is False


def test_settings_and_export(client):
    upd = client.post(
        "/api/settings",
        json={"daily_hours_target": 4.0, "learner_name": "Senior Azure & AI Architect"},
    )
    assert upd.status_code == 200

    export = client.get("/api/export-progress")
    assert export.status_code == 200
    assert export.json()["metrics"]["daily_hours_target"] == 4.0
