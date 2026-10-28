import pytest
import os
import sys
import time
from datetime import date, timedelta
from fastapi.testclient import TestClient

# Ensure backend root is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app

client = TestClient(app)

@pytest.fixture
def admin_token():
    login_res = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": "admin@school.edu.in", "password": "admin123"}
    )
    assert login_res.status_code == 200
    return login_res.json()["access_token"]


@pytest.fixture
def teacher_token():
    login_res = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": "teacher@school.edu.in", "password": "teacher123"}
    )
    assert login_res.status_code == 200
    return login_res.json()["access_token"]


def test_examination_crud_and_date_validation(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Reject invalid date range (start_date > end_date)
    bad_payload = {
        "name": "Invalid Assessment 2026",
        "exam_type": "Unit Test",
        "start_date": "2026-11-20",
        "end_date": "2026-11-10",
        "description": "Invalid dates"
    }
    bad_res = client.post("/api/v1/examinations", json=bad_payload, headers=headers)
    assert bad_res.status_code == 400
    assert "start date cannot be after end date" in bad_res.json()["detail"].lower()

    # 2. Create valid examination
    unique_code = f"EXAM-P5-{int(time.time() * 1000) % 100000}"
    create_payload = {
        "name": f"Comprehensive Mid-Term Assessment {unique_code}",
        "exam_code": unique_code,
        "exam_type": "Midterm Examination",
        "start_date": "2026-11-10",
        "end_date": "2026-11-25",
        "marks_submission_deadline": "2026-11-28",
        "marks_published_date": "2026-11-30",
        "description": "Term 1 Summative Assessment"
    }
    create_res = client.post("/api/v1/examinations", json=create_payload, headers=headers)
    assert create_res.status_code == 201
    exam = create_res.json()
    assert exam["name"] == create_payload["name"]
    assert exam["exam_code"] == unique_code
    assert exam["status"] == "Draft"
    assert exam["is_published"] is False
    exam_id = exam["id"]

    # 3. Prevent duplicate exam code
    dup_res = client.post("/api/v1/examinations", json=create_payload, headers=headers)
    assert dup_res.status_code == 400
    assert "already exists" in dup_res.json()["detail"].lower()

    # 4. Update examination details
    update_res = client.put(
        f"/api/v1/examinations/{exam_id}",
        json={"description": "Updated assessment scope and instructions"},
        headers=headers
    )
    assert update_res.status_code == 200
    assert update_res.json()["description"] == "Updated assessment scope and instructions"

    # 5. Status lifecycle transition
    stat_res = client.patch(
        f"/api/v1/examinations/{exam_id}/status",
        json={"status": "Scheduled"},
        headers=headers
    )
    assert stat_res.status_code == 200
    assert stat_res.json()["status"] == "Scheduled"


def test_examination_subjects_and_component_validation(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Create test exam
    unique_code = f"SCHED-{int(time.time() * 1000) % 100000}"
    exam = client.post(
        "/api/v1/examinations",
        json={
            "name": f"Subject Test Exam {unique_code}",
            "exam_code": unique_code,
            "exam_type": "Unit Test",
            "start_date": "2026-12-01",
            "end_date": "2026-12-15"
        },
        headers=headers
    ).json()
    exam_id = exam["id"]

    # Get class & subjects
    classes = client.get("/api/v1/academics/classes", headers=headers).json()
    c10 = next(c for c in classes if "Class 10" in c["name"])
    subjects = client.get("/api/v1/subjects", headers=headers).json()
    math_sub = next((s for s in subjects if "Math" in s["name"]), subjects[0])

    # 1. Reject invalid time (start >= end)
    bad_time_res = client.post(
        f"/api/v1/examinations/{exam_id}/subjects",
        json={
            "class_id": c10["id"],
            "subject_id": math_sub["id"],
            "exam_date": "2026-12-05",
            "start_time": "11:00",
            "end_time": "10:00",
            "max_marks": 100.0,
            "pass_marks": 33.0
        },
        headers=headers
    )
    assert bad_time_res.status_code == 400
    assert "start time must precede end time" in bad_time_res.json()["detail"].lower()

    # 2. Reject pass_marks > max_marks
    bad_pass_res = client.post(
        f"/api/v1/examinations/{exam_id}/subjects",
        json={
            "class_id": c10["id"],
            "subject_id": math_sub["id"],
            "exam_date": "2026-12-05",
            "start_time": "09:00",
            "end_time": "12:00",
            "max_marks": 50.0,
            "pass_marks": 60.0,
            "room_number": f"Special Room {unique_code}"
        },
        headers=headers
    )
    assert bad_pass_res.status_code == 400
    assert "cannot exceed maximum marks" in bad_pass_res.json()["detail"].lower()

    # 3. Successfully schedule subject with theory (80), internal (20), total (100)
    sched_res = client.post(
        f"/api/v1/examinations/{exam_id}/subjects",
        json={
            "class_id": c10["id"],
            "subject_id": math_sub["id"],
            "exam_date": "2026-12-05",
            "start_time": "09:00",
            "end_time": "12:00",
            "max_theory_marks": 80.0,
            "max_practical_marks": 0.0,
            "max_internal_marks": 20.0,
            "max_marks": 100.0,
            "pass_marks": 33.0,
            "room_number": f"Auditorium {unique_code}",
            "is_compulsory": True
        },
        headers=headers
    )
    assert sched_res.status_code == 201
    sched = sched_res.json()
    assert sched["max_theory_marks"] == 80.0
    assert sched["max_internal_marks"] == 20.0
    assert sched["max_marks"] == 100.0

    # 4. Prevent duplicate subject schedule
    dup_sched = client.post(
        f"/api/v1/examinations/{exam_id}/subjects",
        json={
            "class_id": c10["id"],
            "subject_id": math_sub["id"],
            "exam_date": "2026-12-08",
            "start_time": "09:00",
            "end_time": "12:00",
            "max_marks": 100.0,
            "pass_marks": 33.0
        },
        headers=headers
    )
    assert dup_sched.status_code == 400
    assert "already scheduled" in dup_sched.json()["detail"].lower()


def test_schedule_conflicts_detection(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Query an existing scheduled session to test conflict detection
    schedules = client.get("/api/v1/examination-schedules", headers=headers).json()
    assert len(schedules) >= 1
    existing_sched = schedules[0]

    # 1. Test room conflict against existing scheduled session
    conflict_res = client.post(
        "/api/v1/examination-schedules/validate",
        json={
            "examination_id": existing_sched["examination_id"],
            "exam_date": existing_sched["exam_date"],
            "start_time": existing_sched["start_time"],
            "end_time": existing_sched["end_time"],
            "room_number": existing_sched["room_number"],
            "class_id": existing_sched["class_id"]
        },
        headers=headers
    )
    assert conflict_res.status_code == 200
    data = conflict_res.json()
    assert data["has_conflict"] is True
    assert len(data["conflicts"]) >= 1

    # 2. Non-conflicting room & time slot
    free_res = client.post(
        "/api/v1/examination-schedules/validate",
        json={
            "examination_id": existing_sched["examination_id"],
            "exam_date": "2027-04-20",
            "start_time": "14:00",
            "end_time": "17:00",
            "room_number": "Vacant Room 999",
            "class_id": existing_sched["class_id"]
        },
        headers=headers
    )
    assert free_res.status_code == 200
    assert free_res.json()["has_conflict"] is False


def test_student_eligibility_and_registration(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    exams = client.get("/api/v1/examinations", headers=headers).json()
    exam = next(e for e in exams if "Half-Yearly" in e["name"] or e["subject_count"] > 0)
    exam_id = exam["id"]

    # 1. Fetch eligible students
    elig_res = client.get(f"/api/v1/examinations/{exam_id}/eligible-students", headers=headers)
    assert elig_res.status_code == 200
    students = elig_res.json()
    assert len(students) >= 1
    
    target_student = students[0]
    assert "attendance_percentage" in target_student
    assert "is_eligible" in target_student

    # 2. Grant special exemption or update eligibility
    update_res = client.post(
        f"/api/v1/examinations/{exam_id}/register-students",
        json={
            "student_ids": [target_student["student_id"]],
            "is_eligible": True,
            "is_exempt": True,
            "ineligibility_reason": "Medical Exemption Approved by Principal"
        },
        headers=headers
    )
    assert update_res.status_code == 200
    assert update_res.json()["count"] == 1

    # Verify updated eligibility
    updated_list = client.get(f"/api/v1/examinations/{exam_id}/eligible-students", headers=headers).json()
    updated_st = next(s for s in updated_list if s["student_id"] == target_student["student_id"])
    assert updated_st["is_exempt"] is True
    assert updated_st["ineligibility_reason"] == "Medical Exemption Approved by Principal"


def test_marks_validation_and_bulk_save(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Get Date Sheet for exam with subjects
    exams = client.get("/api/v1/examinations", headers=headers).json()
    exam = next(e for e in exams if "Half-Yearly" in e["name"] or e["subject_count"] > 0)
    exam_id = exam["id"]
    date_sheet = client.get(f"/api/v1/examinations/{exam_id}/subjects", headers=headers).json()
    assert len(date_sheet) >= 1
    es_id = date_sheet[0]["id"]

    sheet = client.get(f"/api/v1/examinations/subjects/{es_id}/marks-sheet", headers=headers).json()
    assert len(sheet["records"]) >= 1
    student_id = sheet["records"][0]["student_id"]

    # 1. Reject negative marks
    neg_res = client.post(
        f"/api/v1/examinations/subjects/{es_id}/marks",
        json={"records": [{"student_id": student_id, "marks_obtained": -10.0}]},
        headers=headers
    )
    assert neg_res.status_code == 400
    assert "negative" in neg_res.json()["detail"].lower()

    # 2. Reject marks exceeding max_marks
    over_res = client.post(
        f"/api/v1/examinations/subjects/{es_id}/marks",
        json={"records": [{"student_id": student_id, "marks_obtained": 125.0}]},
        headers=headers
    )
    assert over_res.status_code == 400
    assert "exceeds" in over_res.json()["detail"].lower()

    # 3. Valid marks with theory (72), internal (18) = 90 total
    save_res = client.post(
        f"/api/v1/examinations/subjects/{es_id}/marks",
        json={
            "records": [
                {
                    "student_id": student_id,
                    "theory_marks": 72.0,
                    "internal_marks": 18.0,
                    "remarks": "Solid analytical rigor."
                }
            ],
            "submit_for_review": False
        },
        headers=headers
    )
    assert save_res.status_code == 200
    assert save_res.json()["count"] == 1

    # Verify calculated grade
    verify_sheet = client.get(f"/api/v1/examinations/subjects/{es_id}/marks-sheet", headers=headers).json()
    rec = next(r for r in verify_sheet["records"] if r["student_id"] == student_id)
    assert rec["marks_obtained"] == 90.0
    assert rec["grade"] == "A2"
    assert rec["grade_point"] == 9.0


def test_marks_review_and_approval_workflow(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    exams = client.get("/api/v1/examinations", headers=headers).json()
    exam = next(e for e in exams if "Half-Yearly" in e["name"] or e["subject_count"] > 0)
    date_sheet = client.get(f"/api/v1/examinations/{exam['id']}/subjects", headers=headers).json()
    es_id = date_sheet[0]["id"]

    # 1. Submit marks for review
    sub_res = client.post(
        "/api/v1/marks/submit",
        json={"exam_subject_id": es_id, "comments": "Completed grading for Section A."},
        headers=headers
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["count"] >= 1

    # 2. Return marks with reviewer remarks
    ret_res = client.post(
        f"/api/v1/marks/{es_id}/return",
        json={"reason": "Please re-verify roll numbers 12 and 14 practical marks."},
        headers=headers
    )
    assert ret_res.status_code == 200
    assert "returned for correction" in ret_res.json()["message"].lower()

    # Verify sheet status is 'Returned'
    sheet = client.get(f"/api/v1/examinations/subjects/{es_id}/marks-sheet", headers=headers).json()
    assert sheet["submission_status"] == "Returned"

    # 3. Approve marks
    appr_res = client.post(
        f"/api/v1/marks/{es_id}/approve",
        json={"comments": "All marks re-verified and approved by Exam Cell."},
        headers=headers
    )
    assert appr_res.status_code == 200
    assert "approved" in appr_res.json()["message"].lower()

    sheet_after = client.get(f"/api/v1/examinations/subjects/{es_id}/marks-sheet", headers=headers).json()
    assert sheet_after["submission_status"] == "Approved"


def test_configurable_grading_scales(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Reject overlapping rules
    bad_scale = {
        "name": "Invalid Overlapping Scale",
        "code": "OVERLAP_ERR",
        "scale_type": "Percentage",
        "rules": [
            {"grade": "A", "min_percentage": 70.0, "max_percentage": 100.0, "grade_point": 10.0},
            {"grade": "B", "min_percentage": 60.0, "max_percentage": 75.0, "grade_point": 8.0}
        ]
    }
    bad_res = client.post("/api/v1/grading-scales", json=bad_scale, headers=headers)
    assert bad_res.status_code == 400
    assert "overlapping" in bad_res.json()["detail"].lower()

    # 2. Create valid grading scale
    unique_code = f"HONORS_{int(time.time() * 1000) % 100000}"
    valid_scale = {
        "name": "IB Diploma Honors Scale",
        "code": unique_code,
        "scale_type": "Percentage",
        "description": "International Baccalaureate style criteria",
        "is_default": False,
        "rules": [
            {"grade": "7", "min_percentage": 85.0, "max_percentage": 100.0, "grade_point": 7.0, "is_distinction": True},
            {"grade": "6", "min_percentage": 70.0, "max_percentage": 84.99, "grade_point": 6.0, "is_distinction": True},
            {"grade": "5", "min_percentage": 55.0, "max_percentage": 69.99, "grade_point": 5.0, "is_distinction": False},
            {"grade": "4", "min_percentage": 40.0, "max_percentage": 54.99, "grade_point": 4.0, "is_distinction": False},
            {"grade": "3", "min_percentage": 0.0, "max_percentage": 39.99, "grade_point": 0.0, "is_passing": False}
        ]
    }
    create_res = client.post("/api/v1/grading-scales", json=valid_scale, headers=headers)
    assert create_res.status_code == 201
    data = create_res.json()
    assert data["name"] == valid_scale["name"]
    assert len(data["rules"]) == 5

    # 3. Retrieve list of grading scales
    list_res = client.get("/api/v1/grading-scales", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 2


def test_result_calculation_engine_and_ranking(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    exams = client.get("/api/v1/examinations", headers=headers).json()
    exam = next(e for e in exams if "Half-Yearly" in e["name"] or e["subject_count"] > 0)
    exam_id = exam["id"]

    classes = client.get("/api/v1/academics/classes", headers=headers).json()
    c10 = next(c for c in classes if "Class 10" in c["name"])
    sec_id = c10["sections"][0]["id"]

    # 1. Calculate Results
    calc_res = client.post(
        f"/api/v1/examinations/{exam_id}/calculate-results",
        json={
            "class_id": c10["id"],
            "section_id": sec_id,
            "teacher_remarks": "Shows consistent academic determination.",
            "principal_remarks": "Promoted with honors."
        },
        headers=headers
    )
    assert calc_res.status_code == 200
    assert calc_res.json()["count"] >= 1

    # 2. Query report cards
    cards_res = client.get(f"/api/v1/report-cards?examination_id={exam_id}&class_id={c10['id']}", headers=headers)
    assert cards_res.status_code == 200
    cards = cards_res.json()
    assert len(cards) >= 1

    # Verify class rank assignment
    ranks = [c["class_rank"] for c in cards if c["class_rank"] is not None]
    assert len(ranks) >= 1
    assert 1 in ranks


def test_result_correction_and_audit(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    exams = client.get("/api/v1/examinations", headers=headers).json()
    exam = next(e for e in exams if "Half-Yearly" in e["name"] or e["subject_count"] > 0)
    exam_id = exam["id"]
    cards = client.get(f"/api/v1/report-cards?examination_id={exam_id}", headers=headers).json()
    assert len(cards) >= 1
    card = cards[0]
    card_id = card["id"]

    # Get detailed marks for student
    marks = client.get(f"/api/v1/marks?examination_id={exam_id}&student_id={card['student_id']}", headers=headers).json()
    assert len(marks) >= 1
    target_mark = marks[0]

    # 1. Submit Correction Request
    req_res = client.post(
        f"/api/v1/results/{card_id}/request-correction",
        json={
            "mark_id": target_mark["id"],
            "new_marks": 98.0,
            "reason": "Re-evaluation of subjective Question 4 verified by HOD."
        },
        headers=headers
    )
    assert req_res.status_code == 200
    corr = req_res.json()
    assert corr["status"] == "Pending"
    assert corr["new_marks"] == 98.0
    corr_id = corr["id"]

    # 2. Approve correction
    appr_res = client.post(
        f"/api/v1/results/corrections/{corr_id}/approve",
        json={"action": "Approve", "comments": "Approved post-scrutiny."},
        headers=headers
    )
    assert appr_res.status_code == 200
    assert appr_res.json()["status"] == "Approved"


def test_printable_and_pdf_report_card(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    cards = client.get("/api/v1/report-cards", headers=headers).json()
    assert len(cards) >= 1
    target_rc_id = cards[0]["id"]

    pdf_res = client.get(f"/api/v1/report-cards/{target_rc_id}/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert "text/html" in pdf_res.headers["content-type"]
    body = pdf_res.text
    assert "Continuous & Comprehensive Evaluation" in body
    assert "Scholastic Subject" in body
    assert "Class Mentor Remarks" in body


def test_academic_performance_analytics(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    exams = client.get("/api/v1/examinations", headers=headers).json()
    exam = next(e for e in exams if "Half-Yearly" in e["name"] or e["subject_count"] > 0)
    exam_id = exam["id"]

    analytics_res = client.get(f"/api/v1/examinations/{exam_id}/analytics", headers=headers)
    assert analytics_res.status_code == 200
    data = analytics_res.json()
    assert data["total_assessed"] >= 1
    assert data["pass_percentage"] >= 0
    assert data["average_percentage"] >= 0
    assert "A1" in data["grade_distribution"]
    assert len(data["subject_averages"]) >= 1


def test_student_examination_results_endpoint(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    students = client.get("/api/v1/students", headers=headers).json()
    st_id = students[0]["id"]

    res = client.get(f"/api/v1/students/{st_id}/results", headers=headers)
    assert res.status_code == 200
    assert isinstance(res.json(), list)
