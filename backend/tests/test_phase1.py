import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health_check():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"

def test_admin_login():
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    assert res.status_code == 200, res.text
    data = res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    return data["access_token"]

def test_get_me():
    token = test_admin_login()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/auth/me", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["username"] == "admin"
    assert data["is_superuser"] is True
    assert len(data["roles"]) > 0

def test_school_settings():
    token = test_admin_login()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/schools/settings", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["currency_code"] == "INR"
    assert data["currency_symbol"] == "₹"
    assert data["grading_system"] == "CBSE_9_POINT"

def test_rbac_roles():
    token = test_admin_login()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/rbac/roles", headers=headers)
    assert res.status_code == 200
    data = res.json()
    # Ensure all 17 system roles are present
    assert len(data) >= 17
    slugs = [r["slug"] for r in data]
    assert "super_admin" in slugs
    assert "teacher" in slugs
    assert "parent" in slugs
    assert "student" in slugs

def test_dashboard_stats():
    token = test_admin_login()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/dashboard/stats", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "active_academic_year" in data
    assert "recent_activities" in data
    assert isinstance(data["recent_activities"], list)
