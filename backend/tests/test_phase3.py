import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from datetime import date
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def get_auth_token():
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    assert res.status_code == 200
    return res.json()["access_token"]

def test_list_subjects():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/subjects", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 8
    names = [s["name"] for s in data]
    assert "Mathematics" in names
    assert "Physics" in names

def test_create_subject():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    new_sub = {
        "name": "Robotics & AI",
        "code": "SUB-ROB-01",
        "type": "Theory + Practical",
        "category": "Vocational",
        "department": "Computer Science",
        "credit_hours": 4
    }
    res = client.post("/api/v1/subjects", json=new_sub, headers=headers)
    assert res.status_code in [201, 400] # 201 or already created
    if res.status_code == 201:
        assert res.json()["name"] == "Robotics & AI"

def test_list_timetable_periods():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/timetable/periods", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 8
    p_names = [p["name"] for p in data]
    assert "Morning Assembly" in p_names
    assert "Period 1" in p_names

def test_timetable_grid_and_clash_detection():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Get Class 10 Section A
    classes = client.get("/api/v1/academics/classes", headers=headers).json()
    c10 = next(c for c in classes if c["name"] == "Class 10")
    sec_a = c10["sections"][0]
    sec_b = c10["sections"][1]

    grid_res = client.get(f"/api/v1/timetable/grid?section_id={sec_a['id']}", headers=headers)
    assert grid_res.status_code == 200
    grid_data = grid_res.json()
    assert "Monday" in grid_data["schedule"]

    # 2. Test Clash Detection:
    # Anita Singh (Teacher 1) teaches in Section A on Monday Period 1
    # Attempting to assign Anita Singh to Section B at the same Monday Period 1 must raise HTTP 400
    periods = client.get("/api/v1/timetable/periods", headers=headers).json()
    p1 = next(p for p in periods if p["name"] == "Period 1")
    teachers = client.get("/api/v1/teachers", headers=headers).json()
    anita = next(t for t in teachers if "Anita" in t["first_name"])
    subjects = client.get("/api/v1/subjects", headers=headers).json()
    math = next(s for s in subjects if "Mathematics" in s["name"])
    years = client.get("/api/v1/schools/academic-years", headers=headers).json()

    clash_payload = {
        "academic_year_id": years[0]["id"],
        "class_id": c10["id"],
        "section_id": sec_b["id"], # different section!
        "day_of_week": "Monday",
        "period_id": p1["id"],
        "subject_id": math["id"],
        "teacher_id": anita["id"], # same teacher!
        "room_number": "Room 102"
    }
    clash_res = client.post("/api/v1/timetable/entries", json=clash_payload, headers=headers)
    assert clash_res.status_code == 400
    assert "Clash" in clash_res.json()["detail"]

def test_attendance_sheet_and_bulk_save():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    classes = client.get("/api/v1/academics/classes", headers=headers).json()
    c10 = next(c for c in classes if c["name"] == "Class 10")
    sec_a = c10["sections"][0]

    today_str = str(date.today())
    res = client.get(f"/api/v1/attendance/students?class_id={c10['id']}&section_id={sec_a['id']}&target_date={today_str}", headers=headers)
    assert res.status_code == 200
    sheet = res.json()
    assert sheet["class_name"] == "Class 10"
    assert len(sheet["records"]) > 0

    # Test Bulk Attendance marking
    first_student_id = sheet["records"][0]["student_id"]
    bulk_payload = {
        "class_id": c10["id"],
        "section_id": sec_a["id"],
        "date": today_str,
        "records": [
            {"student_id": first_student_id, "status": "Present", "remarks": "On time"}
        ]
    }
    save_res = client.post("/api/v1/attendance/students/bulk", json=bulk_payload, headers=headers)
    assert save_res.status_code == 200
    assert "successfully recorded" in save_res.json()["message"]
