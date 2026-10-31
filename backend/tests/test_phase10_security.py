import sys
import os
import json
import pytest
from datetime import datetime
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app
from app.core.config import settings
from app.core.security import (
    validate_password_strength,
    create_password_reset_token,
    verify_password_reset_token,
    get_password_hash,
    verify_password
)
from app.core.rate_limiter import rate_limiter
from app.core.database import SessionLocal
from app.models.user import User
from app.services.backup_service import backup_service

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_rate_limits():
    """Reset rate limiter state before each test to maintain strict isolation."""
    rate_limiter.reset_all()
    yield
    rate_limiter.reset_all()


def get_admin_token() -> str:
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    assert res.status_code == 200, f"Login failed: {res.text}"
    return res.json()["access_token"]


def get_student_token() -> str:
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "student",
        "password": "student123"
    })
    assert res.status_code == 200, f"Login failed: {res.text}"
    return res.json()["access_token"]


# ==============================================================================
# 1. Password Strength Validation Tests
# ==============================================================================
def test_password_strength_policy():
    # Too short (< 8 chars)
    valid, msg = validate_password_strength("Short1!")
    assert not valid
    assert "at least 8 characters" in msg

    # Missing uppercase
    valid, msg = validate_password_strength("weakpass123!")
    assert not valid
    assert "uppercase" in msg

    # Missing lowercase
    valid, msg = validate_password_strength("WEAKPASS123!")
    assert not valid
    assert "lowercase" in msg

    # Missing digit
    valid, msg = validate_password_strength("NoDigitsHere!")
    assert not valid
    assert "digit" in msg

    # Missing special character
    valid, msg = validate_password_strength("NoSpecialChar123")
    assert not valid
    assert "special character" in msg

    # Fully compliant institutional password
    valid, msg = validate_password_strength("Secur3#Passw0rd")
    assert valid
    assert "meets" in msg


# ==============================================================================
# 2. Single-Use Reset Token Lifecycle Tests
# ==============================================================================
def test_password_reset_token_lifecycle():
    user_id = 999
    token = create_password_reset_token(user_id)
    assert isinstance(token, str)

    # Verify decoded user ID
    resolved_id = verify_password_reset_token(token)
    assert resolved_id == user_id

    # Tampered token test
    tampered_token = token[:-4] + "xxxx"
    assert verify_password_reset_token(tampered_token) is None

    # Invalid string test
    assert verify_password_reset_token("completely-invalid-token") is None


# ==============================================================================
# 3. HTTP Security Headers Middleware Tests
# ==============================================================================
def test_security_headers_present():
    response = client.get("/api/v1/health")
    assert response.status_code == 200

    headers = response.headers
    assert headers.get("X-Content-Type-Options") == "nosniff"
    assert headers.get("X-Frame-Options") == "DENY"
    assert headers.get("X-XSS-Protection") == "1; mode=block"
    assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "default-src 'self'" in headers.get("Content-Security-Policy", "")
    assert "frame-ancestors 'none'" in headers.get("Content-Security-Policy", "")


# ==============================================================================
# 4. Request Payload Size Limiter Tests
# ==============================================================================
def test_request_payload_size_limiter():
    # Fake a request whose Content-Length claims to be 16 MB (> 15 MB limit)
    oversized_headers = {
        "Content-Length": str(16 * 1024 * 1024 + 1),
        "Content-Type": "application/json"
    }
    response = client.post("/api/v1/auth/login", headers=oversized_headers, json={"test": "data"})
    assert response.status_code == 413
    data = response.json()
    assert "Payload too large" in data.get("detail", "")


# ==============================================================================
# 5. Deep Database Health Check Tests
# ==============================================================================
def test_deep_health_check():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == settings.PROJECT_NAME
    assert "database" in data
    assert data["database"]["status"] == "connected"
    assert data["database"]["engine"] in ("sqlite", "postgresql")
    assert data["database"]["ping_latency_ms"] >= 0


# ==============================================================================
# 6. Brute Force Defense & Rate Limiter Tests
# ==============================================================================
def test_login_rate_limiting_lockout():
    rate_limiter.reset_all()

    # Make 5 failed attempts
    for i in range(5):
        resp = client.post("/api/v1/auth/login", json={
            "username_or_email": "admin",
            "password": "wrong-password-xyz"
        })
        if i < 4:
            assert resp.status_code == 401
        else:
            # 5th attempt activates lockout (429)
            assert resp.status_code == 429
            assert "Retry-After" in resp.headers
            assert "lockout" in resp.json().get("detail", "").lower()

    # Subsequent request while locked out must immediately return 429
    blocked_resp = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    assert blocked_resp.status_code == 429

    # Clean up rate limiter
    rate_limiter.reset_all()


