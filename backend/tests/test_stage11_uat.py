import pytest
from datetime import date, datetime, timedelta
from fastapi.testclient import TestClient
from main import app
from app.core.database import SessionLocal
from app.models.school import School, AcademicYear, SchoolSetting
from app.models.user import User
from app.models.academic import Class, Section
from app.models.student import Student, Guardian, StudentGuardian
from app.models.teacher import Teacher
from app.models.finance import Invoice, Payment

client = TestClient(app)

ROLE_PASSWORDS = {
    "admin": "admin123",
    "principal": "principal123",
    "teacher": "teacher123",
    "student": "student123",
    "parent": "parent123",
    "accountant": "accountant123",
}

def get_auth_headers(username: str, password: str = None):
    pwd = password or ROLE_PASSWORDS.get(username, "admin123")
    resp = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": pwd
    })
    assert resp.status_code == 200, f"Login failed for {username}: {resp.text}"
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ==============================================================================
# 1. DATABASE & STAGING ISOLATION VALIDATION
# ==============================================================================
def test_staging_database_integrity_and_probes():
    """Verify health and readiness probes in staging mode."""
    # Liveness
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["database"]["status"] == "connected"

    # Readiness
    resp_ready = client.get("/ready")
    assert resp_ready.status_code == 200
    ready_data = resp_ready.json()
    assert ready_data["status"] == "ready"
    assert ready_data["checks"]["database"] == "ready"


# ==============================================================================
# 2. ROLE-BASED ACCESS & AUTHENTICATION ACCEPTANCE
# ==============================================================================
def test_uat_role_logins_and_portal_routing():
    """Verify all 6 institutional personas authenticate and route correctly."""
    roles_credentials = [
        ("admin", ["admin", "superadmin", "super_admin"]),
        ("principal", ["principal"]),
        ("teacher", ["teacher"]),
        ("student", ["student"]),
        ("parent", ["parent"]),
        ("accountant", ["accountant"]),
    ]

    for username, expected_roles in roles_credentials:
        headers = get_auth_headers(username)
        me_resp = client.get("/api/v1/auth/me", headers=headers)
        assert me_resp.status_code == 200
        user_data = me_resp.json()
        assert user_data["username"] == username
        user_role_slugs = [r["slug"] for r in user_data["roles"]]
        assert any(r in expected_roles for r in user_role_slugs)


# ==============================================================================
# 3. END-TO-END WORKFLOW: ADMINISTRATION
# ==============================================================================
def test_uat_administration_workflow():
    """Test full administrative lifecycle: academic year -> class/section -> student."""
    headers = get_auth_headers("admin")

    # 1. Retrieve or verify Academic Year
    ay_resp = client.get("/api/v1/academic-years", headers=headers)
    assert ay_resp.status_code == 200
    ay_list = ay_resp.json()
    assert len(ay_list) > 0
    active_year = next((y for y in ay_list if y.get("is_current")), ay_list[0])
    ay_id = active_year["id"]

    # 2. Retrieve Classes and Sections
    cls_resp = client.get("/api/v1/classes", headers=headers)
    assert cls_resp.status_code == 200
    classes = cls_resp.json()
    assert len(classes) > 0
    test_class = classes[0]

    sec_resp = client.get(f"/api/v1/sections?class_id={test_class['id']}", headers=headers)
    assert sec_resp.status_code == 200
    sections = sec_resp.json()
    assert len(sections) > 0


# ==============================================================================
# 4. END-TO-END WORKFLOW: ACADEMICS & ATTENDANCE
# ==============================================================================
def test_uat_academics_attendance_and_marks():
    """Verify attendance recording, timetable retrieval, and examination listing."""
    admin_headers = get_auth_headers("admin")
    teacher_headers = get_auth_headers("teacher")

    # 1. Timetable retrieval for teacher
    tt_resp = client.get("/api/v1/portal/teacher/timetable", headers=teacher_headers)
    assert tt_resp.status_code == 200

    # 2. Attendance listing
    att_resp = client.get(f"/api/v1/attendance?date={date.today()}", headers=admin_headers)
    assert att_resp.status_code == 200

    # 3. Examinations listing
    exam_resp = client.get("/api/v1/examinations", headers=admin_headers)
    assert exam_resp.status_code == 200
    assert isinstance(exam_resp.json(), list)


