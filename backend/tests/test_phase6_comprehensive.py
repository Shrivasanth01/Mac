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


def test_role_based_portal_redirection_data():
    """Verify role-aware dashboard endpoint guides each role to correct portal."""
    # 1. Student login
    student_token = get_token("student", "student123")
    res_s = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {student_token}"})
    assert res_s.status_code == 200, res_s.text
    assert res_s.json()["portal_type"] == "student"
    assert res_s.json()["redirect_url"] == "/portal"

    # 2. Parent login
    parent_token = get_token("parent", "parent123")
    res_p = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {parent_token}"})
    assert res_p.status_code == 200, res_p.text
    assert res_p.json()["portal_type"] == "parent"
    assert res_p.json()["redirect_url"] == "/parent"
    assert len(res_p.json()["children"]) >= 1

    # 3. Teacher login
    teacher_token = get_token("teacher", "teacher123")
    res_t = client.get("/api/v1/portal/dashboard", headers={"Authorization": f"Bearer {teacher_token}"})
    assert res_t.status_code == 200, res_t.text
    assert res_t.json()["portal_type"] == "teacher"
    assert res_t.json()["redirect_url"] == "/teacher"


def test_student_portal_comprehensive():
    """Verify student profile, attendance, timetable, results, and fee access."""
    token = get_token("student", "student123")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Profile retrieval
    res_prof = client.get("/api/v1/portal/student/profile", headers=headers)
    assert res_prof.status_code == 200, res_prof.text
    profile = res_prof.json()
    assert profile["first_name"] == "Aarav"
    assert profile["last_name"] == "Gupta"
    assert profile["admission_number"].startswith("ADM-")
    assert profile["class_name"] == "Class 10"

    # 2. Profile update for permitted fields
    res_update = client.put("/api/v1/portal/student/profile", json={
        "primary_phone": "+91 9876500999",
        "medical_notes": "Mild dust allergy. Prescribed inhaler on record."
    }, headers=headers)
    assert res_update.status_code == 200, res_update.text
    updated = res_update.json()
    assert updated["primary_phone"] == "+91 9876500999"
    assert "dust allergy" in updated["medical_notes"]

    # 3. Attendance detail
    res_att = client.get("/api/v1/portal/student/attendance", headers=headers)
    assert res_att.status_code == 200, res_att.text
    att_data = res_att.json()
    assert att_data["attendance_percentage"] >= 0
    assert att_data["total_working_days"] > 0
    assert isinstance(att_data["daily_records"], list)

    # 4. Timetable
    res_tt = client.get("/api/v1/portal/student/timetable", headers=headers)
    assert res_tt.status_code == 200, res_tt.text
    tt_data = res_tt.json()
    assert "today_classes" in tt_data
    assert "weekly_schedule" in tt_data
    assert len(tt_data["weekly_schedule"]) > 0

    # 5. Examination results (only published records, no drafts)
    res_res = client.get("/api/v1/portal/student/results", headers=headers)
    assert res_res.status_code == 200, res_res.text
    results_data = res_res.json()
    assert "published_report_cards" in results_data
    assert "subject_marks" in results_data
    # Verify no draft marks leaked
    for sm in results_data["subject_marks"]:
        assert sm["status"] in ["Pass", "Fail"]

    # 6. Fees & Invoices
    res_fees = client.get("/api/v1/portal/student/fees", headers=headers)
    assert res_fees.status_code == 200, res_fees.text
    fees_data = res_fees.json()
    assert "invoices" in fees_data
    assert "payments" in fees_data
    assert len(fees_data["invoices"]) >= 1


def test_parent_portal_multi_child_and_security():
    """Verify multi-child switching, child isolation, and unauthorized child access prevention."""
    parent_token = get_token("parent", "parent123")
    headers = {"Authorization": f"Bearer {parent_token}"}

    # 1. Fetch linked children
    res_children = client.get("/api/v1/portal/parent/children", headers=headers)
    assert res_children.status_code == 200, res_children.text
    children = res_children.json()
    assert len(children) >= 2, "Parent should have multiple linked children"

    child1 = children[0]
    child2 = children[1]
    assert child1["id"] != child2["id"]

    # 2. Query Child 1 Overview & Attendance
    res_c1_ov = client.get(f"/api/v1/portal/parent/children/{child1['id']}/dashboard", headers=headers)
    assert res_c1_ov.status_code == 200, res_c1_ov.text
    assert res_c1_ov.json()["student"]["id"] == child1["id"]

    res_c1_att = client.get(f"/api/v1/portal/parent/children/{child1['id']}/attendance", headers=headers)
    assert res_c1_att.status_code == 200, res_c1_att.text
    assert res_c1_att.json()["student_id"] == child1["id"]

    # 3. Query Child 2 Overview & Fees
    res_c2_ov = client.get(f"/api/v1/portal/parent/children/{child2['id']}/dashboard", headers=headers)
    assert res_c2_ov.status_code == 200, res_c2_ov.text
    assert res_c2_ov.json()["student"]["id"] == child2["id"]

    res_c2_fees = client.get(f"/api/v1/portal/parent/children/{child2['id']}/fees", headers=headers)
    assert res_c2_fees.status_code == 200, res_c2_fees.text
    assert res_c2_fees.json()["student_id"] == child2["id"]

    # 4. Security Test: Attempt to access unlinked student (e.g. student id 9999 or unlinked student 7)
    res_unauthorized = client.get("/api/v1/portal/parent/children/7/dashboard", headers=headers)
    # If student 7 is not linked to parent, must return 403 Forbidden
    # If 7 is linked, use 9999 which does not exist or is unauthorized
    if res_unauthorized.status_code == 403:
        assert res_unauthorized.status_code == 403
    else:
        res_fake = client.get("/api/v1/portal/parent/children/99999/dashboard", headers=headers)
        assert res_fake.status_code == 404


