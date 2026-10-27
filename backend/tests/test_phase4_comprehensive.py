import pytest
import os
import sys
import time
from datetime import date, timedelta
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from main import app

client = TestClient(app)

@pytest.fixture
def auth_tokens():
    admin_res = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": "admin@school.edu.in", "password": "admin123"}
    )
    assert admin_res.status_code == 200
    return {"admin": admin_res.json()["access_token"]}


def test_fee_categories_crud(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}

    # 1. List categories
    res = client.get("/api/v1/fee-categories", headers=headers)
    assert res.status_code == 200
    categories = res.json()
    assert len(categories) >= 5

    # 2. Create new category with unique test code
    test_code = f"ROBOTICS_{int(time.time() * 1000) % 100000}"
    payload = {
        "name": "Robotics & AI Lab Fee",
        "code": test_code,
        "description": "Lab consumables and robotic kits",
        "status": "Active"
    }
    res = client.post("/api/v1/fee-categories", json=payload, headers=headers)
    assert res.status_code == 201
    cat_data = res.json()
    assert cat_data["code"] == test_code

    # 3. Duplicate code prevention
    dup_res = client.post("/api/v1/fee-categories", json=payload, headers=headers)
    assert dup_res.status_code == 400
    assert "already exists" in dup_res.json()["detail"]

    # 4. Update category
    upd_res = client.put(f"/api/v1/fee-categories/{cat_data['id']}", json={"description": "Updated description"}, headers=headers)
    assert upd_res.status_code == 200
    assert upd_res.json()["description"] == "Updated description"


