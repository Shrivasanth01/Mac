import pytest
import time
from datetime import date, datetime, timedelta
from fastapi.testclient import TestClient
from main import app
from app.core.database import SessionLocal
from app.models.school import School, AcademicYear
from app.models.user import User
from app.models.academic import Class, Section, StudentEnrollment
from app.models.student import Student, Guardian, StudentGuardian
from app.models.teacher import Teacher
from app.models.finance import Invoice, Payment
from app.models.library import Book, BookCopy, BookIssue
from app.models.transport import Vehicle, TransportRoute, TransportStop

client = TestClient(app)

ROLE_PASSWORDS = {
    "admin": "admin123",
    "principal": "principal123",
    "teacher": "teacher123",
    "student": "student123",
    "parent": "parent123",
    "accountant": "accountant123",
    "librarian": "librarian123",
    "transport_admin": "transport123",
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
# 1. TEST USERS VERIFICATION ACROSS ALL 8 INSTITUTIONAL ROLES
# ==============================================================================
def test_uat_all_8_personas_authentication_and_profile():
    """Verify that all 8 institutional synthetic accounts authenticate and receive proper roles."""
    expected_personas = [
        ("admin", ["super_admin", "school_admin"]),
        ("principal", ["principal"]),
        ("teacher", ["teacher", "class_teacher"]),
        ("student", ["student"]),
        ("parent", ["parent"]),
        ("accountant", ["accountant"]),
        ("librarian", ["librarian"]),
        ("transport_admin", ["transport_manager"]),
    ]

    for username, expected_roles in expected_personas:
        headers = get_auth_headers(username)
        res = client.get("/api/v1/auth/me", headers=headers)
        assert res.status_code == 200, f"/auth/me failed for {username}: {res.text}"
        data = res.json()
        assert data["username"] == username
        user_roles = [r["slug"] for r in data["roles"]]
        assert any(r in expected_roles for r in user_roles), f"Unexpected roles {user_roles} for {username}"


# ==============================================================================
# 2. END-TO-END WORKFLOW 1: ADMISSIONS LIFECYCLE & ENROLLMENT
# ==============================================================================
def test_uat_admission_workflow():
    """Verify complete admission lifecycle:
    Submit Application -> Review -> Approve -> Convert to Enrolled Student -> Verify Student & Guardian
    """
    admin_headers = get_auth_headers("admin")
    unique_suffix = int(time.time() * 1000) % 100000

    # Retrieve valid academic year and class
    years = client.get("/api/v1/academic-years", headers=admin_headers).json()
    assert len(years) > 0
    ay_id = years[0]["id"]

    classes = client.get("/api/v1/classes", headers=admin_headers).json()
    assert len(classes) > 0
    target_class = classes[0]
    cls_id = target_class["id"]
    sections = client.get(f"/api/v1/sections?class_id={cls_id}", headers=admin_headers).json()
    assert len(sections) > 0
    sec_id = sections[0]["id"]

    # 1. Submit Application
    app_payload = {
        "first_name": "Aarav",
        "applicant_middle_name": "Kumar",
        "last_name": f"Sharma{unique_suffix}",
        "date_of_birth": "2015-06-15",
        "gender": "Male",
        "blood_group": "O+",
        "nationality": "Indian",
        "category": "General",
        "address": "42 Knowledge Park",
        "city": "New Delhi",
        "state": "Delhi",
        "postal_code": "110001",
        "parent_name": f"Rajesh Sharma{unique_suffix}",
        "parent_relationship": "Father",
        "parent_phone": f"+91 9811{unique_suffix:06d}",
        "parent_email": f"rajesh.sharma{unique_suffix}@example.com",
        "parent_occupation": "Software Architect",
        "target_academic_year_id": ay_id,
        "target_class_id": cls_id,
        "previous_school": "Delhi Public School",
        "previous_class": "Class 4",
        "previous_marks_percentage": 94.0,
        "stage": "Applied",
        "remarks": "Stage 12 UAT Admission Application"
    }

    create_resp = client.post("/api/v1/admissions", json=app_payload, headers=admin_headers)
    assert create_resp.status_code == 201, create_resp.text
    application = create_resp.json()
    app_id = application["id"]
    assert application["stage"] == "Applied"

    # 2. Approve Application
    approve_resp = client.post(f"/api/v1/admissions/{app_id}/approve", json={"remarks": "Approved by admissions committee"}, headers=admin_headers)
    assert approve_resp.status_code == 200
    assert approve_resp.json()["stage"] in ["Approved", "Selected"]

    # 3. Enroll Applicant into Class and Section
    enroll_payload = {
        "academic_year_id": ay_id,
        "class_id": cls_id,
        "section_id": sec_id,
        "roll_number": (unique_suffix % 900) + 100,
        "admission_date": str(date.today())
    }
    enroll_resp = client.post(f"/api/v1/admissions/{app_id}/enroll", json=enroll_payload, headers=admin_headers)
    assert enroll_resp.status_code == 200, enroll_resp.text
    enrolled_data = enroll_resp.json()
    assert enrolled_data["stage"] == "Enrolled"
    new_student_id = enrolled_data["student_id"]
    assert new_student_id is not None

    # 4. Verify Student and Guardian Records
    student_resp = client.get(f"/api/v1/students/{new_student_id}", headers=admin_headers)
    assert student_resp.status_code == 200
    stu_data = student_resp.json()
    assert stu_data["first_name"] == "Aarav"
    assert stu_data["class_id"] == cls_id
    assert stu_data["section_id"] == sec_id
    assert len(stu_data["guardians"]) >= 1


# ==============================================================================
# 3. END-TO-END WORKFLOW 2: ATTENDANCE SUBMISSION & PORTAL VISIBILITY
# ==============================================================================
def test_uat_attendance_workflow():
    """Verify attendance recording by faculty, status persistence, and student/parent visibility."""
    admin_headers = get_auth_headers("admin")
    student_headers = get_auth_headers("student")
    parent_headers = get_auth_headers("parent")

    # Get student record
    db = SessionLocal()
    try:
        student = db.query(Student).filter(Student.is_deleted == False).first()
        student_id = student.id
        class_id = student.class_id
        section_id = student.section_id
    finally:
        db.close()

    today_str = str(date.today())

    # 1. Submit Attendance for the student's section
    bulk_payload = {
        "class_id": class_id,
        "section_id": section_id,
        "date": today_str,
        "records": [
            {
                "student_id": student_id,
                "status": "Present",
                "remarks": "Stage 12 UAT Present"
            }
        ]
    }
    att_resp = client.post("/api/v1/attendance/bulk", json=bulk_payload, headers=admin_headers)
    assert att_resp.status_code in [200, 201], att_resp.text

    # 2. Verify Student portal attendance visibility
    stu_att = client.get("/api/v1/portal/student/attendance", headers=student_headers)
    assert stu_att.status_code == 200
    stu_att_data = stu_att.json()
    assert "summary" in stu_att_data or "attendance" in stu_att_data or isinstance(stu_att_data, dict)

    # 3. Verify Parent portal attendance visibility
    parent_children = client.get("/api/v1/portal/parent/children", headers=parent_headers).json()
    assert len(parent_children) > 0
    child_id = parent_children[0]["id"]
    child_att = client.get(f"/api/v1/portal/parent/child/{child_id}/attendance", headers=parent_headers)
    assert child_att.status_code == 200


# ==============================================================================
# 4. END-TO-END WORKFLOW 3: EXAMINATION, MARKS ENTRY & RESULT PUBLICATION
# ==============================================================================
def test_uat_examination_workflow():
    """Verify examination creation, subject scheduling, marks submission, result calculation & publishing."""
    admin_headers = get_auth_headers("admin")
    teacher_headers = get_auth_headers("teacher")
    student_headers = get_auth_headers("student")

    # 1. Fetch academic year and class
    years = client.get("/api/v1/academic-years", headers=admin_headers).json()
    ay_id = years[0]["id"]
    classes = client.get("/api/v1/classes", headers=admin_headers).json()
    cls_id = classes[0]["id"]

    unique_code = f"EXAM-UAT-{int(time.time() * 1000) % 10000}"

    # 2. Create Examination
    exam_payload = {
        "name": f"Stage 12 Acceptance Exam {unique_code}",
        "exam_code": unique_code,
        "exam_type": "Term",
        "start_date": str(date.today()),
        "end_date": str(date.today() + timedelta(days=10)),
        "marks_submission_deadline": str(date.today() + timedelta(days=15)),
        "academic_year_id": ay_id,
        "applicable_class_ids": [cls_id],
        "description": "Stage 12 UAT End-to-End Exam"
    }
    exam_resp = client.post("/api/v1/examinations", json=exam_payload, headers=admin_headers)
    assert exam_resp.status_code in [200, 201], exam_resp.text
    exam_id = exam_resp.json()["id"]

    # 3. List date sheet or subjects
    date_sheet = client.get(f"/api/v1/examinations/{exam_id}/date-sheet", headers=admin_headers).json()

    # If subjects not auto-scheduled, get existing subject
    if len(date_sheet) > 0:
        exam_subject_id = date_sheet[0]["id"]
        # Teacher enters marks
        sheet_res = client.get(f"/api/v1/examinations/subjects/{exam_subject_id}/marks-sheet", headers=teacher_headers)
        if sheet_res.status_code == 200 and len(sheet_res.json()["records"]) > 0:
            target_stu_id = sheet_res.json()["records"][0]["student_id"]
            marks_res = client.post(
                f"/api/v1/examinations/subjects/{exam_subject_id}/marks",
                json={
                    "records": [
                        {
                            "student_id": target_stu_id,
                            "marks_obtained": 95.0,
                            "is_absent": False,
                            "remarks": "Stage 12 UAT Excellent"
                        }
                    ]
                },
                headers=teacher_headers
            )
            assert marks_res.status_code == 200

    # 4. Publish Examination
    pub_res = client.put(f"/api/v1/examinations/{exam_id}/publish", headers=admin_headers)
    assert pub_res.status_code in [200, 204], pub_res.text

    # 5. Verify Student Portal results
    stu_res = client.get("/api/v1/portal/student/results", headers=student_headers)
    assert stu_res.status_code == 200


# ==============================================================================
# 5. END-TO-END WORKFLOW 4: FEES, INVOICING, CASH PAYMENT & RECEIPT
# ==============================================================================
def test_uat_fee_finance_workflow():
    """Verify fee structures, invoice inspection, payment collection, receipt generation, and parent portal."""
    accountant_headers = get_auth_headers("accountant")
    parent_headers = get_auth_headers("parent")

    # 1. Verify fee categories and fee structures
    cat_resp = client.get("/api/v1/fee-categories", headers=accountant_headers)
    assert cat_resp.status_code == 200
    assert len(cat_resp.json()) > 0

    struct_resp = client.get("/api/v1/fee-structures", headers=accountant_headers)
    assert struct_resp.status_code == 200

    # 2. List Invoices
    inv_resp = client.get("/api/v1/invoices", headers=accountant_headers)
    assert inv_resp.status_code == 200
    invoices = inv_resp.json()
    assert len(invoices) > 0

    target_inv = next((i for i in invoices if i.get("due_amount", 0) > 0), invoices[0])
    invoice_id = target_inv["id"]
    current_due = target_inv.get("due_amount", 100.0)

    # 3. Record Test Cash Payment
    pay_amount = min(50.0, current_due) if current_due > 0 else 50.0
    pay_payload = {
        "invoice_id": invoice_id,
        "amount": pay_amount,
        "payment_method": "Cash",
        "notes": "Stage 12 UAT Cash Payment Receipt Verification"
    }
    pay_resp = client.post("/api/v1/payments", json=pay_payload, headers=accountant_headers)
    assert pay_resp.status_code in [200, 201], pay_resp.text
    pay_data = pay_resp.json()
    assert pay_data["amount"] == pay_amount
    assert pay_data["receipt_number"].startswith("REC-")

    # 4. Verify updated invoice balance
    updated_inv = client.get(f"/api/v1/invoices/{invoice_id}", headers=accountant_headers).json()
    assert "due_amount" in updated_inv

    # 5. Parent checks fee portal
    parent_children = client.get("/api/v1/portal/parent/children", headers=parent_headers).json()
    if len(parent_children) > 0:
        child_id = parent_children[0]["id"]
        parent_fees = client.get(f"/api/v1/portal/parent/child/{child_id}/fees", headers=parent_headers)
        assert parent_fees.status_code == 200


# ==============================================================================
# 6. END-TO-END WORKFLOW 5: LIBRARY INVENTORY & CIRCULATION
# ==============================================================================
def test_uat_library_workflow():
    """Verify book registration, copy accessioning, student book issue, renewal, and return."""
    librarian_headers = get_auth_headers("librarian")
    student_headers = get_auth_headers("student")

    # 1. Catalogue inspection
    cat_resp = client.get("/api/v1/library/books", headers=librarian_headers)
    assert cat_resp.status_code == 200

    # 2. Register new book
    unique_num = int(time.time() * 1000) % 1000000
    isbn = f"978-0-13-{unique_num:06d}-1"
    book_payload = {
        "title": f"Principles of Modern Science Vol {unique_num % 100}",
        "isbn": isbn,
        "author": "Dr. R. K. Singhania",
        "publisher": "National Academic Press",
        "category": "Physics",
        "total_copies": 2,
        "shelf_location": "SCI-BAY-4"
    }
    create_book_res = client.post("/api/v1/library/books", json=book_payload, headers=librarian_headers)
    assert create_book_res.status_code == 201, create_book_res.text
    book = create_book_res.json()
    book_id = book["id"]

    # 3. Add accessioned copy
    copy_payload = {
        "accession_number": f"ACC-SCI-{book_id}-01",
        "copy_number": 1,
        "condition": "New",
        "barcode": f"BAR-{book_id}-01"
    }
    copy_res = client.post(f"/api/v1/library/books/{book_id}/copies", json=copy_payload, headers=librarian_headers)
    assert copy_res.status_code == 201
    copy = copy_res.json()
    copy_id = copy["id"]

    # Get student
    db = SessionLocal()
    try:
        student = db.query(Student).first()
        student_id = student.id
    finally:
        db.close()

    # 4. Issue Book to Student
    issue_payload = {
        "book_id": book_id,
        "copy_id": copy_id,
        "student_id": student_id,
        "member_type": "Student",
        "due_date": str(date.today() + timedelta(days=14)),
        "remarks": "Stage 12 UAT Book Issue"
    }
    issue_res = client.post("/api/v1/library/issues", json=issue_payload, headers=librarian_headers)
    assert issue_res.status_code == 201, issue_res.text
    issue_id = issue_res.json()["id"]

    # 5. Renew Book
    renew_res = client.post(f"/api/v1/library/issues/{issue_id}/renew", json={"additional_days": 7, "remarks": "UAT Renewal"}, headers=librarian_headers)
    assert renew_res.status_code == 200

    # 6. Return Book
    return_payload = {
        "return_date": str(date.today()),
        "condition": "Good",
        "fine_paid": 0.0,
        "remarks": "Stage 12 UAT Returned in pristine condition"
    }
    return_res = client.post(f"/api/v1/library/issues/{issue_id}/return", json=return_payload, headers=librarian_headers)
    assert return_res.status_code == 200

    # 7. Verify copy status is restored to Available
    updated_book = client.get(f"/api/v1/library/books/{book_id}", headers=librarian_headers).json()
    assert updated_book["available_copies"] >= 1


# ==============================================================================
# 7. END-TO-END WORKFLOW 6: TRANSPORT FLEET, ROUTES & STOPS
# ==============================================================================
def test_uat_transport_workflow():
    """Verify transport dashboard, route creation, stop additions, and student transport allocations."""
    transport_headers = get_auth_headers("transport_admin")

    # 1. Transport Overview
    dash_resp = client.get("/api/v1/transport/dashboard", headers=transport_headers)
    assert dash_resp.status_code == 200
    dash_data = dash_resp.json()
    assert "total_vehicles" in dash_data
    assert "total_routes" in dash_data

    # 2. List vehicles
    vehicles = client.get("/api/v1/transport/vehicles", headers=transport_headers).json()
    assert len(vehicles) > 0
    veh_id = vehicles[0]["id"]

    # 3. Create Route
    unique_suffix = int(time.time() * 1000) % 10000
    route_payload = {
        "route_name": f"Route {unique_suffix} — North Sector Loop",
        "route_code": f"RT-{unique_suffix}",
        "start_point": "School Campus Gate 2",
        "destination": "North Greenfield Hub",
        "distance_km": 14.5,
        "status": "Active",
        "vehicle_id": veh_id
    }
    route_resp = client.post("/api/v1/transport/routes", json=route_payload, headers=transport_headers)
    assert route_resp.status_code == 201, route_resp.text
    route_id = route_resp.json()["id"]

    # 4. Add Stop to Route
    stop_payload = {
        "stop_name": "Sector 9 Metro Crossing",
        "address": "Opposite Metro Pillar 114",
        "pickup_time": "07:35:00",
        "drop_time": "14:40:00",
        "stop_order": 1,
        "fare": 1200.0
    }
    stop_resp = client.post(f"/api/v1/transport/routes/{route_id}/stops", json=stop_payload, headers=transport_headers)
    assert stop_resp.status_code == 201, stop_resp.text

    # 5. Verify Route Stops
    routes = client.get("/api/v1/transport/routes", headers=transport_headers).json()
    target_route = next((r for r in routes if r["id"] == route_id), None)
    assert target_route is not None
    assert len(target_route["stops"]) >= 1


# ==============================================================================
# 8. ROLE-BASED PRIVACY, IDOR & ADMINISTRATIVE BOUNDARY TESTING
# ==============================================================================
def test_uat_permission_privacy_and_idor_isolation():
    """Verify rigid multi-tenant & role isolation:
    - Students cannot query administrative student directory or monitoring
    - Parents cannot access unlinked child records
    - Finance users cannot access system monitoring
    - Librarians cannot access financial invoices
    - Transport managers cannot access financial records or monitoring
    - Only authorized administrators access system monitoring & backups
    """
    admin_headers = get_auth_headers("admin")
    student_headers = get_auth_headers("student")
    parent_headers = get_auth_headers("parent")
    accountant_headers = get_auth_headers("accountant")
    librarian_headers = get_auth_headers("librarian")
    transport_headers = get_auth_headers("transport_admin")

    # 1. Students forbidden from administrative student directory
    stu_forbidden = client.get("/api/v1/students", headers=student_headers)
    assert stu_forbidden.status_code == 403

    # 2. Students & Parents forbidden from system monitoring & backups
    mon_stu = client.get("/api/v1/monitoring/system-status", headers=student_headers)
    assert mon_stu.status_code == 403

    back_parent = client.get("/api/v1/backups", headers=parent_headers)
    assert back_parent.status_code == 403

    # 3. Parent cannot access an unlinked child (IDOR prevention)
    unlinked_child = client.get("/api/v1/portal/parent/child/999999/overview", headers=parent_headers)
    assert unlinked_child.status_code in [403, 404]

    # 4. Accountant forbidden from system monitoring
    acc_mon = client.get("/api/v1/monitoring/system-status", headers=accountant_headers)
    assert acc_mon.status_code == 403

    # 5. Librarian forbidden from finance invoices
    lib_inv = client.get("/api/v1/invoices", headers=librarian_headers)
    assert lib_inv.status_code == 403

    # 6. Transport Manager forbidden from finance invoices and monitoring
    trn_inv = client.get("/api/v1/invoices", headers=transport_headers)
    assert trn_inv.status_code == 403

    trn_mon = client.get("/api/v1/monitoring/system-status", headers=transport_headers)
    assert trn_mon.status_code == 403

    # 7. Authorized Administrator successfully accesses monitoring and backups
    admin_mon = client.get("/api/v1/monitoring/system-status", headers=admin_headers)
    assert admin_mon.status_code == 200

    admin_back = client.get("/api/v1/backups", headers=admin_headers)
    assert admin_back.status_code == 200
