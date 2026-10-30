import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from datetime import date, datetime, timedelta
from fastapi.testclient import TestClient
from main import app
from app.core.database import SessionLocal
from app.models.user import User
from app.models.student import Student
from app.services.export_service import ExportService

client = TestClient(app)


def get_token(username: str = "admin", password: str = "admin123"):
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": password
    })
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def get_student_token(username: str = "student", password: str = "student123"):
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": password
    })
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def get_parent_token(username: str = "parent", password: str = "parent123"):
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": password
    })
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


# ==============================================================================
# 1. EXECUTIVE ANALYTICS TESTS
# ==============================================================================

def test_executive_analytics():
    """Verify executive analytics returns multi-dimensional metrics across all modules."""
    token = get_token()
    res = client.get("/api/v1/reports/executive", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200, res.text
    data = res.json()
    
    assert "students" in data
    assert "staff" in data
    assert "attendance" in data
    assert "finance" in data
    assert "academics" in data
    assert "modules" in data
    
    # Check student metrics
    assert data["students"]["total_enrolled"] >= 0
    assert data["students"]["active_students"] >= 0
    
    # Check finance reconciliation
    assert "total_fees_assigned" in data["finance"]
    assert "total_amount_collected" in data["finance"]
    assert "total_outstanding_balance" in data["finance"]
    assert data["finance"]["collection_percentage"] >= 0
    
    # Check Phase 8 module metrics
    assert "total_vehicles" in data["modules"]
    assert "total_books" in data["modules"]
    assert "total_beds" in data["modules"]
    assert "total_inventory_items" in data["modules"]


def test_executive_analytics_alias():
    """Verify /analytics/executive alias endpoint works identically."""
    token = get_token()
    res = client.get("/api/v1/analytics/executive", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200


# ==============================================================================
# 2. STUDENT 360 ANALYTICS TESTS
# ==============================================================================

def test_student_360_analytics_admin_access():
    """Admin can view any student 360 profile."""
    token = get_token()
    db = SessionLocal()
    student = db.query(Student).filter(Student.is_deleted == False).first()
    db.close()
    assert student is not None

    res = client.get(f"/api/v1/reports/student/{student.id}", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200, res.text
    data = res.json()
    
    assert data["student_id"] == student.id
    assert "attendance_percentage" in data
    assert "overall_percentage" in data
    assert "financial_summary" in data
    assert "homework_submission_rate" in data
    assert "library_info" in data


def test_student_360_student_self_access():
    """Student can view their own profile."""
    stu_token = get_student_token()
    db = SessionLocal()
    stu_user = db.query(User).filter(User.username == "student").first()
    student = db.query(Student).filter(Student.user_id == stu_user.id).first()
    db.close()
    assert student is not None

    res = client.get(f"/api/v1/reports/student/{student.id}", headers={"Authorization": f"Bearer {stu_token}"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["student_id"] == student.id


def test_student_360_unauthorized_rejection():
    """Student cannot view another student's profile."""
    stu_token = get_student_token()
    db = SessionLocal()
    stu_user = db.query(User).filter(User.username == "student").first()
    other_student = db.query(Student).filter(Student.user_id != stu_user.id).first()
    db.close()
    
    if other_student:
        res = client.get(f"/api/v1/reports/student/{other_student.id}", headers={"Authorization": f"Bearer {stu_token}"})
        assert res.status_code == 403


# ==============================================================================
# 3. DOMAIN REPORTS TESTS
# ==============================================================================

def test_academic_report():
    """Test academic report with pass rates and grade distributions."""
    token = get_token()
    res = client.get("/api/v1/reports/academic", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert "pass_percentage" in data
    assert "overall_average" in data
    assert "grade_distribution" in data
    assert "top_performers" in data
    assert "class_summaries" in data


def test_attendance_report():
    """Test attendance report with registers, class breakdowns, and absentees."""
    token = get_token()
    res = client.get("/api/v1/reports/attendance", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert "overall_attendance_pct" in data
    assert "class_attendance_summary" in data
    assert "chronic_absentees" in data


def test_financial_report_admin_only():
    """Financial report endpoint enforces admin/accountant role."""
    admin_token = get_token()
    res = client.get("/api/v1/reports/finance", headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert "total_assigned" in data
    assert "total_collected" in data
    assert "category_collections" in data
    assert "payment_methods" in data

    # Verify student cannot access financial report
    stu_token = get_student_token()
    res_stu = client.get("/api/v1/reports/finance", headers={"Authorization": f"Bearer {stu_token}"})
    assert res_stu.status_code == 403


def test_modules_summary():
    """Verify Phase 8 modules summary endpoint."""
    token = get_token()
    res = client.get("/api/v1/reports/modules", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert "modules" in data


# ==============================================================================
# 4. EXPORT ENGINE TESTS (CSV, XLSX, PDF)
# ==============================================================================

def test_export_csv_with_formula_sanitization():
    """Test CSV export returns RFC 4180 compliant UTF-8 BOM CSV and neutralizes formula injection."""
    token = get_token()
    res = client.get("/api/v1/reports/export?report_type=students&format=csv", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    assert "attachment" in res.headers.get("content-disposition", "")
    
    # Check UTF-8 BOM
    assert res.content.startswith(b"\xef\xbb\xbf")
    
    # Test formula sanitization helper directly
    assert ExportService.sanitize_csv_value("=1+1") == "'=1+1"
    assert ExportService.sanitize_csv_value("+cmd|") == "'+cmd|"
    assert ExportService.sanitize_csv_value("-5") == "'-5"
    assert ExportService.sanitize_csv_value("@SUM(A1)") == "'@SUM(A1)"
    assert ExportService.sanitize_csv_value("Normal Text") == "Normal Text"


def test_export_excel_xlsx():
    """Test XLSX export returns valid Excel binary document."""
    token = get_token()
    res = client.get("/api/v1/reports/export?report_type=finance&format=xlsx", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" in res.headers["content-type"]
    assert len(res.content) > 1000  # Non-trivial workbook binary
    # Check ZIP/XLSX magic bytes (PK\x03\x04)
    assert res.content[:4] == b"PK\x03\x04"


def test_export_pdf_reportlab():
    """Test PDF export generates valid PDF stream with %PDF- header."""
    token = get_token()
    res = client.get("/api/v1/reports/export?report_type=academics&format=pdf", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert "application/pdf" in res.headers["content-type"]
    assert len(res.content) > 1000
    # Check PDF magic bytes
    assert res.content.startswith(b"%PDF-")


def test_export_inventory_and_transport():
    """Test Phase 8 module export generation."""
    token = get_token()
    res_inv = client.get("/api/v1/reports/export?report_type=inventory&format=csv", headers={"Authorization": f"Bearer {token}"})
    assert res_inv.status_code == 200
    
    res_tr = client.get("/api/v1/reports/export?report_type=transport&format=csv", headers={"Authorization": f"Bearer {token}"})
    assert res_tr.status_code == 200


# ==============================================================================
# 5. REPORT HISTORY & SCHEDULED REPORTS TESTS
# ==============================================================================

def test_report_history():
    """Verify that export events are logged in the report audit history."""
    token = get_token()
    # Trigger an export to ensure a log exists
    client.get("/api/v1/reports/export?report_type=students&format=csv", headers={"Authorization": f"Bearer {token}"})
    
    res = client.get("/api/v1/reports/history?limit=10", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    logs = res.json()
    assert isinstance(logs, list)
    assert len(logs) >= 1
    assert "report_type" in logs[0]
    assert "export_format" in logs[0]
    assert "file_name" in logs[0]


def test_scheduled_reports_crud_and_toggle():
    """Verify CRUD and active toggle on recurring scheduled reports."""
    token = get_token()
    
    # 1. List scheduled reports
    res_list = client.get("/api/v1/reports/scheduled", headers={"Authorization": f"Bearer {token}"})
    assert res_list.status_code == 200
    initial_count = len(res_list.json())
    
    # 2. Create new scheduled report
    new_report = {
        "title": "Quarterly Science Department Performance",
        "report_type": "academics",
        "frequency": "Monthly",
        "export_format": "PDF",
        "recipient_role": "teacher",
        "recipient_emails": "science.hod@mmschool.edu",
        "filters": "subject=Science",
        "is_active": True
    }
    res_create = client.post("/api/v1/reports/scheduled", json=new_report, headers={"Authorization": f"Bearer {token}"})
    assert res_create.status_code == 201, res_create.text
    created = res_create.json()
    assert created["title"] == new_report["title"]
    assert created["is_active"] is True
    report_id = created["id"]
    
    # 3. Toggle scheduled report status
    res_toggle = client.patch(f"/api/v1/reports/scheduled/{report_id}/toggle", headers={"Authorization": f"Bearer {token}"})
    assert res_toggle.status_code == 200
    toggled = res_toggle.json()
    assert toggled["is_active"] is False
    
    # 4. Delete scheduled report
    res_del = client.delete(f"/api/v1/reports/scheduled/{report_id}", headers={"Authorization": f"Bearer {token}"})
    assert res_del.status_code == 204

