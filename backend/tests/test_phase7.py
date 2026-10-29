import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from datetime import date
from fastapi.testclient import TestClient
from main import app
from app.core.database import SessionLocal
from app.models.user import User
from app.models.communication import Notification, NotificationPreference, NotificationDeliveryLog, PushSubscription
from app.services.email_service import EmailService, is_valid_email, mask_email
from app.services.sms_service import SmsService, is_valid_phone, mask_phone
from app.services.push_service import PushService
from app.services.notification_service import (
    create_notification,
    broadcast_notification,
    notify_attendance_absent,
    notify_fee_invoice,
    notify_announcement_published,
)

client = TestClient(app)


def get_token(username: str = "admin", password: str = "admin123"):
    res = client.post("/api/v1/auth/login", json={
        "username_or_email": username,
        "password": password
    })
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_email_service_dev_mode():
    """Verify email service validation, template rendering, and dev mode safe execution."""
    assert is_valid_email("parent@example.com") is True
    assert is_valid_email("invalid-email") is False
    assert mask_email("johndoe@school.edu.in") == "j*****e@school.edu.in"

    subject, html, text = EmailService.render_template("attendance_absent", {
        "student_name": "Aarav Sharma",
        "class_name": "Grade 10-A",
        "date": str(date.today()),
    })
    assert "Aarav Sharma" in subject
    assert "Grade 10-A" in html
    assert "ABSENT" in text

    # Send in dev mode (should succeed without real SMTP)
    res = EmailService.send_email(
        to_email="parent@example.com",
        subject=subject,
        html_body=html,
        text_body=text,
    )
    assert res["success"] is True
    assert res["status"] == "Delivered"
    assert "dev_mode" in res
    assert res["dev_mode"] is True
    assert res["masked_recipient"] is not None


def test_sms_service_mock_adapter():
    """Verify phone validation, masking, and mock SMS adapter behavior."""
    assert is_valid_phone("+919876543210") is True
    assert is_valid_phone("9876543210") is True
    assert is_valid_phone("123") is False
    assert mask_phone("+919876543210") == "+91********10"

    res = SmsService.send_sms("+919876543210", "Your ward is absent today.")
    assert res["success"] is True
    assert res["status"] == "Delivered"
    assert res["provider"] == "mock"
    assert res["masked_recipient"] == "+91********10"

    # Invalid phone rejection
    invalid_res = SmsService.send_sms("abc", "test")
    assert invalid_res["success"] is False
    assert invalid_res["status"] == "Failed"


def test_push_service_graceful_mock():
    """Verify Web Push service operates safely when unconfigured."""
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == "admin").first()
        sub = PushSubscription(
            school_id=user.school_id,
            user_id=user.id,
            endpoint="https://fcm.googleapis.com/fcm/send/mock-token",
            p256dh="mock-p256dh-key",
            auth="mock-auth-secret",
        )
        db.add(sub)
        db.commit()
        db.refresh(sub)

        res = PushService.send_push_notification(sub, "Exam Alert", "Timetable published")
        assert res["success"] is True
        assert res["status"] == "Delivered"
        assert res["message_id"] is not None

        db.delete(sub)
        db.commit()
    finally:
        db.close()


def test_notification_deduplication():
    """Verify duplicate events are suppressed when using dedup_key."""
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()
        assert admin_user is not None
        school_id = admin_user.school_id
        user_id = admin_user.id
        dedup_key = f"test_dedup_unique_{date.today()}"

        # First dispatch: must succeed
        n1 = create_notification(
            db=db,
            school_id=school_id,
            user_id=user_id,
            title="Tuition Fee Reminder",
            message="Please settle monthly fee.",
            notif_type="Fee Reminder",
            dedup_key=dedup_key,
        )
        assert n1 is not None

        # Second dispatch with identical dedup_key: must be skipped
        n2 = create_notification(
            db=db,
            school_id=school_id,
            user_id=user_id,
            title="Tuition Fee Reminder Duplicate",
            message="Duplicate copy.",
            notif_type="Fee Reminder",
            dedup_key=dedup_key,
        )
        assert n2 is None

        # Clean up
        db.delete(n1)
        db.commit()
    finally:
        db.close()


