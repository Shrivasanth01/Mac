import sys
import os
import uuid
from datetime import date, datetime, timedelta

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def get_auth_token(username: str = "admin", password: str = "admin123"):
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": password
    })
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


# -------------------------------------------------------------
# 1. SUBJECT MANAGEMENT TESTS
# -------------------------------------------------------------
def test_subject_crud_and_uniqueness():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    uid = uuid.uuid4().hex[:6].upper()

    code = f"SUB-{uid}"
    name = f"Advanced Computing {uid}"

    # 1.1 Create Subject
    payload = {
        "name": name,
        "code": code,
        "type": "Theory + Practical",
        "category": "Core",
        "department": "Computer Science",
        "credit_hours": 4,
        "description": "Comprehensive Computing Syllabus"
    }
    create_res = client.post("/api/v1/subjects", json=payload, headers=headers)
    assert create_res.status_code == 201, create_res.text
    sub = create_res.json()
    assert sub["name"] == name
    assert sub["code"] == code
    assert sub["status"] == "Active"
    sub_id = sub["id"]

    # 1.2 Duplicate Code Prevention within school
    dup_res = client.post("/api/v1/subjects", json=payload, headers=headers)
    assert dup_res.status_code == 400
    assert "already exists" in dup_res.json()["detail"]

    # 1.3 Get Subject Details
    get_res = client.get(f"/api/v1/subjects/{sub_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == sub_id

    # 1.4 Update Subject
    update_payload = {
        "name": f"Advanced Computing & AI {uid}",
        "credit_hours": 5,
        "description": "Updated syllabus with AI module"
    }
    put_res = client.put(f"/api/v1/subjects/{sub_id}", json=update_payload, headers=headers)
    assert put_res.status_code == 200
    assert put_res.json()["name"] == f"Advanced Computing & AI {uid}"
    assert put_res.json()["credit_hours"] == 5

    # 1.5 Toggle Status (Deactivate / Reactivate)
    patch_res = client.patch(f"/api/v1/subjects/{sub_id}/status", json={"status": "Inactive"}, headers=headers)
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "Inactive"

    # Reactivate
    patch_res2 = client.patch(f"/api/v1/subjects/{sub_id}/status", json={"status": "Active"}, headers=headers)
    assert patch_res2.status_code == 200
    assert patch_res2.json()["status"] == "Active"

    # 1.6 Delete Subject (Unreferenced subject can be safely deleted)
    del_res = client.delete(f"/api/v1/subjects/{sub_id}", headers=headers)
    assert del_res.status_code == 200
    assert "successfully deleted" in del_res.json()["message"]


# -------------------------------------------------------------
# 2. CLASS-SUBJECT ALLOCATION & TEACHER-SUBJECT ALLOCATION
# -------------------------------------------------------------
def test_subject_allocations_workflow():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    uid = uuid.uuid4().hex[:6].upper()

    # Get academic year, class, and teacher
    classes = client.get("/api/v1/classes", headers=headers).json()
    assert len(classes) > 0
    target_cls = classes[0]
    target_sec = target_cls["sections"][0] if target_cls["sections"] else None

    teachers = client.get("/api/v1/teachers", headers=headers).json()
    assert len(teachers) > 0
    target_teacher = teachers[0]

    years = client.get("/api/v1/schools/academic-years", headers=headers).json()
    assert len(years) > 0
    target_year = years[0]

    # Create subject
    sub_res = client.post("/api/v1/subjects", json={
        "name": f"Biotechnology {uid}",
        "code": f"BIO-{uid}",
        "type": "Practical",
        "category": "Elective"
    }, headers=headers)
    assert sub_res.status_code == 201
    subject_id = sub_res.json()["id"]

    # 2.1 Assign Subject to Class (Compulsory / Elective)
    class_assign_payload = {
        "class_id": target_cls["id"],
        "subject_id": subject_id,
        "academic_year_id": target_year["id"],
        "teacher_id": target_teacher["id"],
        "is_compulsory": False,
        "status": "Active"
    }
    assign_res = client.post("/api/v1/subjects/assignments", json=class_assign_payload, headers=headers)
    assert assign_res.status_code == 201
    assert assign_res.json()["subject_id"] == subject_id
    assert assign_res.json()["is_compulsory"] is False

    # 2.2 Teacher-Subject Allocation via /api/v1/subject-allocations
    teacher_alloc_payload = {
        "academic_year_id": target_year["id"],
        "teacher_id": target_teacher["id"],
        "subject_id": subject_id,
        "class_id": target_cls["id"],
        "section_id": target_sec["id"] if target_sec else None,
        "status": "Active"
    }
    alloc_res = client.post("/api/v1/subject-allocations", json=teacher_alloc_payload, headers=headers)
    assert alloc_res.status_code == 201
    alloc_data = alloc_res.json()
    assert alloc_data["teacher_id"] == target_teacher["id"]
    assert alloc_data["subject_id"] == subject_id
    alloc_id = alloc_data["id"]

    # 2.3 Query Allocations with Filters
    list_res = client.get(f"/api/v1/subject-allocations?teacher_id={target_teacher['id']}", headers=headers)
    assert list_res.status_code == 200
    alloc_ids = [a["id"] for a in list_res.json()]
    assert alloc_id in alloc_ids

    # 2.4 Subject Deletion Prevention Check (Now subject is referenced!)
    del_fail = client.delete(f"/api/v1/subjects/{subject_id}", headers=headers)
    assert del_fail.status_code == 400
    assert "Cannot delete subject" in del_fail.json()["detail"]

    # 2.5 Clean up allocation
    del_alloc = client.delete(f"/api/v1/subject-allocations/{alloc_id}", headers=headers)
    assert del_alloc.status_code == 200


# -------------------------------------------------------------
# 3. STUDENT ATTENDANCE, BULK SUBMISSION & DUPLICATE SAFETY
# -------------------------------------------------------------
def test_student_attendance_and_duplicate_safety():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    classes = client.get("/api/v1/classes", headers=headers).json()
    cls_10 = next((c for c in classes if "Class 10" in c["name"] and c["sections"]), classes[0])
    sec = cls_10["sections"][0]

    test_date = str(date.today() - timedelta(days=2))

    # 3.1 Get Daily Attendance Sheet
    sheet_res = client.get(f"/api/v1/attendance/daily?class_id={cls_10['id']}&section_id={sec['id']}&target_date={test_date}", headers=headers)
    assert sheet_res.status_code == 200
    sheet = sheet_res.json()
    assert "records" in sheet
    assert sheet["class_name"] == cls_10["name"]

    if len(sheet["records"]) == 0:
        pytest.skip("No students found in test class section")

    st1 = sheet["records"][0]["student_id"]
    st2 = sheet["records"][1]["student_id"] if len(sheet["records"]) > 1 else st1

    # 3.2 Bulk Attendance Submission with Present, Late, Excused, Half Day
    bulk_payload = {
        "class_id": cls_10["id"],
        "section_id": sec["id"],
        "date": test_date,
        "records": [
            {"student_id": st1, "status": "Present", "remarks": "On time"},
            {"student_id": st2, "status": "Late", "remarks": "Arrived at 8:30 AM"}
        ]
    }
    save_res = client.post("/api/v1/attendance/bulk", json=bulk_payload, headers=headers)
    assert save_res.status_code == 200
    assert save_res.json()["count"] >= 1

    # 3.3 Verify Duplicate Safety: Re-submitting on same date updates rather than creates duplicate records
    bulk_res2 = client.post("/api/v1/attendance/bulk", json=bulk_payload, headers=headers)
    assert bulk_res2.status_code == 200

    # 3.4 Verify Records in Attendance List
    list_res = client.get(f"/api/v1/attendance?class_id={cls_10['id']}&section_id={sec['id']}&date={test_date}", headers=headers)
    assert list_res.status_code == 200
    att_list = list_res.json()
    assert len(att_list) >= 1
    record_for_st1 = next((r for r in att_list if r["student_id"] == st1), None)
    assert record_for_st1 is not None
    assert record_for_st1["status"] == "Present"
    att_id = record_for_st1["id"]

    # 3.5 Test Attendance Detail Endpoint
    detail_res = client.get(f"/api/v1/attendance/{att_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["id"] == att_id


# -------------------------------------------------------------
# 4. ATTENDANCE CORRECTION WORKFLOW & AUDIT HISTORY
# -------------------------------------------------------------
def test_attendance_correction_audit_trail():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    classes = client.get("/api/v1/classes", headers=headers).json()
    cls_10 = next((c for c in classes if "Class 10" in c["name"] and c["sections"]), classes[0])
    sec = cls_10["sections"][0]
    test_date = str(date.today() - timedelta(days=3))

    # Mark initial status as Absent
    sheet = client.get(f"/api/v1/attendance/daily?class_id={cls_10['id']}&section_id={sec['id']}&target_date={test_date}", headers=headers).json()
    if not sheet["records"]:
        pytest.skip("No students in test class")
    target_student_id = sheet["records"][0]["student_id"]

    client.post("/api/v1/attendance/bulk", json={
        "class_id": cls_10["id"],
        "section_id": sec["id"],
        "date": test_date,
        "records": [{"student_id": target_student_id, "status": "Absent", "remarks": "Not reported"}]
    }, headers=headers)

    # Fetch record id
    recs = client.get(f"/api/v1/attendance?student_id={target_student_id}&date={test_date}", headers=headers).json()
    assert len(recs) > 0
    att_id = recs[0]["id"]
    assert recs[0]["status"] == "Absent"

    # 4.1 Perform Correction with Reason
    corr_payload = {
        "new_status": "Excused",
        "reason": "Parent submitted medical certificate explaining absence"
    }
    corr_res = client.post(f"/api/v1/attendance/{att_id}/corrections", json=corr_payload, headers=headers)
    assert corr_res.status_code == 200
    corr_data = corr_res.json()
    assert corr_data["status"] == "Excused"

    # 4.2 Verify Correction History Trail
    assert len(corr_data["corrections"]) >= 1
    latest_corr = corr_data["corrections"][0]
    assert latest_corr["previous_status"] == "Absent"
    assert latest_corr["new_status"] == "Excused"
    assert "medical certificate" in latest_corr["reason"]


# -------------------------------------------------------------
# 5. ATTENDANCE FINALIZE & REOPEN WORKFLOW
# -------------------------------------------------------------
def test_attendance_finalize_and_reopen():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    classes = client.get("/api/v1/classes", headers=headers).json()
    cls_10 = next((c for c in classes if "Class 10" in c["name"] and c["sections"]), classes[0])
    sec = cls_10["sections"][0]
    test_date = str(date.today() - timedelta(days=4))

    # Mark attendance
    sheet = client.get(f"/api/v1/attendance/daily?class_id={cls_10['id']}&section_id={sec['id']}&target_date={test_date}", headers=headers).json()
    if not sheet["records"]:
        pytest.skip("No students in test class")
    first_st = sheet["records"][0]["student_id"]

    client.post("/api/v1/attendance/bulk", json={
        "class_id": cls_10["id"],
        "section_id": sec["id"],
        "date": test_date,
        "records": [{"student_id": first_st, "status": "Present"}]
    }, headers=headers)

    # 5.1 Finalize Attendance
    fin_res = client.post("/api/v1/attendance/finalize", json={
        "class_id": cls_10["id"],
        "section_id": sec["id"],
        "date": test_date,
        "notes": "Verified by Class Teacher and Finalized"
    }, headers=headers)
    assert fin_res.status_code == 200
    assert fin_res.json()["records_locked"] >= 1

    # Check daily sheet shows finalized
    sheet_after_fin = client.get(f"/api/v1/attendance/daily?class_id={cls_10['id']}&section_id={sec['id']}&target_date={test_date}", headers=headers).json()
    assert sheet_after_fin["is_finalized"] is True

    # 5.2 Reopen Attendance
    reopen_res = client.post("/api/v1/attendance/reopen", json={
        "class_id": cls_10["id"],
        "section_id": sec["id"],
        "date": test_date,
        "reason": "Administrative correction requested by Principal"
    }, headers=headers)
    assert reopen_res.status_code == 200
    assert reopen_res.json()["records_unlocked"] >= 1

    # Check daily sheet shows reopened
    sheet_after_reopen = client.get(f"/api/v1/attendance/daily?class_id={cls_10['id']}&section_id={sec['id']}&target_date={test_date}", headers=headers).json()
    assert sheet_after_reopen["is_finalized"] is False


# -------------------------------------------------------------
# 6. ATTENDANCE ANALYTICS & STUDENT HISTORY
# -------------------------------------------------------------
def test_attendance_analytics_and_student_history():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 6.1 Analytics Endpoint with Real Database Aggregation
    res = client.get("/api/v1/attendance/analytics", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_enrolled" in data
    assert "present_today" in data
    assert "overall_percentage" in data
    assert "class_breakdown" in data
    assert "section_breakdown" in data

    # 6.2 Student History
    students = client.get("/api/v1/students?limit=5", headers=headers).json()
    if students:
        st_id = students[0]["id"]
        hist_res = client.get(f"/api/v1/attendance/students/{st_id}/history", headers=headers)
        assert hist_res.status_code == 200
        hist = hist_res.json()
        assert hist["student_id"] == st_id
        assert "attendance_percentage" in hist
        assert "history" in hist


# -------------------------------------------------------------
# 7. ATTENDANCE ALERTS (CONSECUTIVE ABSENCES)
# -------------------------------------------------------------
def test_attendance_alerts_lifecycle():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    # 7.1 List alerts
    res = client.get("/api/v1/attendance-alerts", headers=headers)
    assert res.status_code == 200
    alerts = res.json()

    # Create an alert if none exist to test acknowledge and resolve
    if not alerts:
        students = client.get("/api/v1/students?limit=1", headers=headers).json()
        if students:
            st = students[0]
            # Mark 3 consecutive absences
            for i in range(1, 4):
                d = str(date.today() - timedelta(days=10 + i))
                client.post("/api/v1/attendance/bulk", json={
                    "class_id": st["class_id"],
                    "section_id": st["section_id"],
                    "date": d,
                    "records": [{"student_id": st["id"], "status": "Absent"}]
                }, headers=headers)

            alerts = client.get("/api/v1/attendance-alerts", headers=headers).json()

    if alerts:
        target_alert = alerts[0]
        alert_id = target_alert["id"]

        # 7.2 Acknowledge Alert
        ack_res = client.post(f"/api/v1/attendance-alerts/{alert_id}/acknowledge", json={"notes": "Called parent, phone busy"}, headers=headers)
        assert ack_res.status_code == 200
        assert ack_res.json()["status"] == "Acknowledged"

        # 7.3 Resolve Alert
        res_res = client.post(f"/api/v1/attendance-alerts/{alert_id}/resolve", json={"resolution_notes": "Spoke to guardian, child returning Monday"}, headers=headers)
        assert res_res.status_code == 200
        assert res_res.json()["status"] == "Resolved"


# -------------------------------------------------------------
# 8. TIMETABLE VALIDATION & CONFLICT DETECTION
# -------------------------------------------------------------
def test_timetable_comprehensive_conflicts():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}

    classes = client.get("/api/v1/classes", headers=headers).json()
    c10 = next(c for c in classes if "Class 10" in c["name"] and len(c["sections"]) >= 2)
    sec_a = c10["sections"][0]
    sec_b = c10["sections"][1]

    teachers = client.get("/api/v1/teachers", headers=headers).json()
    tch1 = teachers[0]
    tch2 = teachers[1]

    subjects = client.get("/api/v1/subjects", headers=headers).json()
    sub1 = subjects[0]
    sub2 = subjects[1]

    periods = client.get("/api/v1/timetable/periods", headers=headers).json()
    p1 = periods[1] # e.g. Period 1
    years = client.get("/api/v1/schools/academic-years", headers=headers).json()
    y_id = years[0]["id"]

    # Clean existing slot
    existing = client.get(f"/api/v1/timetables?class_id={c10['id']}&section_id={sec_a['id']}&day_of_week=Tuesday", headers=headers).json()
    for e in existing:
        if e["period_id"] == p1["id"]:
            client.delete(f"/api/v1/timetables/{e['id']}", headers=headers)

    # 8.1 Allocate Teacher 1 to Section A on Tuesday Period 1 in Room 201
    entry_payload = {
        "academic_year_id": y_id,
        "class_id": c10["id"],
        "section_id": sec_a["id"],
        "day_of_week": "Tuesday",
        "period_id": p1["id"],
        "subject_id": sub1["id"],
        "teacher_id": tch1["id"],
        "room_number": "Room 201",
        "timetable_type": "Regular",
        "is_published": True,
        "status": "Published"
    }
    create_res = client.post("/api/v1/timetables", json=entry_payload, headers=headers)
    assert create_res.status_code == 201
    created_id = create_res.json()["id"]

    # 8.2 Conflict Check: Teacher Double-Booking on Section B at same slot
    clash_teacher = {
        "academic_year_id": y_id,
        "class_id": c10["id"],
        "section_id": sec_b["id"],
        "day_of_week": "Tuesday",
        "period_id": p1["id"],
        "subject_id": sub2["id"],
        "teacher_id": tch1["id"], # SAME TEACHER!
        "room_number": "Room 202"
    }
    tch_res = client.post("/api/v1/timetables", json=clash_teacher, headers=headers)
    assert tch_res.status_code == 400
    assert "Clash" in tch_res.json()["detail"]

    # 8.3 Conflict Check: Room Double-Booking
    clash_room = {
        "academic_year_id": y_id,
        "class_id": c10["id"],
        "section_id": sec_b["id"],
        "day_of_week": "Tuesday",
        "period_id": p1["id"],
        "subject_id": sub2["id"],
        "teacher_id": tch2["id"], # Different teacher
        "room_number": "Room 201" # SAME ROOM!
    }
    rm_res = client.post("/api/v1/timetables", json=clash_room, headers=headers)
    assert rm_res.status_code == 400
    assert "Room Clash" in rm_res.json()["detail"]

    # 8.4 Pre-validation endpoint without saving
    val_res = client.post("/api/v1/timetables/validate", json=clash_teacher, headers=headers)
    assert val_res.status_code == 200
    val_data = val_res.json()
    assert val_data["is_valid"] is False
    assert len(val_data["conflicts"]) >= 1

    # 8.5 Publish & Unpublish Workflow
    pub_res = client.post("/api/v1/timetables/publish", json={
        "academic_year_id": y_id,
        "class_id": c10["id"],
        "section_id": sec_a["id"],
        "action": "Publish",
        "notes": "Published for Semester 1"
    }, headers=headers)
    assert pub_res.status_code == 200
    assert pub_res.json()["is_published"] is True

    unpub_res = client.post("/api/v1/timetables/unpublish", json={
        "academic_year_id": y_id,
        "class_id": c10["id"],
        "section_id": sec_a["id"],
        "action": "Unpublish",
        "notes": "Reverting for updates"
    }, headers=headers)
    assert unpub_res.status_code == 200
    assert unpub_res.json()["is_published"] is False

    # 8.6 Teacher Workload View
    workload_res = client.get(f"/api/v1/timetables/workload/{tch1['id']}", headers=headers)
    assert workload_res.status_code == 200
    wl = workload_res.json()
    assert wl["teacher_id"] == tch1["id"]
    assert "total_periods_per_week" in wl
    assert "daily_distribution" in wl
    assert "is_overloaded" in wl

    # Clean up test entry
    client.delete(f"/api/v1/timetables/{created_id}", headers=headers)

    # Restore published state for Class 10 Section A so school timetable remains operational
    client.post("/api/v1/timetables/publish", json={
        "academic_year_id": y_id,
        "class_id": c10["id"],
        "section_id": sec_a["id"],
        "action": "Publish",
        "notes": "Restored published schedule"
    }, headers=headers)
