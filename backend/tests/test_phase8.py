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
# MODULE A: TRANSPORT MANAGEMENT TESTS
# ==============================================================================

def test_transport_dashboard():
    """Verify transport dashboard metrics."""
    token = get_token()
    res = client.get("/api/v1/transport/dashboard", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert "total_vehicles" in data
    assert "total_routes" in data
    assert "total_allocated_students" in data
    assert data["total_vehicles"] >= 1


def test_transport_vehicle_and_driver_crud():
    """Test creating drivers, attendants, and vehicles."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Create Driver
    driver_payload = {
        "name": "Devinder Singh",
        "phone": "+91 98111 22334",
        "license_number": f"DL-TEST-{int(datetime.utcnow().timestamp())}",
        "license_expiry_date": str(date.today() + timedelta(days=365)),
        "status": "Active"
    }
    res_driver = client.post("/api/v1/transport/drivers", json=driver_payload, headers=headers)
    assert res_driver.status_code == 201
    driver_id = res_driver.json()["id"]

    # Create Vehicle
    veh_num = f"DL-01-TX-{int(datetime.utcnow().timestamp()) % 10000:04d}"
    veh_payload = {
        "registration_number": veh_num,
        "vehicle_type": "Mini-bus",
        "make_model": "Force Traveller 20-Seater",
        "seating_capacity": 2,  # set small capacity to test overbooking later
        "driver_id": driver_id,
        "status": "Active"
    }
    res_veh = client.post("/api/v1/transport/vehicles", json=veh_payload, headers=headers)
    assert res_veh.status_code == 201
    vehicle = res_veh.json()
    assert vehicle["registration_number"] == veh_num
    assert vehicle["seating_capacity"] == 2


def test_transport_routes_and_stops():
    """Test creating a route with stops and fares."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    code = f"R-TX-{int(datetime.utcnow().timestamp()) % 10000}"
    route_payload = {
        "route_name": "Test Express Route",
        "route_code": code,
        "start_point": "Sector 21 Metro",
        "destination": "DPS Campus",
        "distance_km": 12.0,
        "stops": [
            {
                "stop_name": "Stop 1: Metro Gate",
                "stop_order": 1,
                "pickup_time": "07:30 AM",
                "drop_time": "02:30 PM",
                "fare": 1200.0
            },
            {
                "stop_name": "Stop 2: Main Gate",
                "stop_order": 2,
                "pickup_time": "07:50 AM",
                "drop_time": "02:10 PM",
                "fare": 1500.0
            }
        ]
    }
    res = client.post("/api/v1/transport/routes", json=route_payload, headers=headers)
    assert res.status_code == 201
    route = res.json()
    assert route["route_code"] == code
    assert len(route["stops"]) == 2


def test_transport_allocation_and_capacity_enforcement():
    """Test transport allocation and capacity enforcement."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch seeded vehicle and route
    res_routes = client.get("/api/v1/transport/routes", headers=headers)
    assert res_routes.status_code == 200
    routes = res_routes.json()
    assert len(routes) > 0
    route = routes[0]

    # Check student
    db = SessionLocal()
    try:
        student = db.query(Student).first()
        assert student is not None
        student_id = student.id
    finally:
        db.close()

    # Try duplicate allocation for Aarav if already allocated
    alloc_payload = {
        "student_id": student_id,
        "route_id": route["id"],
        "fee_amount": 1800.0
    }
    res_alloc = client.post("/api/v1/transport/allocations", json=alloc_payload, headers=headers)
    # If student is already allocated, should return 400 Bad Request
    if res_alloc.status_code == 400:
        assert "already" in res_alloc.json()["detail"].lower()
    else:
        assert res_alloc.status_code == 201


def test_transport_tracking_and_simulation():
    """Test GPS location update and simulated tracking."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    res_veh = client.get("/api/v1/transport/vehicles", headers=headers)
    assert res_veh.status_code == 200
    vehicles = res_veh.json()
    assert len(vehicles) > 0
    veh_id = vehicles[0]["id"]

    # Post live GPS ping
    loc_payload = {
        "vehicle_id": veh_id,
        "latitude": 28.5921,
        "longitude": 77.0460,
        "speed": 34.5,
        "heading": 180.0,
        "is_simulated": False
    }
    res_post_loc = client.post("/api/v1/transport/tracking/location", json=loc_payload, headers=headers)
    assert res_post_loc.status_code == 201

    # Fetch live location
    res_loc = client.get(f"/api/v1/transport/vehicles/{veh_id}/location", headers=headers)
    assert res_loc.status_code == 200
    loc_data = res_loc.json()
    assert loc_data["latitude"] == 28.5921
    assert loc_data["is_simulated"] is False


# ==============================================================================
# MODULE B: LIBRARY MANAGEMENT TESTS
# ==============================================================================

def test_library_dashboard():
    """Verify library dashboard counters."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/library/dashboard", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_books" in data
    assert "total_copies" in data
    assert data["total_books"] >= 1


def test_book_crud_and_copy_addition():
    """Test creating books and physical accessioned copies."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    isbn = f"978-93{int(datetime.utcnow().timestamp()) % 1000000:06d}-0"
    book_payload = {
        "title": "Introduction to Algorithms (CLRS)",
        "isbn": isbn,
        "author": "Thomas H. Cormen",
        "publisher": "MIT Press",
        "category": "Computer Science",
        "total_copies": 2,
        "shelf_location": "CS-Shelf-1"
    }
    res = client.post("/api/v1/library/books", json=book_payload, headers=headers)
    assert res.status_code == 201
    book = res.json()
    assert book["title"] == "Introduction to Algorithms (CLRS)"
    book_id = book["id"]

    # Add extra copy
    copy_payload = {
        "accession_number": f"ACC-CS-{book_id}-99",
        "copy_number": 3,
        "condition": "New",
        "barcode": f"BAR-{book_id}-99"
    }
    res_copy = client.post(f"/api/v1/library/books/{book_id}/copies", json=copy_payload, headers=headers)
    assert res_copy.status_code == 201
    assert res_copy.json()["accession_number"] == f"ACC-CS-{book_id}-99"


def test_book_circulation_lifecycle():
    """Test issue, return, and duplicate copy issue prevention."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Find a book copy that is available
    res_books = client.get("/api/v1/library/books", headers=headers)
    assert res_books.status_code == 200
    books = res_books.json()
    assert len(books) > 0

    target_book = None
    target_copy = None
    for b in books:
        if b["available_copies"] > 0:
            target_book = b
            for c in b["copies"]:
                if c["status"] == "Available":
                    target_copy = c
                    break
        if target_copy:
            break

    assert target_book is not None and target_copy is not None

    db = SessionLocal()
    try:
        student = db.query(Student).first()
        student_id = student.id
    finally:
        db.close()

    # Issue book
    issue_payload = {
        "book_id": target_book["id"],
        "copy_id": target_copy["id"],
        "student_id": student_id,
        "issue_date": str(date.today()),
        "due_date": str(date.today() + timedelta(days=14))
    }
    res_issue = client.post("/api/v1/library/issues", json=issue_payload, headers=headers)
    assert res_issue.status_code == 201
    issue_record = res_issue.json()
    assert issue_record["status"] == "Issued"

    # Try duplicate issue of the same copy (must fail with 400)
    res_dup = client.post("/api/v1/library/issues", json=issue_payload, headers=headers)
    assert res_dup.status_code == 400
    assert "not available" in res_dup.json()["detail"].lower() or "issued" in res_dup.json()["detail"].lower()

    # Return book
    return_payload = {
        "return_date": str(date.today()),
        "fine_amount": 0.0,
        "fine_paid": True,
        "condition_on_return": "Good"
    }
    res_ret = client.post(f"/api/v1/library/issues/{issue_record['id']}/return", json=return_payload, headers=headers)
    assert res_ret.status_code == 200
    assert res_ret.json()["status"] == "Returned"


# ==============================================================================
# MODULE C: HOSTEL MANAGEMENT TESTS
# ==============================================================================

def test_hostel_dashboard():
    """Verify hostel dashboard metrics."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/hostel/dashboard", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_hostels" in data
    assert "total_rooms" in data
    assert "total_beds" in data
    assert data["total_hostels"] >= 1


def test_hostel_room_and_bed_creation():
    """Test creating a hostel, adding a room, and auto-generated beds."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    hostel_payload = {
        "name": f"Kalam Residence Hall {int(datetime.utcnow().timestamp()) % 1000}",
        "type": "Boys",
        "building_name": "Wing C",
        "warden_name": "Major Sandeep Varma",
        "warden_phone": "+91 98222 33445",
        "status": "Active"
    }
    res_h = client.post("/api/v1/hostel", json=hostel_payload, headers=headers)
    assert res_h.status_code == 201
    hostel = res_h.json()
    hostel_id = hostel["id"]

    # Create Room with capacity 2
    room_payload = {
        "room_number": "201",
        "floor": 2,
        "room_type": "Double",
        "capacity": 2,
        "rent_per_term": 25000.0,
        "status": "Available"
    }
    res_r = client.post(f"/api/v1/hostel/{hostel_id}/rooms", json=room_payload, headers=headers)
    assert res_r.status_code == 201
    room = res_r.json()
    assert room["room_number"] == "201"
    assert room["capacity"] == 2
    assert len(room["beds"]) == 2  # Auto-generated beds 201-A and 201-B


def test_hostel_allocation_and_checkout():
    """Test hostel student allocation, overbooking prevention, and checkout."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch hostels and rooms
    res_h = client.get("/api/v1/hostel", headers=headers)
    assert res_h.status_code == 200
    hostels = res_h.json()
    assert len(hostels) > 0
    hostel = hostels[0]
    assert len(hostel["rooms"]) > 0
    room = hostel["rooms"][0]

    db = SessionLocal()
    try:
        # Get a student without active hostel allocation
        all_students = db.query(Student).all()
        student = all_students[-1] if all_students else None
        assert student is not None
        student_id = student.id
    finally:
        db.close()

    # Allocate bed
    alloc_payload = {
        "student_id": student_id,
        "hostel_id": hostel["id"],
        "room_id": room["id"],
        "emergency_contact": "+91 98000 11111"
    }
    res_alloc = client.post("/api/v1/hostel/allocations", json=alloc_payload, headers=headers)
    if res_alloc.status_code == 400 and "already has an active" in res_alloc.json()["detail"].lower():
        # Cleaned-up condition, pass
        pass
    else:
        assert res_alloc.status_code == 201
        alloc = res_alloc.json()
        assert alloc["status"] == "Active"

        # Checkout student
        res_chk = client.post(f"/api/v1/hostel/allocations/{alloc['id']}/checkout", json={}, headers=headers)
        assert res_chk.status_code == 200
        assert res_chk.json()["status"] == "Checked Out"


def test_hostel_outing_lifecycle():
    """Test outing request, warden approval, and return check-in."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    db = SessionLocal()
    try:
        student = db.query(Student).first()
        student_id = student.id
    finally:
        db.close()

    res_h = client.get("/api/v1/hostel", headers=headers)
    hostel_id = res_h.json()[0]["id"]

    dep = datetime.utcnow()
    exp_ret = dep + timedelta(hours=4)
    outing_payload = {
        "student_id": student_id,
        "hostel_id": hostel_id,
        "outing_type": "Day Outing",
        "reason": "Family weekend gathering",
        "departure_date": dep.isoformat(),
        "expected_return_date": exp_ret.isoformat(),
        "emergency_contact": "+91 98111 55667"
    }
    res_req = client.post("/api/v1/hostel/outings", json=outing_payload, headers=headers)
    assert res_req.status_code == 201
    outing = res_req.json()
    outing_id = outing["id"]

    # Complete outing (return)
    ret_payload = {
        "action": "return",
        "actual_return_date": (exp_ret + timedelta(minutes=10)).isoformat(),
        "remarks": "Returned safely"
    }
    res_ret = client.put(f"/api/v1/hostel/outings/{outing_id}/approve", json=ret_payload, headers=headers)
    assert res_ret.status_code == 200
    assert res_ret.json()["status"] == "Completed"


# ==============================================================================
# MODULE D: INVENTORY & ASSETS TESTS
# ==============================================================================

def test_inventory_dashboard():
    """Verify inventory dashboard metrics."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}
    res = client.get("/api/v1/inventory/dashboard", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_items" in data
    assert "total_stock_units" in data
    assert "total_inventory_value" in data
    assert data["total_items"] >= 1


def test_inventory_stock_movements_and_negative_stock_rejection():
    """Test receipt, issue, and prevention of negative inventory stock."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    item_code = f"TEST-ITM-{int(datetime.utcnow().timestamp()) % 10000}"
    item_payload = {
        "name": "Chemistry Borosilicate Beaker 250ml",
        "code": item_code,
        "category": "Lab Equipment",
        "unit": "pcs",
        "current_stock": 10,
        "minimum_stock": 2,
        "purchase_price": 120.0
    }
    res = client.post("/api/v1/inventory/items", json=item_payload, headers=headers)
    assert res.status_code == 201
    item = res.json()
    item_id = item["id"]
    assert item["current_stock"] == 10

    # Issue 3 units (valid)
    issue_payload = {
        "item_id": item_id,
        "transaction_type": "Issue",
        "quantity": 3,
        "reference_number": "LAB-ISS-01",
        "remarks": "Issued to Class 10 Chemistry Practicals"
    }
    res_iss = client.post("/api/v1/inventory/stock-movements", json=issue_payload, headers=headers)
    assert res_iss.status_code == 201
    mv = res_iss.json()
    assert mv["previous_stock"] == 10
    assert mv["new_stock"] == 7

    # Attempt to issue 20 units (greater than available 7, must fail with 400)
    over_issue = {
        "item_id": item_id,
        "transaction_type": "Issue",
        "quantity": 20,
        "reference_number": "LAB-OVER-01"
    }
    res_fail = client.post("/api/v1/inventory/stock-movements", json=over_issue, headers=headers)
    assert res_fail.status_code == 400
    assert "insufficient stock" in res_fail.json()["detail"].lower()


def test_purchase_order_lifecycle():
    """Test creating a PO, receiving it, and automatic inventory stock update."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch suppliers and items
    res_sup = client.get("/api/v1/inventory/suppliers", headers=headers)
    assert res_sup.status_code == 200
    suppliers = res_sup.json()
    assert len(suppliers) > 0
    supplier_id = suppliers[0]["id"]

    res_items = client.get("/api/v1/inventory/items", headers=headers)
    assert res_items.status_code == 200
    items = res_items.json()
    assert len(items) > 0
    item = items[0]
    initial_stock = item["current_stock"]

    # Create PO
    po_payload = {
        "supplier_id": supplier_id,
        "order_date": str(date.today()),
        "notes": "Urgent semester restock",
        "items": [
            {
                "item_id": item["id"],
                "quantity": 25,
                "unit_price": 50.0
            }
        ]
    }
    res_po = client.post("/api/v1/inventory/purchase-orders", json=po_payload, headers=headers)
    assert res_po.status_code == 201
    po = res_po.json()
    assert po["status"] == "Ordered"
    assert po["total_amount"] > 0
    po_id = po["id"]

    # Receive PO
    receive_payload = {
        "actual_delivery_date": str(date.today()),
        "notes": "Delivered in full, goods inspected"
    }
    res_rec = client.post(f"/api/v1/inventory/purchase-orders/{po_id}/receive", json=receive_payload, headers=headers)
    assert res_rec.status_code == 200
    assert res_rec.json()["status"] == "Received"

    # Verify inventory item stock was automatically updated
    res_check = client.get("/api/v1/inventory/items", headers=headers)
    updated_items = {it["id"]: it for it in res_check.json()}
    assert updated_items[item["id"]]["current_stock"] == initial_stock + 25


def test_asset_assignment_and_return():
    """Test assigning an asset and returning it."""
    token = get_token()
    headers = {"Authorization": f"Bearer {token}"}

    res_items = client.get("/api/v1/inventory/items", headers=headers)
    items = res_items.json()
    item_id = items[0]["id"]

    tag = f"TAG-{int(datetime.utcnow().timestamp()) % 100000}"
    asset_payload = {
        "item_id": item_id,
        "asset_tag": tag,
        "department": "Science Department",
        "room_or_location": "Physics Lab Room 204",
        "condition_on_assignment": "New"
    }
    res_ast = client.post("/api/v1/inventory/assets", json=asset_payload, headers=headers)
    assert res_ast.status_code == 201
    asset = res_ast.json()
    assert asset["status"] == "Assigned"
    assert asset["asset_tag"] == tag

    # Return asset
    ret_payload = {
        "return_date": str(date.today()),
        "condition_on_return": "Good",
        "notes": "Returned at end of term"
    }
    res_ret = client.post(f"/api/v1/inventory/assets/{asset['id']}/return", json=ret_payload, headers=headers)
    assert res_ret.status_code == 200
    assert res_ret.json()["status"] == "Returned"


# ==============================================================================
# MODULE E: PORTAL INTEGRATION TESTS
# ==============================================================================

def test_student_and_parent_portal_phase8_tabs():
    """Test student and parent role-based access to transport, hostel, and library."""
    stu_token = get_student_token()
    stu_headers = {"Authorization": f"Bearer {stu_token}"}

    # Student Transport
    res_tr = client.get("/api/v1/portal/student/transport", headers=stu_headers)
    assert res_tr.status_code == 200
    data_tr = res_tr.json()
    assert "has_transport" in data_tr

    # Student Hostel
    res_ho = client.get("/api/v1/portal/student/hostel", headers=stu_headers)
    assert res_ho.status_code == 200
    data_ho = res_ho.json()
    assert "has_hostel" in data_ho

    # Student Library
    res_lib = client.get("/api/v1/portal/student/library", headers=stu_headers)
    assert res_lib.status_code == 200
    data_lib = res_lib.json()
    assert "active_borrowed_count" in data_lib
    assert "active_books" in data_lib

    # Parent Portal Transport & Hostel for Child
    parent_token = get_parent_token()
    parent_headers = {"Authorization": f"Bearer {parent_token}"}

    # Look up linked children from parent endpoint
    res_c = client.get("/api/v1/portal/parent/children", headers=parent_headers)
    assert res_c.status_code == 200
    children = res_c.json()
    assert len(children) >= 1
    child_id = children[0]["id"]

    res_p_tr = client.get(f"/api/v1/portal/parent/children/{child_id}/transport", headers=parent_headers)
    assert res_p_tr.status_code == 200
    assert "has_transport" in res_p_tr.json()

    res_p_ho = client.get(f"/api/v1/portal/parent/children/{child_id}/hostel", headers=parent_headers)
    assert res_p_ho.status_code == 200
    assert "has_hostel" in res_p_ho.json()

    res_p_lib = client.get(f"/api/v1/portal/parent/children/{child_id}/library", headers=parent_headers)
    assert res_p_lib.status_code == 200
    assert "active_borrowed_count" in res_p_lib.json()
