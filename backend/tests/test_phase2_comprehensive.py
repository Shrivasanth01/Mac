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
    assert res.status_code == 200, res.text
    return res.json()["access_token"]

# -------------------------------------------------------------
# 1. ACADEMIC YEARS TESTS
# -------------------------------------------------------------
def test_academic_year_lifecycle():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 1.1 List academic years
    res = client.get("/api/v1/academic-years", headers=headers)
    assert res.status_code == 200
    initial_years = res.json()
    assert len(initial_years) >= 1

    # 1.2 Invalid date validation: start_date >= end_date must return 400
    invalid_payload = {
        "name": "2029-2030 Invalid",
        "start_date": "2030-05-01",
        "end_date": "2029-04-30",
        "is_current": False
    }
    res = client.post("/api/v1/academic-years", json=invalid_payload, headers=headers)
    assert res.status_code == 400
    assert "before end date" in res.json()["detail"].lower()

    # 1.3 Create valid academic year
    valid_payload = {
        "name": "2028-2029",
        "start_date": "2028-04-01",
        "end_date": "2029-03-31",
        "is_current": False,
        "description": "Future Session 2028-29"
    }
    res = client.post("/api/v1/academic-years", json=valid_payload, headers=headers)
    assert res.status_code == 201, res.text
    created_year = res.json()
    assert created_year["name"] == "2028-2029"
    year_id = created_year["id"]

    # 1.4 Activate academic year as current
    res = client.patch(f"/api/v1/academic-years/{year_id}/current", json={"is_current": True}, headers=headers)
    assert res.status_code == 200
    assert res.json()["is_current"] is True

    # Verify other years are no longer current
    res = client.get("/api/v1/academic-years", headers=headers)
    active_years = [y for y in res.json() if y["is_current"]]
    assert len(active_years) == 1
    assert active_years[0]["id"] == year_id

    # Reset 2026-2027 back as current
    first_year = [y for y in res.json() if "2026-2027" in y["name"]][0]
    client.patch(f"/api/v1/academic-years/{first_year['id']}/current", json={"is_current": True}, headers=headers)

    # 1.5 Update academic year status
    res = client.patch(f"/api/v1/academic-years/{year_id}/status", json={"status": "closed"}, headers=headers)
    assert res.status_code == 200
    assert res.json()["status"] == "closed"

    # 1.6 Delete academic year with no enrollments
    res = client.delete(f"/api/v1/academic-years/{year_id}", headers=headers)
    assert res.status_code == 200

    # 1.7 Prevent deleting academic year with enrollments
    res = client.delete(f"/api/v1/academic-years/{first_year['id']}", headers=headers)
    assert res.status_code == 400
    assert "cannot delete" in res.json()["detail"].lower()


