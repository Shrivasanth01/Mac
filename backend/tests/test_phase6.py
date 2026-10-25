import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from datetime import date, timedelta
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def get_auth_token():
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_list_announcements():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/v1/communication/announcements", headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert isinstance(data, list)
    assert len(data) >= 4
    
    titles = [a["title"] for a in data]
    assert any("Sports Day" in t for t in titles)
    assert any("Mid-Term Examination" in t for t in titles)


def test_create_announcement():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "title": "Inter-House Debate Championship 2026",
        "content": "Topic: Impact of Artificial Intelligence in Modern Education. Preliminary rounds this Friday.",
        "category": "Academic",
        "priority": "Important",
        "target_audience": "Students",
        "published_date": str(date.today()),
    }
    res = client.post("/api/v1/communication/announcements", json=payload, headers=headers)
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["title"] == payload["title"]
    assert data["target_audience"] == "Students"
    assert data["is_published"] is True


def test_list_and_read_notifications():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/v1/communication/notifications", headers=headers)
    assert res.status_code == 200, res.text
    notifs = res.json()
    assert isinstance(notifs, list)
    assert len(notifs) >= 1

    first_notif = notifs[0]
    notif_id = first_notif["id"]

    # Mark as read
    res_read = client.put(f"/api/v1/communication/notifications/{notif_id}/read", headers=headers)
    assert res_read.status_code == 200, res_read.text
    data = res_read.json()
    assert data["is_read"] is True
    assert data["read_at"] is not None


def test_broadcast_notifications():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(
        "/api/v1/communication/notifications/broadcast",
        params={
            "title": "Severe Weather Advisory",
            "message": "Due to dense fog advisory, morning school bus timings are delayed by 30 minutes tomorrow.",
            "notification_type": "Emergency",
            "audience_role": "all"
        },
        headers=headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["count"] > 0


def test_list_homework():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/v1/communication/homework", headers=headers)
    assert res.status_code == 200, res.text
    homeworks = res.json()
    assert isinstance(homeworks, list)
    assert len(homeworks) >= 3

    titles = [h["title"] for h in homeworks]
    assert any("Quadratic Equations" in t for t in titles)
    assert any("Ray Optics" in t for t in titles)


def test_create_and_submit_homework():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Get Class 10 and a subject
    classes_res = client.get("/api/v1/academics/classes", headers=headers)
    class_10 = next(c for c in classes_res.json() if "10" in c["name"])
    
    subjects_res = client.get("/api/v1/subjects", headers=headers)
    subject = subjects_res.json()[0]

    # 1. Create Homework
    hw_payload = {
        "class_id": class_10["id"],
        "subject_id": subject["id"],
        "title": "History: The Nationalist Movement in Indo-China",
        "description": "Answer review questions 1-5 from Chapter 2 in notebooks.",
        "due_date": str(date.today() + timedelta(days=5)),
        "max_marks": 20
    }
    hw_res = client.post("/api/v1/communication/homework", json=hw_payload, headers=headers)
    assert hw_res.status_code == 201, hw_res.text
    hw_data = hw_res.json()
    hw_id = hw_data["id"]

    # 2. Submit Homework for student
    students_res = client.get("/api/v1/students", headers=headers)
    student = students_res.json()[0]

    sub_payload = {
        "homework_id": hw_id,
        "student_id": student["id"],
        "submission_text": "Completed the 5 questions with chronological dates and primary references.",
        "attachment_url": "https://storage.school.edu.in/submissions/hw_history_01.pdf"
    }
    sub_res = client.post("/api/v1/communication/homework/submit", json=sub_payload, headers=headers)
    assert sub_res.status_code == 200, sub_res.text
    sub_data = sub_res.json()
    assert sub_data["status"] in ["Submitted", "Late"]
    assert sub_data["student_id"] == student["id"]


def test_parent_portal_children_and_overview():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Query Parent Children
    res = client.get("/api/v1/portals/parent/children", headers=headers)
    assert res.status_code == 200, res.text
    children = res.json()
    assert isinstance(children, list)
    assert len(children) >= 1

    first_child = children[0]
    child_id = first_child["id"]

    # 2. Query Child Overview
    overview_res = client.get(f"/api/v1/portals/parent/child/{child_id}/overview", headers=headers)
    assert overview_res.status_code == 200, overview_res.text
    ov = overview_res.json()
    assert "student" in ov
    assert "attendance_percentage" in ov
    assert "pending_fee_balance" in ov
    assert "recent_homework" in ov
    assert "upcoming_exams" in ov
    assert "published_report_cards" in ov
    assert ov["student"]["id"] == child_id


def test_student_portal_overview():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/v1/portals/student/overview", headers=headers)
    assert res.status_code == 200, res.text
    ov = res.json()
    assert "student" in ov
    assert "attendance_percentage" in ov
    assert "recent_homework" in ov
    assert "recent_announcements" in ov
    assert len(ov["recent_announcements"]) >= 1