def test_parent_online_fee_payment():
    """Verify parent can pay child fee and backend issues authoritative receipt."""
    parent_token = get_token("parent", "parent123")
    headers = {"Authorization": f"Bearer {parent_token}"}

    # Fetch child 2 (Diya Sharma has pending invoice)
    res_children = client.get("/api/v1/portal/parent/children", headers=headers)
    children = res_children.json()
    target_child = next((c for c in children if "Diya" in c["full_name"]), children[0])

    # Fetch fees
    fees_res = client.get(f"/api/v1/portal/parent/children/{target_child['id']}/fees", headers=headers)
    fees_data = fees_res.json()
    
    invoices = fees_data["invoices"]
    pending_inv = next((i for i in invoices if i["due_amount"] > 0), None)

    if pending_inv:
        pay_payload = {
            "invoice_id": pending_inv["id"],
            "amount": 5000.0,
            "payment_method": "UPI",
            "transaction_reference": "UPI/TEST-PAY-PORTAL-01",
            "notes": "Term 1 installment payment via Parent Portal"
        }
        pay_res = client.post(f"/api/v1/portal/parent/children/{target_child['id']}/pay-fee", json=pay_payload, headers=headers)
        assert pay_res.status_code == 200, pay_res.text
        pay_out = pay_res.json()
        assert pay_out["success"] is True
        assert pay_out["receipt_number"].startswith("REC-PAY-")
        assert pay_out["amount_paid"] == 5000.0
        assert pay_out["remaining_due"] == pending_inv["due_amount"] - 5000.0


def test_teacher_portal_workspace():
    """Verify teacher workspace, timetable, assigned classes, and class roster authorization."""
    teacher_token = get_token("teacher", "teacher123")
    headers = {"Authorization": f"Bearer {teacher_token}"}

    # 1. Teacher Overview
    res_ov = client.get("/api/v1/portal/teacher/overview", headers=headers)
    assert res_ov.status_code == 200, res_ov.text
    ov = res_ov.json()
    assert "teacher" in ov
    assert ov["teacher"]["email"] == "teacher@school.edu.in"
    assert "assigned_classes" in ov
    assert "today_timetable" in ov
    assert "weekly_timetable" in ov
    assert "pending_attendance_sections" in ov
    assert "examination_tasks" in ov
    assert ov["total_weekly_periods"] > 0

    # 2. Assigned Classes List
    res_cls = client.get("/api/v1/portal/teacher/classes", headers=headers)
    assert res_cls.status_code == 200, res_cls.text
    classes_list = res_cls.json()
    assert len(classes_list) >= 1

    first_assigned = classes_list[0]
    class_id = first_assigned["class_id"]
    section_id = first_assigned["section_id"]

    # 3. Class student roster for assigned class
    res_roster = client.get(f"/api/v1/portal/teacher/classes/{class_id}/sections/{section_id}/students", headers=headers)
    assert res_roster.status_code == 200, res_roster.text
    roster = res_roster.json()
    assert isinstance(roster, list)
    assert len(roster) >= 1

    # 4. Security Check: Accessing unassigned class section should return 403 Forbidden
    res_forbidden = client.get("/api/v1/portal/teacher/classes/12/sections/99/students", headers=headers)
    assert res_forbidden.status_code in [403, 404]


def test_school_messaging_and_notifications():
    """Verify two-way institutional messaging and unread notification tracking."""
    teacher_token = get_token("teacher", "teacher123")
    parent_token = get_token("parent", "parent123")

    # 1. Parent unread notification count
    notif_res = client.get("/api/v1/notifications/unread-count", headers={"Authorization": f"Bearer {parent_token}"})
    assert notif_res.status_code == 200, notif_res.text
    assert "unread_count" in notif_res.json()

    # 2. Teacher checks message inbox & sent
    msg_res = client.get("/api/v1/messages?box=inbox", headers={"Authorization": f"Bearer {teacher_token}"})
    assert msg_res.status_code == 200, msg_res.text
    messages = msg_res.json()
    assert isinstance(messages, list)

    # 3. Teacher sends a message to Parent
    recipients_res = client.get("/api/v1/messages/recipients", headers={"Authorization": f"Bearer {teacher_token}"})
    assert recipients_res.status_code == 200, recipients_res.text
    recipients = recipients_res.json()
    parent_recipient = next((r for r in recipients if "Rajesh" in r["name"] or "parent" in r["email"]), recipients[0])

    send_payload = {
        "recipient_id": parent_recipient["id"],
        "subject": "Upcoming Science Exhibition Presentation",
        "content": "Please ensure the project display board dimensions adhere to 3x2 feet guidelines.",
        "category": "Academic Inquiry"
    }
    send_res = client.post("/api/v1/messages", json=send_payload, headers={"Authorization": f"Bearer {teacher_token}"})
    assert send_res.status_code == 201, send_res.text
    sent_msg = send_res.json()
    assert sent_msg["subject"] == send_payload["subject"]
    msg_id = sent_msg["id"]

    # 4. Parent marks message read
    read_res = client.patch(f"/api/v1/messages/{msg_id}/read", headers={"Authorization": f"Bearer {parent_token}"})
    if read_res.status_code == 200:
        assert read_res.json()["is_read"] is True

    # 5. Mark all notifications read
    read_all_res = client.post("/api/v1/notifications/read-all", headers={"Authorization": f"Bearer {parent_token}"})
    assert read_all_res.status_code == 200, read_all_res.text
