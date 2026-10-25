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


def test_list_fee_structures(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    res = client.get("/api/v1/fees/structures", headers=headers)
    assert res.status_code == 200
    structures = res.json()
    assert len(structures) >= 1
    sec_fee = next((s for s in structures if "Senior Secondary" in s["name"]), None)
    assert sec_fee is not None
    assert sec_fee["total_amount"] == 45000.0
    assert len(sec_fee["items"]) == 5


def test_create_fee_structure(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    payload = {
        "name": "Primary Wing Annual Fee 2026-27",
        "frequency": "Quarterly",
        "items": [
            {"fee_category": "Tuition", "name": "Primary Tuition", "amount": 20000.0},
            {"fee_category": "Activities", "name": "Sports & Play", "amount": 5000.0}
        ]
    }
    res = client.post("/api/v1/fees/structures", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == payload["name"]
    assert data["total_amount"] == 25000.0
    assert len(data["items"]) == 2


def test_list_invoices(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    res = client.get("/api/v1/fees/invoices", headers=headers)
    assert res.status_code == 200
    invoices = res.json()
    assert len(invoices) >= 2
    
    paid_inv = next((i for i in invoices if i["invoice_number"] == "INV-2026-0001"), None)
    assert paid_inv is not None
    assert paid_inv["status"] == "Paid"
    assert paid_inv["due_amount"] == 0.0

    partial_inv = next((i for i in invoices if i["invoice_number"] == "INV-2026-0002"), None)
    assert partial_inv is not None
    assert partial_inv["status"] in ["Partially Paid", "Paid"]
    assert partial_inv["paid_amount"] >= 20000.0
    assert partial_inv["total_amount"] == 45000.0


def test_create_invoice(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    # Get a student
    students = client.get("/api/v1/students", headers=headers).json()
    student = students[0]

    payload = {
        "student_id": student["id"],
        "title": "Annual Examination & Assessment Fee",
        "due_date": "2026-11-30",
        "discount_amount": 500.0,
        "late_fee_amount": 0.0,
        "items": [
            {"fee_category": "Examination", "description": "CBSE Board Assessment", "amount": 3500.0},
            {"fee_category": "Laboratory", "description": "Practical Exam Kit", "amount": 1500.0}
        ]
    }
    res = client.post("/api/v1/fees/invoices", json=payload, headers=headers)
    assert res.status_code == 201
    data = res.json()
    assert data["subtotal_amount"] == 5000.0
    assert data["discount_amount"] == 500.0
    assert data["total_amount"] == 4500.0
    assert data["due_amount"] == 4500.0
    assert data["status"] == "Unpaid"


def test_record_payment_and_receipt(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    students = client.get("/api/v1/students", headers=headers).json()
    student = students[0]

    # Create fresh invoice for payment test
    inv_payload = {
        "student_id": student["id"],
        "title": "Special Skill Development Fee",
        "due_date": "2026-12-15",
        "discount_amount": 0.0,
        "late_fee_amount": 0.0,
        "items": [
            {"fee_category": "Activities", "description": "Robotics & AI Lab", "amount": 15000.0}
        ]
    }
    inv_res = client.post("/api/v1/fees/invoices", json=inv_payload, headers=headers)
    assert inv_res.status_code == 201
    target_inv = inv_res.json()

    # Collect ₹10,000 payment on this invoice
    pay_payload = {
        "invoice_id": target_inv["id"],
        "amount": 10000.0,
        "payment_method": "UPI",
        "transaction_reference": "UPI/772991024/TEST",
        "notes": "Installment 1 collected"
    }
    pay_res = client.post("/api/v1/fees/payments", json=pay_payload, headers=headers)
    assert pay_res.status_code == 201
    payment = pay_res.json()
    assert payment["receipt_number"].startswith("REC-")
    assert payment["amount"] == 10000.0

    # Verify invoice balance updated
    updated_inv = client.get(f"/api/v1/fees/invoices?search={target_inv['invoice_number']}", headers=headers).json()[0]
    assert updated_inv["paid_amount"] == 10000.0
    assert updated_inv["due_amount"] == 5000.0
    assert updated_inv["status"] == "Partially Paid"


def test_prevent_overpayment(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    invoices = client.get("/api/v1/fees/invoices", headers=headers).json()
    paid_inv = next(i for i in invoices if i["status"] == "Paid")

    # Attempt to pay on already settled invoice
    res = client.post(
        "/api/v1/fees/payments",
        json={"invoice_id": paid_inv["id"], "amount": 1000.0, "payment_method": "Cash"},
        headers=headers
    )
    assert res.status_code == 400
    assert "exceeds outstanding balance" in res.json()["detail"]


def test_expenses_and_voucher(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    # List expenses
    res = client.get("/api/v1/fees/expenses", headers=headers)
    assert res.status_code == 200
    expenses = res.json()
    assert len(expenses) >= 4

    # Create new expense voucher
    exp_payload = {
        "category": "Campus Maintenance",
        "title": "Auditorium Sound System Repair",
        "amount": 12500.0,
        "payment_method": "UPI",
        "vendor_name": "Acoustic Pro Audio",
        "notes": "Replaced amplifier tubes and microphone cables"
    }
    create_res = client.post("/api/v1/fees/expenses", json=exp_payload, headers=headers)
    assert create_res.status_code == 201
    data = create_res.json()
    assert data["voucher_number"].startswith("EXP-")
    assert data["amount"] == 12500.0


def test_financial_summary(auth_token):
    headers = {"Authorization": f"Bearer {auth_token}"}
    res = client.get("/api/v1/fees/financial-summary", headers=headers)
    assert res.status_code == 200
    summary = res.json()
    assert summary["total_billed"] > 0
    assert summary["total_collected"] > 0
    assert summary["collection_rate_percentage"] > 0
    assert summary["total_expenses"] > 0
    assert "UPI" in summary["payment_method_distribution"]