# -------------------------------------------------------------
# 2. CLASSES & SECTIONS TESTS
# -------------------------------------------------------------
def test_classes_and_sections_management():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 2.1 List classes
    res = client.get("/api/v1/classes", headers=headers)
    assert res.status_code == 200
    classes = res.json()
    assert len(classes) >= 12

    import uuid
    uid = uuid.uuid4().hex[:4].upper()
    # 2.2 Create new class with display order
    new_class_payload = {
        "name": f"Nursery {uid}",
        "code": f"NUR-{uid}",
        "stage": "Primary",
        "display_order": 1,
        "description": "Pre-primary Foundation Level"
    }
    res = client.post("/api/v1/classes", json=new_class_payload, headers=headers)
    assert res.status_code == 201, res.text
    created_cls = res.json()
    assert created_cls["name"] == f"Nursery {uid}"
    class_id = created_cls["id"]

    # 2.3 Duplicate class code rejection
    res = client.post("/api/v1/classes", json=new_class_payload, headers=headers)
    assert res.status_code == 400
    assert "already exists" in res.json()["detail"].lower()

    # 2.4 Create section under class
    teachers = client.get("/api/v1/teachers", headers=headers).json()
    teacher_id = teachers[0]["id"]

    section_payload = {
        "class_id": class_id,
        "name": "Lotus",
        "room_number": "Room 001",
        "capacity": 30,
        "class_teacher_id": teacher_id
    }
    res = client.post("/api/v1/sections", json=section_payload, headers=headers)
    assert res.status_code == 201, res.text
    created_sec = res.json()
    assert created_sec["name"] == "Lotus"
    assert created_sec["capacity"] == 30
    assert created_sec["class_teacher_id"] == teacher_id
    sec_id = created_sec["id"]

    # 2.5 Duplicate section in same class rejected
    res = client.post("/api/v1/sections", json=section_payload, headers=headers)
    assert res.status_code == 400
    assert "already exists" in res.json()["detail"].lower()

    # 2.6 Change class teacher mentor
    second_teacher_id = teachers[1]["id"]
    res = client.patch(f"/api/v1/sections/{sec_id}/class-teacher", json={"class_teacher_id": second_teacher_id}, headers=headers)
    assert res.status_code == 200
    assert res.json()["class_teacher_id"] == second_teacher_id

    # 2.7 Verify teacher mentored sections endpoint
    res = client.get(f"/api/v1/teachers/{second_teacher_id}/sections", headers=headers)
    assert res.status_code == 200
    mentored = res.json()
    assert any(s["id"] == sec_id for s in mentored)


# -------------------------------------------------------------
# 3. STUDENT ENROLLMENT & TRANSFER TESTS
# -------------------------------------------------------------
def test_student_enrollment_and_transfer():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch reference IDs
    years = client.get("/api/v1/academic-years", headers=headers).json()
    ay_id = years[0]["id"]
    classes = client.get("/api/v1/classes", headers=headers).json()
    class_1 = [c for c in classes if "Class 1" in c["name"]][0]
    class_2 = [c for c in classes if "Class 2" in c["name"]][0]
    sec_1 = class_1["sections"][0]["id"]
    sec_2 = class_2["sections"][1]["id"] if len(class_2["sections"]) > 1 else class_2["sections"][0]["id"]

    # 3.1 Register student with full Phase 2 profile
    import uuid
    uid = uuid.uuid4().hex[:4].upper()
    student_payload = {
        "first_name": f"Tanya_{uid}",
        "middle_name": "Kaur",
        "last_name": "Sethi",
        "date_of_birth": "2019-03-21",
        "gender": "Female",
        "blood_group": "O+",
        "religion": "Sikh",
        "mother_tongue": "Punjabi",
        "nationality": "Indian",
        "category": "General",
        "primary_phone": "+91 9811223344",
        "emergency_contact": "+91 9811223355",
        "email": f"tanya_{uid.lower()}@gmail.com",
        "address": "Flat 302, Green Park",
        "city": "New Delhi",
        "state": "Delhi",
        "postal_code": "110016",
        "medical_notes": "Mild lactose intolerance",
        "academic_year_id": ay_id,
        "class_id": class_1["id"],
        "section_id": sec_1,
        "roll_number": None,
        "admission_date": "2026-04-01",
        "status": "Active"
    }

    res = client.post("/api/v1/students", json=student_payload, headers=headers)
    assert res.status_code == 201, res.text
    student = res.json()
    student_id = student["id"]
    assert student["middle_name"] == "Kaur"
    assert student["medical_notes"] == "Mild lactose intolerance"

    # 3.2 Fetch student enrollments
    res = client.get(f"/api/v1/students/{student_id}/enrollments", headers=headers)
    assert res.status_code == 200
    enrollments = res.json()
    assert len(enrollments) >= 1
    active_en = enrollments[0]
    assert active_en["status"] == "Active"
    assert active_en["class_id"] == class_1["id"]

    # 3.3 Transfer student to Class 2
    transfer_payload = {
        "class_id": class_2["id"],
        "section_id": sec_2,
        "remarks": "Mid-term academic grade promotion"
    }
    res = client.post(f"/api/v1/enrollments/{active_en['id']}/transfer", json=transfer_payload, headers=headers)
    assert res.status_code == 200, res.text
    transferred_en = res.json()
    assert transferred_en["class_id"] == class_2["id"]
    assert transferred_en["section_id"] == sec_2
    assert transferred_en["status"] == "Active"

    # 3.4 Verify student updated placement
    res = client.get(f"/api/v1/students/{student_id}", headers=headers)
    assert res.status_code == 200
    updated_stu = res.json()
    assert updated_stu["class_id"] == class_2["id"]
    assert updated_stu["section_id"] == sec_2

    # 3.5 Update student status
    res = client.patch(f"/api/v1/students/{student_id}/status", json={"status": "Transferred"}, headers=headers)
    assert res.status_code == 200
    assert res.json()["status"] == "Transferred"