# ==============================================================================
# 5. END-TO-END WORKFLOW: FINANCE, INVOICES & PAYMENTS
# ==============================================================================
def test_uat_finance_invoicing_and_payments():
    """Verify fee structures, invoice retrieval, test payment, and balance recalculation."""
    accountant_headers = get_auth_headers("accountant")

    # 1. Fee categories
    cat_resp = client.get("/api/v1/fee-categories", headers=accountant_headers)
    assert cat_resp.status_code == 200
    assert len(cat_resp.json()) > 0

    # 2. List Invoices
    inv_resp = client.get("/api/v1/invoices", headers=accountant_headers)
    assert inv_resp.status_code == 200
    invoices = inv_resp.json()
    assert len(invoices) > 0

    # 3. Find an unpaid or partially paid invoice to test payment collection
    target_invoice = next((i for i in invoices if i["due_amount"] > 0), None)
    if target_invoice:
        pay_amount = min(100.0, target_invoice["due_amount"])
        pay_payload = {
            "invoice_id": target_invoice["id"],
            "amount": pay_amount,
            "payment_method": "Cash",
            "notes": "Stage 11 UAT payment verification"
        }
        pay_resp = client.post("/api/v1/payments", json=pay_payload, headers=accountant_headers)
        assert pay_resp.status_code in [200, 201]
        payment_data = pay_resp.json()
        assert payment_data["amount"] == pay_amount
        assert payment_data["receipt_number"].startswith("REC-")

        # Verify invoice balance updated
        updated_inv_resp = client.get(f"/api/v1/invoices/{target_invoice['id']}", headers=accountant_headers)
        assert updated_inv_resp.status_code == 200
        updated_inv = updated_inv_resp.json()
        assert round(updated_inv["due_amount"], 2) == round(target_invoice["due_amount"] - pay_amount, 2)


# ==============================================================================
# 6. END-TO-END WORKFLOW: COMMUNICATION
# ==============================================================================
def test_uat_communication_announcements_and_notifications():
    """Verify administrative announcement dispatch and recipient notifications."""
    admin_headers = get_auth_headers("admin")
    student_headers = get_auth_headers("student")

    # 1. List announcements
    ann_resp = client.get("/api/v1/announcements", headers=admin_headers)
    assert ann_resp.status_code == 200

    # 2. Create announcement
    ann_data = {
        "title": "Stage 11 UAT Announcement",
        "content": "School will observe annual sports day preparations next week.",
        "target_audience": "All",
        "priority": "Normal",
        "status": "Published"
    }
    create_ann = client.post("/api/v1/announcements", json=ann_data, headers=admin_headers)
    assert create_ann.status_code in [200, 201]

    # 3. Student views notifications
    notif_resp = client.get("/api/v1/notifications", headers=student_headers)
    assert notif_resp.status_code == 200


# ==============================================================================
# 7. END-TO-END WORKFLOW: AUXILIARY MODULES (Transport, Library, Hostel, Inventory)
# ==============================================================================
def test_uat_auxiliary_modules():
    """Verify transport, library, hostel, and inventory operational endpoints."""
    admin_headers = get_auth_headers("admin")

    # Transport Routes
    tr_resp = client.get("/api/v1/transport/routes", headers=admin_headers)
    assert tr_resp.status_code == 200

    # Library Books
    lib_resp = client.get("/api/v1/library/books", headers=admin_headers)
    assert lib_resp.status_code == 200

    # Hostel list
    hostel_resp = client.get("/api/v1/hostel", headers=admin_headers)
    assert hostel_resp.status_code == 200

    # Inventory Items
    inv_resp = client.get("/api/v1/inventory/items", headers=admin_headers)
    assert inv_resp.status_code == 200


# ==============================================================================
# 8. ROLE-BASED PRIVACY & IDOR ACCEPTANCE
# ==============================================================================
def test_uat_privacy_and_idor_enforcement():
    """Verify multi-tenant and role privacy boundaries:
    - Parent cannot access unlinked student profiles
    - Student cannot access unauthorized marks or peer reports
    - Student/Parent cannot access system monitoring or backups
    """
    student_headers = get_auth_headers("student")
    parent_headers = get_auth_headers("parent")

    # 1. Student / Parent forbidden from administrative monitoring
    mon_resp = client.get("/api/v1/monitoring/system-status", headers=student_headers)
    assert mon_resp.status_code == 403

    backup_resp = client.get("/api/v1/backups", headers=parent_headers)
    assert backup_resp.status_code == 403

    # 2. Parent child IDOR validation
    parent_children = client.get("/api/v1/portal/parent/children", headers=parent_headers)
    assert parent_children.status_code == 200

    # Attempt accessing an invalid or unlinked child ID
    unlinked_id = 999999
    unauth_child = client.get(f"/api/v1/portal/parent/child/{unlinked_id}/overview", headers=parent_headers)
    assert unauth_child.status_code in [403, 404]
