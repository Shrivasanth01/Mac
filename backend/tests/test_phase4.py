import pytest
import os
import sys
from fastapi.testclient import TestClient

# Ensure backend root is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app

client = TestClient(app)

@pytest.fixture
def auth_token():
    login_res = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": "admin@school.edu.in", "password": "admin123"}
    )
    assert login_res.status_code == 200
    return login_res.json()["access_token"]


def test_list_examinations(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    res = client.get("/api/v1/examinations", headers=headers)
    assert res.status_code == 200
    exams = res.json()
    assert len(exams) >= 1
    half_yearly = next((e for e in exams if "Half-Yearly" in e["name"]), None)
    assert half_yearly is not None
    assert half_yearly["subject_count"] >= 5


def test_create_examination(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    payload = {
        "name": "Pre-Board Examination 2026-27",
        "exam_type": "Final",
        "start_date": "2027-01-10",
        "end_date": "2027-01-25",
        "description": "Pre-Board Comprehensive Mock Examination"
    }
    res = client.post("/api/v1/examinations", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == payload["name"]
    assert data["exam_type"] == "Final"


def test_exam_date_sheet_and_scheduling(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    exams_res = client.get("/api/v1/examinations", headers=headers)
    exam = next(e for e in exams_res.json() if "Half-Yearly" in e["name"])
    exam_id = exam["id"]

    # Get Date Sheet
    sheet_res = client.get(f"/api/v1/examinations/{exam_id}/date-sheet", headers=headers)
    assert sheet_res.status_code == 200
    date_sheet = sheet_res.json()
    assert len(date_sheet) >= 1
    assert date_sheet[0]["max_marks"] == 100.0
    assert date_sheet[0]["pass_marks"] == 33.0


def test_marks_sheet_and_bulk_save(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    exams_res = client.get("/api/v1/examinations", headers=headers)
    exam = next(e for e in exams_res.json() if "Half-Yearly" in e["name"])
    exam_id = exam["id"]
    date_sheet = client.get(f"/api/v1/examinations/{exam_id}/date-sheet", headers=headers).json()
    exam_subject_id = date_sheet[0]["id"]

    # Load marks sheet
    sheet_res = client.get(f"/api/v1/examinations/subjects/{exam_subject_id}/marks-sheet", headers=headers)
    assert sheet_res.status_code == 200
    sheet = sheet_res.json()
    assert len(sheet["records"]) >= 1

    # Bulk Save Marks
    student_id = sheet["records"][0]["student_id"]
    save_payload = {
        "records": [
            {
                "student_id": student_id,
                "marks_obtained": 96.0,
                "is_absent": False,
                "remarks": "Exceptional mathematical analysis."
            }
        ]
    }
    save_res = client.post(
        f"/api/v1/examinations/subjects/{exam_subject_id}/marks",
        json=save_payload,
        headers=headers
    )
    assert save_res.status_code == 200
    assert save_res.json()["count"] >= 1

    # Verify auto calculated grade
    verify_sheet = client.get(f"/api/v1/examinations/subjects/{exam_subject_id}/marks-sheet", headers=headers).json()
    rec = next(r for r in verify_sheet["records"] if r["student_id"] == student_id)
    assert rec["marks_obtained"] == 96.0
    assert rec["grade"] == "A1"
    assert rec["grade_point"] == 10.0


def test_report_card_generation_and_details(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    exams_res = client.get("/api/v1/examinations", headers=headers)
    exam = next(e for e in exams_res.json() if "Half-Yearly" in e["name"])
    exam_id = exam["id"]

    # Get classes to find Class 10
    classes = client.get("/api/v1/academics/classes", headers=headers).json()
    c10 = next(c for c in classes if "Class 10" in c["name"])
    sec_id = c10["sections"][0]["id"]

    # Generate Report Cards
    gen_res = client.post(
        f"/api/v1/examinations/{exam_id}/generate-report-cards",
        json={
            "class_id": c10["id"],
            "section_id": sec_id,
            "teacher_remarks": "Outstanding academic performance and exemplary discipline.",
            "principal_remarks": "Promoted with Highest Honors."
        },
        headers=headers
    )
    assert gen_res.status_code == 200
    assert gen_res.json()["count"] >= 1

    # List report cards
    rc_list_res = client.get(f"/api/v1/examinations/{exam_id}/report-cards?section_id={sec_id}", headers=headers)
    assert rc_list_res.status_code == 200
    cards = rc_list_res.json()
    assert len(cards) >= 1
    
    # Detailed view of first report card
    first_rc_id = cards[0]["id"]
    detail_res = client.get(f"/api/v1/examinations/report-cards/{first_rc_id}", headers=headers)
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["student_name"] is not None
    assert detail["percentage"] > 0
    assert detail["overall_grade"] in ["A1", "A2", "B1", "B2", "C1", "C2", "D"]
    assert detail["promotion_status"] == "Promoted"
    assert len(detail["subjects"]) >= 1


def test_publish_examination(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    exams_res = client.get("/api/v1/examinations", headers=headers)
    exam_id = exams_res.json()[0]["id"]

    pub_res = client.put(f"/api/v1/examinations/{exam_id}/publish", headers=headers)
    assert pub_res.status_code == 200
    assert "successfully published" in pub_res.json()["message"]
