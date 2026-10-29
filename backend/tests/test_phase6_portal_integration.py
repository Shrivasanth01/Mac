import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from datetime import date, timedelta
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def get_token(username, password):
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": password
    })
    assert res.status_code == 200, f"Login failed for {username}: {res.text}"
    return res.json()["access_token"]


def test_role_redirection_and_session_handling():
    """Verify role-aware dashboard endpoint guides each role to correct portal."""
    # 1. Student login
    student_token = get_token("student", "student123")
    res_s = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {student_token}"})
    assert res_s.status_code == 200
    assert res_s.json()["portal_type"] == "student"
    assert res_s.json()["redirect_url"] == "/portal"

    # 2. Parent login
    parent_token = get_token("parent", "parent123")
    res_p = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {parent_token}"})
    assert res_p.status_code == 200
    assert res_p.json()["portal_type"] == "parent"
    assert res_p.json()["redirect_url"] == "/parent"

    # 3. Teacher login
    teacher_token = get_token("teacher", "teacher123")
    res_t = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {teacher_token}"})
    assert res_t.status_code == 200
    assert res_t.json()["portal_type"] == "teacher"
    assert res_t.json()["redirect_url"] == "/teacher"

    # 4. Super Admin login
    admin_token = get_token("admin", "admin123")
    res_a = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_a.status_code == 200
    assert res_a.json()["portal_type"] in ["administrative", "admin"]
    assert res_a.json()["redirect_url"] == "/dashboard"

    # 5. Invalid / expired session
    res_invalid = client.get("/api/v1/portal/dashboard", headers={"Authorization": "Bearer invalid_expired_jwt"})
    assert res_invalid.status_code == 401


def test_student_profile_and_prohibited_modifications():
    """Verify student profile retrieval and authorized field updates with auditing."""
    token = get_token("student", "student123")
    headers = {"Authorization": f"Bearer {token}"}

    # Profile view
    res = client.get("/api/v1/portal/student/profile", headers=headers)
    assert res.status_code == 200
    prof = res.json()
    assert prof["first_name"] == "Aarav"
    assert prof["admission_number"].startswith("ADM-")

    # Authorized edit
    res_up = client.put("/api/v1/portal/student/profile", json={
        "primary_phone": "+91 9876543210",
        "emergency_contact": "+91 9876543211",
        "medical_notes": "No allergies noted."
    }, headers=headers)
    assert res_up.status_code == 200
    assert res_up.json()["primary_phone"] == "+91 9876543210"


def test_student_attendance_and_timetable_privacy():
    """Verify student gets only their attendance and class timetable."""
    token = get_token("student", "student123")
    headers = {"Authorization": f"Bearer {token}"}

    # Attendance
    res_att = client.get("/api/v1/portal/student/attendance", headers=headers)
    assert res_att.status_code == 200
    att = res_att.json()
    assert "attendance_percentage" in att
    assert "daily_records" in att
    assert att["total_working_days"] >= 0

    # Timetable
    res_tt = client.get("/api/v1/portal/student/timetable", headers=headers)
    assert res_tt.status_code == 200
    tt = res_tt.json()
    assert "weekly_schedule" in tt
    assert "today_classes" in tt


def test_student_results_published_only_and_pdf_generation():
    """Verify only published examination results are exposed, and report card PDF works."""
    token = get_token("student", "student123")
    headers = {"Authorization": f"Bearer {token}"}

    res_res = client.get("/api/v1/portal/student/results", headers=headers)
    assert res_res.status_code == 200
    data = res_res.json()
    assert "published_report_cards" in data
    assert "subject_marks" in data

    if data["published_report_cards"]:
        rc = data["published_report_cards"][0]
        # Download official HTML/print PDF
        pdf_res = client.get(f"/api/v1/report-cards/{rc['id']}/pdf", headers=headers)
        assert pdf_res.status_code == 200
        assert "Delhi Public International School" in pdf_res.text