# -------------------------------------------------------------
# 4. GUARDIAN MANAGEMENT & MULTI-CHILD LINKING TESTS
# -------------------------------------------------------------
def test_guardian_management_and_child_linking():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 4.1 Create standalone guardian
    guardian_payload = {
        "first_name": "Sunil",
        "last_name": "Mehta",
        "relationship_type": "Father",
        "phone": "+91 9777888999",
        "alternate_phone": "+91 9777888990",
        "email": "sunil.mehta@corp.com",
        "occupation": "Software Architect",
        "annual_income": "35 LPA",
        "address": "45 Anand Lok",
        "city": "New Delhi",
        "state": "Delhi",
        "postal_code": "110049",
        "is_emergency_contact": True,
        "is_authorized_pickup": True
    }
    res = client.post("/api/v1/guardians", json=guardian_payload, headers=headers)
    assert res.status_code == 201, res.text
    guardian = res.json()
    guardian_id = guardian["id"]
    assert guardian["first_name"] == "Sunil"

    # 4.2 Fetch list of students
    students = client.get("/api/v1/students", headers=headers).json()
    student_1 = students[0]["id"]
    student_2 = students[1]["id"]

    # 4.3 Link guardian to student 1
    link_1 = {
        "guardian_id": guardian_id,
        "relationship_type": "Father",
        "is_emergency_contact": True,
        "is_authorized_pickup": True
    }
    res = client.post(f"/api/v1/students/{student_1}/guardians", json=link_1, headers=headers)
    assert res.status_code == 200

    # 4.4 Link guardian to student 2 (support multiple children per guardian)
    link_2 = {
        "guardian_id": guardian_id,
        "relationship_type": "Father",
        "is_emergency_contact": True,
        "is_authorized_pickup": True
    }
    res = client.post(f"/api/v1/students/{student_2}/guardians", json=link_2, headers=headers)
    assert res.status_code == 200

    # 4.5 Get guardian children
    res = client.get(f"/api/v1/guardians/{guardian_id}/children", headers=headers)
    assert res.status_code == 200
    children = res.json()
    child_ids = [c["id"] for c in children]
    assert student_1 in child_ids
    assert student_2 in child_ids


