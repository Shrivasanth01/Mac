import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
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

def test_list_classes():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/academics/classes", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 12
    class_names = [c["name"] for c in data]
    assert "Class 10" in class_names
    assert "Class 1" in class_names

def test_list_teachers():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/teachers", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 5
    designations = [t["designation"] for t in data]
    assert any("Mathematics" in d for d in designations)

def test_list_students():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/students", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 8
    first_names = [s["first_name"] for s in data]
    assert "Aarav" in first_names

def test_register_student():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    
    # Get a class id and academic year id
    classes = client.get("/api/v1/academics/classes", headers=headers).json()
    cls_id = classes[0]["id"]
    years = client.get("/api/v1/schools/academic-years", headers=headers).json()
    ay_id = years[0]["id"]

    new_stu_payload = {
        "first_name": "Rohan",
        "last_name": "Kapoor",
        "date_of_birth": "2012-08-15",
        "gender": "Male",
        "blood_group": "B+",
        "nationality": "Indian",
        "category": "General",
        "address": "B-42, Defence Colony, New Delhi",
        "city": "New Delhi",
        "state": "Delhi",
        "postal_code": "110024",
        "academic_year_id": ay_id,
        "class_id": cls_id,
        "admission_date": "2026-04-01",
        "status": "Active",
        "guardians": [
            {
                "first_name": "Manish",
                "last_name": "Kapoor",
                "relationship_type": "Father",
                "phone": "+91 9899001122",
                "email": "manish.kapoor@gmail.com",
                "occupation": "Chartered Accountant",
                "is_emergency_contact": True,
                "is_authorized_pickup": True
            }
        ]
    }
    res = client.post("/api/v1/students", json=new_stu_payload, headers=headers)
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["first_name"] == "Rohan"
    assert "STU" in data["student_id"]
    assert len(data["guardians"]) == 1

def test_admissions_pipeline():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/admissions?limit=100", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 7
    stages = [a["stage"] for a in data]
    valid_stages = {"Enquiry", "Applied", "Under Review", "Interview Scheduled", "Accepted", "Rejected", "Enrolled"}
    assert any(s in valid_stages for s in stages)

def test_admission_stage_progression():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    apps = client.get("/api/v1/admissions", headers=headers).json()
    app_id = apps[0]["id"]
    
    update_res = client.put(f"/api/v1/admissions/{app_id}/stage", json={
        "stage": "Interview Scheduled",
        "reviewer_remarks": "Eligible candidate for final round"
    }, headers=headers)
    assert update_res.status_code == 200
    assert update_res.json()["stage"] == "Interview Scheduled"