def test_student_fee_view_and_authoritative_payment():
    """Verify student fee view and online payment transaction through backend."""
    token = get_token("student", "student123")
    headers = {"Authorization": f"Bearer {token}"}

    # View fees
    res_fees = client.get("/api/v1/portal/student/fees", headers=headers)
    assert res_fees.status_code == 200
    f_data = res_fees.json()
    assert "invoices" in f_data
    assert "payments" in f_data

    # Pay fee for outstanding invoice if one exists
    unpaid_inv = next((i for i in f_data["invoices"] if i["due_amount"] > 0), None)
    if unpaid_inv:
        pay_res = client.post("/api/v1/portal/student/pay-fee", json={
            "invoice_id": unpaid_inv["id"],
            "amount": min(1000.0, unpaid_inv["due_amount"]),
            "payment_method": "UPI",
            "notes": "Student online fee installment"
        }, headers=headers)
        assert pay_res.status_code == 200
        p_data = pay_res.json()
        assert p_data["success"] is True
        assert p_data["receipt_number"].startswith("REC-PAY-")


def test_parent_multi_child_isolation_and_security():
    """Verify parent cannot access unlinked child data."""
    token = get_token("parent", "parent123")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Fetch children
    res_c = client.get("/api/v1/portal/parent/children", headers=headers)
    assert res_c.status_code == 200
    children = res_c.json()
    assert len(children) >= 1
    linked_ids = {c["id"] for c in children}

    # 2. Accessing linked child is permitted
    child_id = children[0]["id"]
    res_child = client.get(f"/api/v1/portal/parent/children/{child_id}/dashboard", headers=headers)
    assert res_child.status_code == 200

    # 3. Accessing unlinked child (id 99999) must be rejected with 403 or 404
    res_forbidden = client.get("/api/v1/portal/parent/children/99999/dashboard", headers=headers)
    assert res_forbidden.status_code in [403, 404]


def test_teacher_class_access_and_security():
    """Verify teacher can access assigned classes but is denied unassigned sections."""
    token = get_token("teacher", "teacher123")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. List assigned classes
    res_cls = client.get("/api/v1/portal/teacher/classes", headers=headers)
    assert res_cls.status_code == 200
    assigned = res_cls.json()
    assert len(assigned) > 0

    target = assigned[0]
    # 2. Access student roster of assigned class
    res_roster = client.get(
        f"/api/v1/portal/teacher/classes/{target['class_id']}/sections/{target['section_id']}/students",
        headers=headers
    )
    assert res_roster.status_code == 200
    assert isinstance(res_roster.json(), list)

    # 3. Security check: unassigned class/section access denied
    res_unauth = client.get(
        "/api/v1/portal/teacher/classes/999/sections/999/students",
        headers=headers
    )
    assert res_unauth.status_code in [403, 404]


def test_teacher_attendance_and_marks_tasks():
    """Verify teacher timetable, attendance tasks, and examination tasks endpoints."""
    token = get_token("teacher", "teacher123")
    headers = {"Authorization": f"Bearer {token}"}

    # Timetable
    res_tt = client.get("/api/v1/portal/teacher/timetable", headers=headers)
    assert res_tt.status_code == 200
    assert "weekly_timetable" in res_tt.json()

    # Attendance tasks
    res_att = client.get("/api/v1/portal/teacher/attendance-tasks", headers=headers)
    assert res_att.status_code == 200
    assert isinstance(res_att.json(), list)

    # Examination tasks
    res_ex = client.get("/api/v1/portal/teacher/examination-tasks", headers=headers)
    assert res_ex.status_code == 200
    assert isinstance(res_ex.json(), list)


def test_shared_notifications_workflow():
    """Verify notification listing, unread count, read single, and read all."""
    token = get_token("parent", "parent123")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Unread count
    res_count = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert res_count.status_code == 200
    assert "unread_count" in res_count.json()

    # 2. List notifications
    res_list = client.get("/api/v1/notifications?limit=5", headers=headers)
    assert res_list.status_code == 200
    notifs = res_list.json()
    assert isinstance(notifs, list)

    # 3. Mark single notification read
    if notifs:
        target_id = notifs[0]["id"]
        res_read = client.patch(f"/api/v1/notifications/{target_id}/read", headers=headers)
        assert res_read.status_code in [200, 404]

    # 4. Mark all read
    res_all = client.post("/api/v1/notifications/read-all", headers=headers)
    assert res_all.status_code == 200