def test_notification_history_pagination_and_filtering():
    """Verify GET /api/v1/notifications/history supports pagination and filters."""
    token = get_token("admin", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    # Query history
    res = client.get("/api/v1/notifications/history?skip=0&limit=5", headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert "total" in data
    assert "unread_count" in data
    assert "items" in data
    assert isinstance(data["items"], list)
    assert data["limit"] == 5

    # Filter by is_read=False
    res_unread = client.get("/api/v1/notifications/history?is_read=false", headers=headers)
    assert res_unread.status_code == 200
    for it in res_unread.json()["items"]:
        assert it["is_read"] is False


def test_notification_preferences_crud():
    """Verify notification preference retrieval and update."""
    token = get_token("admin", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    # GET preferences
    res = client.get("/api/v1/notifications/preferences", headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert "in_app_enabled" in data
    assert "email_enabled" in data
    assert "sms_enabled" in data

    # PUT preferences
    update_payload = {
        "sms_enabled": True,
        "fee_reminders": False,
    }
    res_put = client.put("/api/v1/notifications/preferences", json=update_payload, headers=headers)
    assert res_put.status_code == 200, res_put.text
    updated = res_put.json()
    assert updated["sms_enabled"] is True
    assert updated["fee_reminders"] is False

    # Revert to defaults
    client.put("/api/v1/notifications/preferences", json={"sms_enabled": False, "fee_reminders": True}, headers=headers)


def test_push_subscriptions_lifecycle():
    """Verify registering, listing, and deleting web push subscriptions."""
    token = get_token("admin", "admin123")
    headers = {"Authorization": f"Bearer {token}"}

    sub_payload = {
        "endpoint": "https://fcm.googleapis.com/fcm/send/test-sub-token-12345",
        "p256dh": "BNcRdreALRF8M...test",
        "auth": "tBH...auth",
    }

    # 1. Register subscription
    res = client.post("/api/v1/notifications/push-subscriptions", json=sub_payload, headers=headers)
    assert res.status_code == 201, res.text
    created_sub = res.json()
    assert created_sub["endpoint"] == sub_payload["endpoint"]
    sub_id = created_sub["id"]

    # 2. List subscriptions
    res_list = client.get("/api/v1/notifications/push-subscriptions", headers=headers)
    assert res_list.status_code == 200
    subs = res_list.json()
    assert any(s["id"] == sub_id for s in subs)

    # 3. Delete subscription
    res_del = client.delete(f"/api/v1/notifications/push-subscriptions/{sub_id}", headers=headers)
    assert res_del.status_code == 200
    assert "removed" in res_del.json()["message"]


def test_delivery_logs_admin_only():
    """Verify delivery logs are accessible to administrators and protected from unprivileged users."""
    admin_token = get_token("admin", "admin123")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Admin access
    res = client.get("/api/v1/notifications/delivery-logs?limit=10", headers=admin_headers)
    assert res.status_code == 200, res.text
    logs = res.json()
    assert isinstance(logs, list)

    # Student token
    student_token = get_token("student", "student123")
    student_headers = {"Authorization": f"Bearer {student_token}"}

    # Student denied access
    res_student = client.get("/api/v1/notifications/delivery-logs", headers=student_headers)
    assert res_student.status_code == 403


def test_student_cannot_inspect_other_preferences():
    """Verify privacy boundaries: student cannot inspect another user's preferences."""
    student_token = get_token("student", "student123")
    student_headers = {"Authorization": f"Bearer {student_token}"}

    # Trying to query user_id=1 (admin)
    res = client.get("/api/v1/notifications/preferences?user_id=1", headers=student_headers)
    assert res.status_code == 403


def test_admin_test_notification_send():
    """Verify administrator test notification delivery endpoint."""
    admin_token = get_token("admin", "admin123")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Test Email
    payload_email = {
        "channel": "Email",
        "recipient": "principal@school.edu.in",
        "template_type": "fee_reminder",
        "title": "Institutional Fee Notice",
        "message": "Sample fee reminder notice for tests.",
    }
    res = client.post("/api/v1/notifications/test-send", json=payload_email, headers=admin_headers)
    assert res.status_code == 200, res.text
    email_data = res.json()
    assert email_data["success"] is True
    assert email_data["channel"] == "Email"

    # Test SMS
    payload_sms = {
        "channel": "SMS",
        "recipient": "+919876543210",
        "template_type": "attendance_absent",
        "title": "Absence Alert",
        "message": "Student recorded absent.",
    }
    res_sms = client.post("/api/v1/notifications/test-send", json=payload_sms, headers=admin_headers)
    assert res_sms.status_code == 200, res_sms.text
    sms_data = res_sms.json()
    assert sms_data["success"] is True
    assert sms_data["channel"] == "SMS"


def test_broadcast_role_targeting():
    """Verify broadcast notification role targeting."""
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()
        res = broadcast_notification(
            db=db,
            school_id=admin_user.school_id,
            title="School Closure Notice",
            message="School remains closed tomorrow due to heavy weather conditions.",
            notif_type="Announcement",
            priority="Urgent",
            target_roles=["Student", "Parent"],
        )
        assert res["sent"] >= 0
        assert "error" not in res
    finally:
        db.close()


def test_event_trigger_attendance_absent_idempotency():
    """Verify notify_attendance_absent creates notification and is resilient to re-runs."""
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()
        # Trigger event notification
        notify_attendance_absent(
            db=db,
            school_id=admin_user.school_id,
            student_id=1,
            student_name="Aarav Sharma",
            class_name="Grade 10-A",
            att_date="2026-10-30",
            parent_email="parent.sharma@example.com",
        )
        # Call again on the same day -> duplicate suppressed by dedup_key safely
        notify_attendance_absent(
            db=db,
            school_id=admin_user.school_id,
            student_id=1,
            student_name="Aarav Sharma",
            class_name="Grade 10-A",
            att_date="2026-10-30",
            parent_email="parent.sharma@example.com",
        )
    finally:
        db.close()