# ==============================================================================
# 7. Forgot Password & Secure Reset Flow Tests
# ==============================================================================
def test_forgot_and_reset_password_flow():
    # 1. Request password reset for admin
    forgot_res = client.post("/api/v1/auth/forgot-password", json={
        "username_or_email": "admin"
    })
    assert forgot_res.status_code == 200
    data = forgot_res.json()
    assert "instructions have been dispatched" in data["message"]

    reset_token = data.get("dev_reset_token")
    assert reset_token is not None, "Dev reset token should be returned in non-production mode"

    # 2. Attempt reset with weak password (violates policy)
    weak_res = client.post("/api/v1/auth/reset-password", json={
        "token": reset_token,
        "new_password": "weak"
    })
    assert weak_res.status_code == 400
    assert "at least 8 characters" in weak_res.json()["detail"]

    # 3. Successful reset with compliant password
    strong_new_pass = "AdminSecur3#2026"
    success_res = client.post("/api/v1/auth/reset-password", json={
        "token": reset_token,
        "new_password": strong_new_pass
    })
    assert success_res.status_code == 200
    assert "successfully reset" in success_res.json()["message"]

    # 4. Verify login works with new password
    login_res = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": strong_new_pass
    })
    assert login_res.status_code == 200

    # 5. Restore admin password back to admin123 directly in DB for test stability
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == "admin").first()
        user.hashed_password = get_password_hash("admin123")
        db.commit()
    finally:
        db.close()


# ==============================================================================
# 8. Database Backup Creation & SHA-256 Verification Tests
# ==============================================================================
def test_backup_service_atomic_snapshot():
    result = backup_service.create_backup(backup_type="automated_test", triggered_by="pytest")
    assert result["status"] == "completed"
    assert result["filename"].startswith("school_erp_backup_")
    assert result["file_size_bytes"] > 0
    assert len(result["sha256"]) == 64  # Valid 64-char hex SHA-256 string
    assert "record_counts" in result
    assert result["record_counts"].get("users", 0) > 0


# ==============================================================================
# 9. Backup Cryptographic & SQLite Page Integrity Tests
# ==============================================================================
def test_backup_integrity_verification():
    # Create fresh backup to verify
    backup = backup_service.create_backup(backup_type="integrity_test", triggered_by="pytest")
    filename = backup["filename"]

    verify_res = backup_service.verify_backup_integrity(filename)
    assert verify_res["is_valid"] is True
    assert verify_res["checksum_match"] is True
    assert verify_res["integrity_check"] == "ok"
    assert verify_res["sha256"] == backup["sha256"]


# ==============================================================================
# 10. Backup Restoration Simulation Tests
# ==============================================================================
def test_backup_restoration_simulation():
    backup = backup_service.create_backup(backup_type="sim_test", triggered_by="pytest")
    filename = backup["filename"]

    sim_res = backup_service.simulate_restore(filename)
    assert sim_res["success"] is True
    assert sim_res["status"] == "simulation_passed"
    assert sim_res["foreign_key_violations"] == 0
    assert sim_res["total_tables"] > 10


# ==============================================================================
# 11. Backup API Endpoints & RBAC Protection Tests
# ==============================================================================
def test_backup_api_rbac_and_endpoints():
    admin_token = get_admin_token()
    student_token = get_student_token()

    # 1. Unauthorized student attempt -> 403 Forbidden
    forbidden_res = client.get("/api/v1/backups", headers={"Authorization": f"Bearer {student_token}"})
    assert forbidden_res.status_code == 403

    # 2. Admin lists backups -> 200 OK
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    list_res = client.get("/api/v1/backups", headers=admin_headers)
    assert list_res.status_code == 200
    backups = list_res.json()
    assert isinstance(backups, list)
    assert len(backups) > 0

    latest_file = backups[0]["filename"]

    # 3. Admin verifies backup integrity via API -> 200 OK
    verify_api_res = client.post(f"/api/v1/backups/{latest_file}/verify", headers=admin_headers)
    assert verify_api_res.status_code == 200
    assert verify_api_res.json()["is_valid"] is True

    # 4. Admin simulates restore via API -> 200 OK
    sim_api_res = client.post(f"/api/v1/backups/{latest_file}/simulate-restore", headers=admin_headers)
    assert sim_api_res.status_code == 200
    assert sim_api_res.json()["success"] is True


# ==============================================================================
# 12. Secure File Storage & Path Traversal Defense Tests
# ==============================================================================
def test_secure_storage_upload_and_traversal_defense():
    import io
    from app.services.storage_service import storage_service

    admin_token = get_admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Successful upload of valid document (PDF)
    fake_pdf = io.BytesIO(b"%PDF-1.4 test document content for school erp")
    files = {"file": ("student_admission_doc.pdf", fake_pdf, "application/pdf")}
    data = {"category": "admission_docs"}

    res = client.post("/api/v1/storage/upload", headers=headers, files=files, data=data)
    assert res.status_code == 201
    file_info = res.json()
    assert file_info["category"] == "admission_docs"
    assert file_info["mime_type"] == "application/pdf"
    assert "relative_url" in file_info

    rel_url = file_info["relative_url"]

    # 2. Retrieve the file with authenticated user -> 200 OK
    fetch_res = client.get(rel_url, headers=headers)
    assert fetch_res.status_code == 200
    assert fetch_res.headers.get("content-type") == "application/pdf"
    assert fetch_res.content.startswith(b"%PDF-1.4")

    # 3. Unauthenticated request -> 401 Unauthorized
    unauth_res = client.get(rel_url)
    assert unauth_res.status_code == 401

    # 4. Path traversal attempt -> rejected
    traversal_res = client.get("/api/v1/storage/../../school_erp.db", headers=headers)
    assert traversal_res.status_code in (400, 404)

    # 5. Unsupported file format -> 415 Unsupported Media Type
    fake_exe = io.BytesIO(b"MZ executable content")
    bad_files = {"file": ("malware.exe", fake_exe, "application/x-msdownload")}
    bad_res = client.post("/api/v1/storage/upload", headers=headers, files=bad_files, data=data)
    assert bad_res.status_code == 415


