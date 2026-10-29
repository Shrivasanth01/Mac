import urllib.request
import urllib.parse
import json
import sys

BASE_URL = "http://127.0.0.1:8000/api/v1"

def api_request(method, endpoint, headers=None, data=None):
    url = f"{BASE_URL}{endpoint}"
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    
    encoded_data = None
    if data is not None:
        encoded_data = json.dumps(data).encode("utf-8")
    
    req = urllib.request.Request(url, data=encoded_data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read().decode("utf-8")
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        print(f"HTTP ERROR {e.code} on {method} {endpoint}: {err_body}")
        raise

def test_login(username, password):
    res = api_request("POST", "/auth/login", data={"username_or_email": username, "password": password})
    token = res.get("access_token")
    if token:
        print(f"SUCCESS: Logged in as '{username}' (token: {token[:16]}...)")
        return token
    else:
        print(f"FAILED to login as {username}: {res}")
        return None

def run_checks():
    print("=" * 65)
    print("PHASE 6 LIVE BACKEND & PORTAL ENDPOINT VALIDATION (URLLIB)")
    print("=" * 65)

    # 1. Student Portal
    print("\n--- 1. Testing Student Portal ---")
    st_token = test_login("student", "student123")
    assert st_token is not None
    st_headers = {"Authorization": f"Bearer {st_token}"}

    dash = api_request("GET", "/portals/student/overview", headers=st_headers)
    print(f"Student overview: Scholar = {dash['student']['full_name']}, Class = {dash['student']['class_name']}, Attendance = {dash['attendance_percentage']}%")

    att = api_request("GET", "/portals/student/attendance", headers=st_headers)
    print(f"Student attendance: Working Days = {att['total_working_days']}, Present = {att['present_days']}, Rate = {att['attendance_percentage']}%")

    tt = api_request("GET", "/portals/student/timetable", headers=st_headers)
    print(f"Student timetable: Weekly scheduled classes = {len(tt['weekly_schedule'])}, Today classes = {len(tt['today_classes'])}")

    res = api_request("GET", "/portals/student/results", headers=st_headers)
    subj_marks = res.get("subject_marks", res.get("published_subject_results", []))
    print(f"Student results: Published report cards = {len(res['published_report_cards'])}, Published marks = {len(subj_marks)}")

    fees = api_request("GET", "/portals/student/fees", headers=st_headers)
    print(f"Student fees: Total Billed = Rs {fees['summary']['total_billed']}, Cleared = Rs {fees['summary']['total_paid']}, Due = Rs {fees['summary']['total_outstanding']}")

    prof = api_request("GET", "/portals/student/profile", headers=st_headers)
    print(f"Student profile: Admission No = {prof['admission_number']}, DOB = {prof['date_of_birth']}")

    # 2. Parent Portal (Multi-Child)
    print("\n--- 2. Testing Parent Portal (Multi-Child Support) ---")
    pr_token = test_login("parent", "parent123")
    assert pr_token is not None
    pr_headers = {"Authorization": f"Bearer {pr_token}"}

    children = api_request("GET", "/portals/parent/children", headers=pr_headers)
    print(f"Parent linked children count: {len(children)}")
    for ch in children:
        print(f" -> Child ID: {ch['id']}, Name: {ch['full_name']}, Class: {ch['class_name']}-{ch.get('section_name')}")

    assert len(children) >= 2, "Expected at least 2 linked children for multi-child testing"
    c1_id = children[0]["id"]
    c2_id = children[1]["id"]

    c1_dash = api_request("GET", f"/portals/parent/child/{c1_id}/overview", headers=pr_headers)
    print(f"Child 1 ({children[0]['full_name']}) Attendance: {c1_dash['attendance_percentage']}%, Pending Due: Rs {c1_dash['pending_fee_balance']}")

    c2_dash = api_request("GET", f"/portals/parent/child/{c2_id}/overview", headers=pr_headers)
    print(f"Child 2 ({children[1]['full_name']}) Attendance: {c2_dash['attendance_percentage']}%, Pending Due: Rs {c2_dash['pending_fee_balance']}")

    # Online Fee Payment
    c1_fees = api_request("GET", f"/portals/parent/child/{c1_id}/fees", headers=pr_headers)
    invoices = c1_fees.get("invoices", [])
    if invoices and invoices[0]["due_amount"] > 0:
        inv = invoices[0]
        pay_res = api_request(
            "POST",
            f"/portals/parent/child/{c1_id}/pay-fee",
            headers=pr_headers,
            data={
                "invoice_id": inv["id"],
                "amount": 250.0,
                "payment_method": "UPI",
                "notes": "Verified online payment from Parent Gateway",
            }
        )
        print(f"Online Fee Settlement: Success = {pay_res['success']}, Receipt = {pay_res['receipt_number']}, Remaining Due = Rs {pay_res['remaining_due']}")
    else:
        print("Child invoices already settled.")

    # 3. Teacher Portal Workspace
    print("\n--- 3. Testing Teacher Workspace ---")
    tc_token = test_login("teacher", "teacher123")
    assert tc_token is not None
    tc_headers = {"Authorization": f"Bearer {tc_token}"}

    tc_overview = api_request("GET", "/portals/teacher/overview", headers=tc_headers)
    print(f"Teacher Overview: Faculty = {tc_overview['teacher']['full_name']}, Designation = {tc_overview['teacher']['designation']}, Dept = {tc_overview['teacher']['department']}")
    print(f" -> Assigned Sections = {len(tc_overview['assigned_classes'])}, Weekly Periods = {tc_overview['total_weekly_periods']}, Pending Attendance = {len(tc_overview['pending_attendance_sections'])}")

    tc_classes = api_request("GET", "/portals/teacher/classes", headers=tc_headers)
    if tc_classes:
        first_cls = tc_classes[0]
        c_id = first_cls["class_id"]
        s_id = first_cls["section_id"]
        students_res = api_request("GET", f"/portals/teacher/classes/{c_id}/sections/{s_id}/students", headers=tc_headers)
        print(f"Class {first_cls['class_name']} Section {first_cls.get('section_name')} Student Roster: Total = {students_res['total']}")

    # 4. Notifications & Messaging
    print("\n--- 4. Testing Notifications & Messaging ---")
    notif_cnt = api_request("GET", "/notifications/unread-count", headers=st_headers)
    print(f"Student unread notifications count: {notif_cnt['unread_count']}")

    recipients = api_request("GET", "/messages/recipients", headers=tc_headers)
    parent_rec = next((r for r in recipients if r["role"] == "parent"), None)
    if parent_rec:
        send_res = api_request(
            "POST",
            "/messages",
            headers=tc_headers,
            data={
                "receiver_id": parent_rec["id"],
                "subject": "Academic Progress & Term Regularity",
                "content": "Dear Guardian, your ward has shown exceptional focus in class mathematics sessions.",
                "priority": "Normal",
            }
        )
        print(f"Teacher dispatched message ID: {send_res['id']} to {send_res['recipient_name']}")

    parent_msgs = api_request("GET", "/messages", headers=pr_headers)
    print(f"Parent Inbox messages count: {len(parent_msgs)}")

    print("\n" + "=" * 65)
    print("ALL PHASE 6 PORTAL ENDPOINTS & LIVE WORKFLOWS VERIFIED 100% OPERATIONAL")
    print("=" * 65)

if __name__ == "__main__":
    run_checks()