def test_fee_structures_and_items(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}

    # 1. Create fee structure with items
    payload = {
        "name": "Grade 10 STEM Science Fee 2026-27",
        "code": "FEE-G10-STEM",
        "frequency": "Quarterly",
        "items": [
            {"fee_category": "Tuition", "name": "Core Science Tuition", "amount": 25000.0, "is_optional": False},
            {"fee_category": "Laboratory", "name": "Advanced Physics & Chemistry Lab", "amount": 7500.0, "is_optional": False},
            {"fee_category": "Library", "name": "Digital STEM Journal Subscription", "amount": 2500.0, "is_optional": False}
        ]
    }
    res = client.post("/api/v1/fee-structures", json=payload, headers=headers)
    assert res.status_code == 201
    fs = res.json()
    assert fs["total_amount"] == 35000.0
    assert len(fs["items"]) == 3

    # 2. Get details
    get_res = client.get(f"/api/v1/fee-structures/{fs['id']}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["name"] == payload["name"]

    # 3. Update structure
    upd_payload = {
        "name": "Grade 10 STEM Science Fee 2026-27 (Revised)",
        "items": [
            {"fee_category": "Tuition", "name": "Core Science Tuition", "amount": 28000.0, "is_optional": False},
            {"fee_category": "Laboratory", "name": "Lab Fee", "amount": 7000.0, "is_optional": False}
        ]
    }
    upd_res = client.put(f"/api/v1/fee-structures/{fs['id']}", json=upd_payload, headers=headers)
    assert upd_res.status_code == 200
    assert upd_res.json()["total_amount"] == 35000.0
    assert len(upd_res.json()["items"]) == 2


def test_student_fee_assignments(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}
    students = client.get("/api/v1/students", headers=headers).json()
    assert len(students) > 0
    target_student = students[0]

    structures = client.get("/api/v1/fee-structures", headers=headers).json()
    assert len(structures) > 0
    target_fs = structures[0]

    # 1. Assign to student
    assign_payload = {
        "student_id": target_student["id"],
        "fee_structure_id": target_fs["id"],
        "notes": "Assigned for term 1"
    }
    res = client.post("/api/v1/fee-assignments", json=assign_payload, headers=headers)
    assert res.status_code in [201, 400] # 400 if already assigned in previous run

    # 2. Bulk assign
    bulk_payload = {
        "class_id": target_student["class_id"],
        "fee_structure_id": target_fs["id"],
        "notes": "Bulk Term Assignment"
    }
    bulk_res = client.post("/api/v1/fee-assignments/bulk", json=bulk_payload, headers=headers)
    assert bulk_res.status_code == 201
    assert "count" in bulk_res.json()

    # 3. List assignments
    list_res = client.get(f"/api/v1/fee-assignments?student_id={target_student['id']}", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1


def test_invoice_lifecycle_and_cancellation(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}
    students = client.get("/api/v1/students", headers=headers).json()
    student = students[0]

    # 1. Create Invoice
    due_date = (date.today() + timedelta(days=20)).isoformat()
    inv_payload = {
        "student_id": student["id"],
        "title": "Semester 2 IT & Computational Thinking Fee",
        "due_date": due_date,
        "discount_amount": 1000.0,
        "scholarship_amount": 500.0,
        "late_fee_amount": 0.0,
        "items": [
            {"fee_category": "Tuition", "description": "IT Instruction", "amount": 15000.0},
            {"fee_category": "Laboratory", "description": "Computer Lab", "amount": 5000.0}
        ]
    }
    res = client.post("/api/v1/invoices", json=inv_payload, headers=headers)
    assert res.status_code == 201
    inv = res.json()
    assert inv["subtotal_amount"] == 20000.0
    assert inv["discount_amount"] == 1000.0
    assert inv["scholarship_amount"] == 500.0
    assert inv["total_amount"] == 18500.0
    assert inv["due_amount"] == 18500.0
    assert inv["status"] == "Issued"

    # 2. Assess Late Fee
    late_res = client.post(f"/api/v1/invoices/{inv['id']}/assess-late-fee", json={"amount": 500.0}, headers=headers)
    assert late_res.status_code == 200
    assert late_res.json()["late_fee_amount"] == 500.0
    assert late_res.json()["total_amount"] == 19000.0

    # 3. Waive Late Fee
    waive_res = client.post(f"/api/v1/invoices/{inv['id']}/waive-late-fee", json={"reason": "Parent medical emergency approved by principal"}, headers=headers)
    assert waive_res.status_code == 200
    assert waive_res.json()["late_fee_amount"] == 0.0
    assert waive_res.json()["total_amount"] == 18500.0

    # 4. Cancel Invoice
    cancel_res = client.post(f"/api/v1/invoices/{inv['id']}/cancel", json={"reason": "Duplicate invoice generation error"}, headers=headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"
    assert cancel_res.json()["due_amount"] == 0.0


def test_payment_recording_and_receipt(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}
    students = client.get("/api/v1/students", headers=headers).json()
    student = students[0]

    # Create active invoice
    due_date = (date.today() + timedelta(days=15)).isoformat()
    inv_res = client.post("/api/v1/invoices", json={
        "student_id": student["id"],
        "title": "Q3 Campus Infrastructure & Development Fee",
        "due_date": due_date,
        "items": [{"fee_category": "Tuition", "description": "Tuition Q3", "amount": 10000.0}]
    }, headers=headers)
    assert inv_res.status_code == 201
    inv = inv_res.json()

    # 1. Prevent Overpayment
    overpay_res = client.post("/api/v1/payments/manual", json={
        "invoice_id": inv["id"],
        "amount": 15000.0,
        "payment_method": "Cash"
    }, headers=headers)
    assert overpay_res.status_code == 400
    assert "exceeds outstanding balance" in overpay_res.json()["detail"]

    # 2. Record Partial Payment (₹4,000)
    pay1_res = client.post("/api/v1/payments/manual", json={
        "invoice_id": inv["id"],
        "amount": 4000.0,
        "payment_method": "UPI",
        "transaction_reference": "UPI/TEST/99812401"
    }, headers=headers)
    assert pay1_res.status_code == 201
    p1 = pay1_res.json()
    assert p1["amount"] == 4000.0
    assert p1["receipt_number"].startswith("REC-")

    # Verify invoice status is Partially Paid
    inv_check = client.get(f"/api/v1/invoices/{inv['id']}", headers=headers).json()
    assert inv_check["status"] == "Partially Paid"
    assert inv_check["paid_amount"] == 4000.0
    assert inv_check["due_amount"] == 6000.0

    # 3. Settle remaining balance (₹6,000)
    pay2_res = client.post("/api/v1/payments/manual", json={
        "invoice_id": inv["id"],
        "amount": 6000.0,
        "payment_method": "Bank Transfer"
    }, headers=headers)
    assert pay2_res.status_code == 201

    inv_final = client.get(f"/api/v1/invoices/{inv['id']}", headers=headers).json()
    assert inv_final["status"] == "Paid"
    assert inv_final["due_amount"] == 0.0

    # 4. Receipt PDF / HTML
    pdf_res = client.get(f"/api/v1/receipts/{p1['id']}/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert "Official Fee Payment Receipt" in pdf_res.text


def test_scholarships_and_student_adjustments(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}
    students = client.get("/api/v1/students", headers=headers).json()
    student = students[0]

    # 1. Apply Scholarship
    sc_payload = {
        "student_id": student["id"],
        "name": "State Talent Olympiad 50% Concession",
        "scholarship_type": "Merit",
        "discount_type": "Percentage",
        "amount": 50.0,
        "applicable_fee_category": "Tuition",
        "reason": "1st Rank in State Science Olympiad"
    }
    res = client.post("/api/v1/scholarships", json=sc_payload, headers=headers)
    assert res.status_code == 201
    sc = res.json()
    assert sc["amount"] == 50.0
    assert sc["status"] == "Approved"

    # 2. Student fee adjustment (Credit note)
    adj_payload = {
        "student_id": student["id"],
        "adjustment_type": "Credit Note",
        "amount": 1500.0,
        "reason": "Adjustment for overcharge in lab manual"
    }
    adj_res = client.post(f"/api/v1/students/{student['id']}/fee-adjustments", json=adj_payload, headers=headers)
    assert adj_res.status_code == 201
    assert adj_res.json()["amount"] == 1500.0

    # 3. Fee Statement
    stmt_res = client.get(f"/api/v1/students/{student['id']}/fee-statement", headers=headers)
    assert stmt_res.status_code == 200
    statement = stmt_res.json()
    assert "total_invoiced" in statement
    assert "total_paid" in statement
    assert "total_outstanding" in statement


def test_refund_lifecycle(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}
    payments = client.get("/api/v1/payments", headers=headers).json()
    assert len(payments) > 0
    p = payments[0]

    # 1. Request Refund
    ref_payload = {
        "payment_id": p["id"],
        "amount": 1000.0,
        "reason": "Duplicate transaction reversal authorized"
    }
    res = client.post("/api/v1/refunds", json=ref_payload, headers=headers)
    assert res.status_code == 201
    ref = res.json()
    assert ref["amount"] == 1000.0
    assert ref["status"] == "Pending"

    # 2. Approve Refund
    appr_res = client.post(f"/api/v1/refunds/{ref['id']}/approve", headers=headers)
    assert appr_res.status_code == 200
    assert appr_res.json()["status"] == "Approved"

    # 3. Process Refund
    proc_res = client.post(f"/api/v1/refunds/{ref['id']}/process", json={"gateway_refund_id": "rfnd_test_998124"}, headers=headers)
    assert proc_res.status_code == 200
    assert proc_res.json()["status"] == "Processed"


def test_gateway_order_and_reports(auth_tokens):
    headers = {"Authorization": f"Bearer {auth_tokens['admin']}"}
    invoices = client.get("/api/v1/invoices", headers=headers).json()
    due_inv = next((i for i in invoices if i["due_amount"] > 0 and i["status"] != "Cancelled"), None)
    if not due_inv:
        # Create one
        students = client.get("/api/v1/students", headers=headers).json()
        due_inv = client.post("/api/v1/invoices", json={
            "student_id": students[0]["id"],
            "title": "Online Gateway Test Invoice",
            "due_date": "2026-12-15",
            "items": [{"fee_category": "Tuition", "description": "Tuition", "amount": 5000.0}]
        }, headers=headers).json()

    # 1. Create Gateway Order
    order_res = client.post("/api/v1/payments/gateway/order", json={"invoice_id": due_inv["id"]}, headers=headers)
    assert order_res.status_code == 200
    order_data = order_res.json()
    assert "order_id" in order_data
    assert order_data["amount"] == due_inv["due_amount"]

    # 2. Verify Payment
    verify_res = client.post("/api/v1/payments/gateway/verify", json={
        "order_id": order_data["order_id"],
        "payment_id": f"pay_{order_data['order_id']}",
        "signature": "sig_test_valid_signature_hash"
    }, headers=headers)
    assert verify_res.status_code == 200
    assert verify_res.json()["verified"] is True

    # 3. Finance Dashboard & Reports
    dash_res = client.get("/api/v1/finance/dashboard", headers=headers)
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert dash["total_fees_assessed"] > 0
    assert dash["total_fees_collected"] > 0
    assert len(dash["class_wise_collection"]) > 0

    # 4. Collection Report
    coll_res = client.get("/api/v1/finance/reports/collections", headers=headers)
    assert coll_res.status_code == 200
    assert coll_res.json()["total_collections"] > 0

    # 5. Outstanding Report
    out_res = client.get("/api/v1/finance/reports/outstanding", headers=headers)
    assert out_res.status_code == 200
    assert "total_outstanding" in out_res.json()

    # 6. Reconciliation Report
    rec_res = client.get("/api/v1/finance/reports/reconciliation", headers=headers)
    assert rec_res.status_code == 200
    assert "total_recorded_payments" in rec_res.json()
