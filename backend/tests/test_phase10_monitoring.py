import sys
import os
import json
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app
from app.core.config import settings
from app.core.logging_config import redact_sensitive_data
from app.core.metrics import metrics_collector
from app.services.alert_service import alert_manager

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_observability_state():
    """Reset metrics and alerts before each test run for strict isolation."""
    metrics_collector.reset()
    alert_manager.reset()
    yield
    metrics_collector.reset()
    alert_manager.reset()


def get_admin_token() -> str:
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    assert res.status_code == 200, f"Admin login failed: {res.text}"
    return res.json()["access_token"]


def get_student_token() -> str:
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "student",
        "password": "student123"
    })
    assert res.status_code == 200, f"Student login failed: {res.text}"
    return res.json()["access_token"]


# ==============================================================================
# 1. Request ID Generation & Distributed Tracing Propagation Tests
# ==============================================================================
def test_request_id_generation_and_propagation():
    # 1. Automatic generation
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert "X-Request-ID" in res.headers
    req_id = res.headers["X-Request-ID"]
    assert len(req_id) >= 8

    # 2. Propagation of incoming correlation ID
    custom_id = "test-corr-id-987654"
    res_custom = client.get("/api/v1/health", headers={"X-Request-ID": custom_id})
    assert res_custom.status_code == 200
    assert res_custom.headers.get("X-Request-ID") == custom_id


# ==============================================================================
# 2. Sensitive Data Redaction Filter Tests
# ==============================================================================
def test_sensitive_data_redaction():
    # Credentials & Passwords
    json_payload = '{"username": "admin", "password": "SuperSecretPassword123!", "token": "xyz987"}'
    redacted = redact_sensitive_data(json_payload)
    assert "SuperSecretPassword123!" not in redacted
    assert '[REDACTED]' in redacted

    # Bearer JWT tokens
    jwt_string = "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.sig"
    redacted_jwt = redact_sensitive_data(jwt_string)
    assert "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" not in redacted_jwt
    assert "[REDACTED_JWT]" in redacted_jwt

    # Payment card number (16 digits)
    card_log = "Processing payment with card 4111 2222 3333 4444 on gateway"
    redacted_card = redact_sensitive_data(card_log)
    assert "4111 2222 3333 4444" not in redacted_card
    assert "[REDACTED_CARD]" in redacted_card

    # Government ID (12 digits)
    aadhaar_log = "Student Aadhaar verified: 1234 5678 9012"
    redacted_id = redact_sensitive_data(aadhaar_log)
    assert "1234 5678 9012" not in redacted_id
    assert "[REDACTED_ID]" in redacted_id


# ==============================================================================
# 3. Real-time Metrics Collector Tests
# ==============================================================================
def test_metrics_collector_recording():
    # Make successful request
    client.get("/api/v1/health")
    
    # Make 404 request
    client.get("/api/v1/non-existent-route-for-testing")

    snap = metrics_collector.get_metrics_snapshot()
    assert snap["total_requests"] >= 2
    assert snap["successful_requests"] >= 1
    assert snap["client_errors_4xx"] >= 1
    assert snap["uptime_seconds"] >= 0
    assert "latency_ms" in snap
    assert snap["latency_ms"]["average"] >= 0


# ==============================================================================
# 4. Liveness & Readiness Probes Tests
# ==============================================================================
def test_liveness_and_readiness_probes():
    # Liveness probes
    res_live = client.get("/health")
    assert res_live.status_code == 200
    assert res_live.json()["status"] == "healthy"
    assert res_live.json()["database"]["status"] == "connected"

    # Readiness probes
    res_ready = client.get("/ready")
    assert res_ready.status_code == 200
    ready_data = res_ready.json()
    assert ready_data["status"] == "ready"
    assert ready_data["checks"]["database"] == "ready"
    assert ready_data["checks"]["storage"] == "ready"
    assert ready_data["checks"]["backups"] == "ready"


# ==============================================================================
# 5. Admin System Observability Endpoint & RBAC Tests
# ==============================================================================
def test_system_monitoring_status_endpoint_rbac():
    admin_token = get_admin_token()
    student_token = get_student_token()

    # 1. Unauthenticated request -> 401
    unauth_res = client.get("/api/v1/monitoring/system-status")
    assert unauth_res.status_code == 401

    # 2. Student request -> 403 Forbidden
    student_res = client.get(
        "/api/v1/monitoring/system-status",
        headers={"Authorization": f"Bearer {student_token}"}
    )
    assert student_res.status_code == 403

    # 3. Admin request -> 200 OK
    admin_res = client.get(
        "/api/v1/monitoring/system-status",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert admin_res.status_code == 200
    data = admin_res.json()
    assert data["service"] == settings.PROJECT_NAME
    assert data["database"]["status"] == "connected"
    assert "api_metrics" in data
    assert "storage" in data
    assert "uptime" in data


# ==============================================================================
# 6. Database Structural Integrity Check Endpoint Tests
# ==============================================================================
def test_database_integrity_check_endpoint():
    admin_token = get_admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}

    res = client.post("/api/v1/monitoring/db-integrity-check", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["is_healthy"] is True
    assert data["integrity"] in ("ok", "sqlite")


# ==============================================================================
# 7. Alert Manager Deduplication & Cooldown Tests
# ==============================================================================
def test_alert_manager_deduplication_and_cooldown():
    alert_manager.reset()

    # 1. First trigger -> Dispatched (True)
    first_trigger = alert_manager.trigger_alert(
        alert_key="HIGH_LATENCY_SPIKE",
        severity="WARNING",
        title="Latency Spike",
        message="API response time exceeded 2500ms"
    )
    assert first_trigger is True

    # 2. Immediate second trigger with same key -> Deduplicated/Suppressed (False)
    second_trigger = alert_manager.trigger_alert(
        alert_key="HIGH_LATENCY_SPIKE",
        severity="WARNING",
        title="Latency Spike",
        message="API response time exceeded 2500ms"
    )
    assert second_trigger is False

    # 3. Check active alerts
    active = alert_manager.get_active_alerts()
    assert len(active) == 1
    assert active[0]["alert_key"] == "HIGH_LATENCY_SPIKE"

    # 4. Resolve alert
    resolved = alert_manager.resolve_alert("HIGH_LATENCY_SPIKE")
    assert resolved is True
    assert len(alert_manager.get_active_alerts()) == 0


# ==============================================================================
# 8. Frontend Client-Side Error Ingestion Tests
# ==============================================================================
def test_client_side_error_reporting():
    error_payload = {
        "message": "Uncaught TypeError: Cannot read property 'map' of undefined",
        "stack": "TypeError: Cannot read property 'map' of undefined at Component.render (bundle.js:123:45)",
        "request_id": "client_error_test_123"
    }
    res = client.post("/api/v1/monitoring/client-error", json=error_payload)
    assert res.status_code == 204

    # Verify error is logged into metrics warnings
    snap = metrics_collector.get_metrics_snapshot()
    warnings = snap["recent_warnings"]
    assert any("Frontend Error" in w.get("message", "") for w in warnings)