# -------------------------------------------------------------
# 5. ADMISSION WORKFLOW, DOCUMENTS & CONVERSION TESTS
# -------------------------------------------------------------
def test_admissions_pipeline_complete_workflow():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch reference IDs
    years = client.get("/api/v1/academic-years", headers=headers).json()
    ay_id = years[0]["id"]
    classes = client.get("/api/v1/classes", headers=headers).json()
    target_cls = [c for c in classes if "Class 6" in c["name"]][0]
    sec_id = target_cls["sections"][1]["id"] if len(target_cls["sections"]) > 1 else target_cls["sections"][0]["id"]

    # 5.1 Submit multi-step admission application
    application_payload = {
        "first_name": "Dhruv",
        "applicant_middle_name": "Pratap",
        "last_name": "Singh",
        "date_of_birth": "2014-11-20",
        "gender": "Male",
        "blood_group": "AB+",
        "nationality": "Indian",
        "category": "General",
        "address": "Sector 14, Gurgaon",
        "city": "Gurgaon",
        "state": "Haryana",
        "postal_code": "122001",
        "parent_name": "Vikram Singh",
        "parent_relationship": "Father",
        "parent_phone": "+91 9810102030",
        "parent_email": "vikram.singh@gmail.com",
        "parent_occupation": "Senior Consultant",
        "target_academic_year_id": ay_id,
        "target_class_id": target_cls["id"],
        "previous_school": "Modern School Vasant Vihar",
        "previous_class": "Class 5",
        "previous_marks_percentage": 92.5,
        "stage": "Applied",
        "remarks": "Strong academic record and national chess player."
    }

    res = client.post("/api/v1/admissions", json=application_payload, headers=headers)
    assert res.status_code == 201, res.text
    application = res.json()
    app_id = application["id"]
    assert "ADM" in application["application_number"]
    assert application["applicant_full_name"] == "Dhruv Pratap Singh"

    # 5.2 Upload and verify document
    doc_payload = {
        "document_type": "Birth Certificate",
        "file_name": "dhruv_birth_certificate.pdf",
        "file_url": "https://school-erp-docs.local/admissions/dhruv_birth.pdf",
        "notes": "Verified against original copy"
    }
    res = client.post(f"/api/v1/admissions/{app_id}/documents", json=doc_payload, headers=headers)
    assert res.status_code == 201, res.text
    doc = res.json()
    assert doc["document_type"] == "Birth Certificate"
    assert doc["verification_status"] == "Verified"

    # 5.3 Fetch application documents
    res = client.get(f"/api/v1/admissions/{app_id}/documents", headers=headers)
    assert res.status_code == 200
    docs = res.json()
    assert len(docs) >= 1

    # 5.4 Advance stage: Interview Scheduled
    stage_payload = {
        "stage": "Interview Scheduled",
        "interview_date": "2026-05-10",
        "reviewer_remarks": "Interactive assessment scheduled with Head of Middle School."
    }
    res = client.put(f"/api/v1/admissions/{app_id}/stage", json=stage_payload, headers=headers)
    assert res.status_code == 200
    assert res.json()["stage"] == "Interview Scheduled"

    # 5.5 Approve application
    res = client.post(f"/api/v1/admissions/{app_id}/approve", json={"remarks": "Outstanding interview performance"}, headers=headers)
    assert res.status_code == 200
    assert res.json()["stage"] in ["Selected", "Approved"]

    # 5.6 Convert approved applicant into enrolled student
    enroll_payload = {
        "academic_year_id": ay_id,
        "class_id": target_cls["id"],
        "section_id": sec_id,
        "roll_number": None,
        "admission_date": "2026-05-15"
    }
    res = client.post(f"/api/v1/admissions/{app_id}/enroll", json=enroll_payload, headers=headers)
    assert res.status_code == 200, res.text
    enrolled_app = res.json()
    assert enrolled_app["stage"] == "Enrolled"
    student_id = enrolled_app["student_id"]
    assert student_id is not None

    # Verify student record created with auto-generated ID and parent link
    res = client.get(f"/api/v1/students/{student_id}", headers=headers)
    assert res.status_code == 200
    new_student = res.json()
    assert new_student["first_name"] == "Dhruv"
    assert new_student["class_id"] == target_cls["id"]
    assert new_student["section_id"] == sec_id
    assert len(new_student["guardians"]) >= 1
    assert new_student["guardians"][0]["full_name"] == "Vikram Singh"

    # 5.7 Test rejection workflow on a new application
    reject_app_payload = {
        **application_payload,
        "first_name": "Karan",
        "last_name": "Malhotra",
    }
    res = client.post("/api/v1/admissions", json=reject_app_payload, headers=headers)
    assert res.status_code == 201
    rej_id = res.json()["id"]

    res = client.post(f"/api/v1/admissions/{rej_id}/reject", json={"reason": "Did not meet cut-off score"}, headers=headers)
    assert res.status_code == 200
    assert res.json()["stage"] == "Rejected"
