import logging
from datetime import datetime, date
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.models.communication import (
    Notification,
    NotificationPreference,
    NotificationDeliveryLog,
    PushSubscription,
)
from app.models.user import User
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import StudentEnrollment
from app.services.email_service import EmailService, mask_email
from app.services.sms_service import SmsService, mask_phone
from app.services.push_service import PushService

logger = logging.getLogger(__name__)


def _check_dedup(db: Session, dedup_key: str) -> bool:
    """Returns True if a notification with this dedup_key already exists."""
    if not dedup_key:
        return False
    exists = db.query(Notification).filter(Notification.dedup_key == dedup_key).first()
    return exists is not None


def get_or_create_preference(db: Session, user_id: int, school_id: int) -> NotificationPreference:
    """Get user's notification preference or create default."""
    pref = db.query(NotificationPreference).filter(
        NotificationPreference.user_id == user_id,
        NotificationPreference.school_id == school_id
    ).first()

    if not pref:
        pref = NotificationPreference(
            user_id=user_id,
            school_id=school_id,
            in_app_enabled=True,
            email_enabled=True,
            sms_enabled=False,
            push_enabled=False,
            attendance_alerts=True,
            fee_reminders=True,
            exam_updates=True,
            homework_alerts=True,
            announcements=True,
            messages=True
        )
        db.add(pref)
        try:
            db.commit()
            db.refresh(pref)
        except Exception as e:
            db.rollback()
            logger.warning(f"Failed to commit new NotificationPreference: {e}")
            # fallback query
            pref = db.query(NotificationPreference).filter(
                NotificationPreference.user_id == user_id,
                NotificationPreference.school_id == school_id
            ).first()

    return pref


def _is_event_enabled(pref: NotificationPreference, notif_type: str) -> bool:
    """Check if the user preference allows this notification type."""
    if not pref:
        return True
    
    type_lower = (notif_type or "").lower()
    if "attendance" in type_lower:
        return pref.attendance_alerts
    elif "fee" in type_lower or "invoice" in type_lower:
        return pref.fee_reminders
    elif "exam" in type_lower or "mark" in type_lower or "result" in type_lower:
        return pref.exam_updates
    elif "homework" in type_lower or "assignment" in type_lower:
        return pref.homework_alerts
    elif "announcement" in type_lower or "circular" in type_lower:
        return pref.announcements
    elif "message" in type_lower:
        return pref.messages
    return True


def log_delivery(
    db: Session,
    school_id: int,
    channel: str,
    event_type: str,
    status: str,
    user_id: Optional[int] = None,
    notification_id: Optional[int] = None,
    recipient_address: Optional[str] = None,
    provider_message_id: Optional[str] = None,
    error_message: Optional[str] = None,
) -> NotificationDeliveryLog:
    """Helper to record delivery attempt in delivery logs."""
    log = NotificationDeliveryLog(
        school_id=school_id,
        notification_id=notification_id,
        user_id=user_id,
        channel=channel,
        recipient_address=recipient_address,
        event_type=event_type,
        status=status,
        attempt_count=1,
        last_attempt_at=datetime.utcnow(),
        error_message=error_message,
        provider_message_id=provider_message_id,
    )
    db.add(log)
    try:
        db.commit()
        db.refresh(log)
    except Exception as e:
        db.rollback()
        logger.warning(f"Failed to record delivery log: {e}")
    return log


def create_notification(
    db: Session,
    school_id: int,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "General",
    priority: str = "Normal",
    channel: str = "In-App",
    link_url: Optional[str] = None,
    dedup_key: Optional[str] = None,
    email_address: Optional[str] = None,
    phone_number: Optional[str] = None,
    email_template: Optional[str] = None,
    email_context: Optional[dict] = None,
) -> Optional[Notification]:
    """
    Creates an in-app notification with deduplication, preference check,
    and optional multi-channel dispatch (Email, SMS, Push) with delivery logging.
    Guaranteed not to raise an uncaught exception.
    """
    try:
        # 1. Deduplication check
        if dedup_key and _check_dedup(db, dedup_key):
            logger.info(f"Notification with dedup_key '{dedup_key}' already exists. Skipping.")
            log_delivery(
                db=db,
                school_id=school_id,
                channel=channel,
                event_type=notif_type,
                status="Skipped",
                user_id=user_id,
                recipient_address=f"user:{user_id}",
                error_message="Duplicate event suppressed by dedup_key",
            )
            return None

        # 2. Preference check
        pref = get_or_create_preference(db, user_id, school_id)
        if not _is_event_enabled(pref, notif_type):
            logger.info(f"User {user_id} disabled notifications for type '{notif_type}'. Skipping.")
            log_delivery(
                db=db,
                school_id=school_id,
                channel=channel,
                event_type=notif_type,
                status="Skipped",
                user_id=user_id,
                recipient_address=f"user:{user_id}",
                error_message="User notification preference disabled",
            )
            return None

        # 3. Create In-App Notification if enabled
        notif = None
        if pref.in_app_enabled or channel == "In-App":
            notif = Notification(
                school_id=school_id,
                user_id=user_id,
                title=title,
                message=message,
                type=notif_type,
                priority=priority,
                channel=channel,
                link_url=link_url,
                dedup_key=dedup_key,
                delivery_status="Delivered",
            )
            db.add(notif)
            db.commit()
            db.refresh(notif)

            # Record In-App delivery log
            log_delivery(
                db=db,
                school_id=school_id,
                notification_id=notif.id,
                user_id=user_id,
                channel="In-App",
                recipient_address=f"user:{user_id}",
                event_type=notif_type,
                status="Delivered",
                provider_message_id=f"notif-{notif.id}",
            )

        # 4. Optional Email Dispatch
        target_email = email_address
        if not target_email:
            user = db.query(User).filter(User.id == user_id).first()
            if user and user.email:
                target_email = user.email

        if target_email and pref.email_enabled:
            template = email_template or notif_type.lower().replace(" ", "_")
            ctx = email_context or {"title": title, "content": message}
            subject, html_body, text_body = EmailService.render_template(template, ctx)
            email_res = EmailService.send_email(target_email, subject, html_body, text_body)

            log_delivery(
                db=db,
                school_id=school_id,
                notification_id=notif.id if notif else None,
                user_id=user_id,
                channel="Email",
                recipient_address=email_res.get("masked_recipient", mask_email(target_email)),
                event_type=notif_type,
                status=email_res.get("status", "Delivered") if email_res.get("success") else "Failed",
                provider_message_id=email_res.get("message_id"),
                error_message=email_res.get("error"),
            )

        # 5. Optional SMS Dispatch
        target_phone = phone_number
        if not target_phone:
            user = db.query(User).filter(User.id == user_id).first()
            if user and user.phone:
                target_phone = user.phone

        if target_phone and pref.sms_enabled:
            sms_text = f"[{title}] {message}"[:160]
            sms_res = SmsService.send_sms(target_phone, sms_text)

            log_delivery(
                db=db,
                school_id=school_id,
                notification_id=notif.id if notif else None,
                user_id=user_id,
                channel="SMS",
                recipient_address=sms_res.get("masked_recipient", mask_phone(target_phone)),
                event_type=notif_type,
                status=sms_res.get("status", "Delivered") if sms_res.get("success") else "Failed",
                provider_message_id=sms_res.get("message_id"),
                error_message=sms_res.get("error"),
            )

        # 6. Optional Push Dispatch
        if pref.push_enabled:
            push_subs = db.query(PushSubscription).filter(
                PushSubscription.user_id == user_id,
                PushSubscription.school_id == school_id
            ).all()
            for sub in push_subs:
                push_res = PushService.send_push_notification(sub, title, message, link_url)
                log_delivery(
                    db=db,
                    school_id=school_id,
                    notification_id=notif.id if notif else None,
                    user_id=user_id,
                    channel="Push",
                    recipient_address=f"sub:{sub.id}",
                    event_type=notif_type,
                    status=push_res.get("status", "Delivered") if push_res.get("success") else "Failed",
                    provider_message_id=push_res.get("message_id"),
                    error_message=push_res.get("error"),
                )

        return notif
    except Exception as e:
        db.rollback()
        logger.error(f"Error in create_notification: {e}", exc_info=True)
        return None


def broadcast_notification(
    db: Session,
    school_id: int,
    title: str,
    message: str,
    notif_type: str = "General",
    priority: str = "Normal",
    target_roles: Optional[List[str]] = None,
    target_class_id: Optional[int] = None,
    link_url: Optional[str] = None,
) -> dict:
    """
    Broadcasts notifications to users of a school, filtering by roles or class if requested.
    """
    try:
        users_query = db.query(User).filter(User.school_id == school_id, User.is_active == True)
        all_users = users_query.all()

        target_slugs = [r.lower().strip() for r in (target_roles or []) if r]
        
        # If class filter is specified, find user IDs for students in that class
        class_student_user_ids = set()
        if target_class_id:
            enrollments = db.query(StudentEnrollment).filter(
                StudentEnrollment.class_id == target_class_id,
                StudentEnrollment.is_active == True
            ).all()
            student_ids = [e.student_id for e in enrollments]
            students = db.query(Student).filter(Student.id.in_(student_ids)).all()
            for s in students:
                if s.user_id:
                    class_student_user_ids.add(s.user_id)

        sent = 0
        skipped = 0

        for user in all_users:
            user_roles = [ur.role.slug.lower() for ur in user.user_roles if ur.role]

            # Role filter check
            if target_slugs and "all" not in target_slugs:
                matched = any(r in target_slugs for r in user_roles)
                # Map broad role names
                if not matched:
                    if "teacher" in target_slugs and any("teacher" in r for r in user_roles):
                        matched = True
                    elif "student" in target_slugs and "student" in user_roles:
                        matched = True
                    elif "parent" in target_slugs and "parent" in user_roles:
                        matched = True
                    elif "admin" in target_slugs and any(r in ["super_admin", "school_admin", "principal"] for r in user_roles):
                        matched = True
                if not matched:
                    continue

            # Class filter check
            if target_class_id and "student" in user_roles:
                if user.id not in class_student_user_ids:
                    continue

            res = create_notification(
                db=db,
                school_id=school_id,
                user_id=user.id,
                title=title,
                message=message,
                notif_type=notif_type,
                priority=priority,
                link_url=link_url,
            )
            if res:
                sent += 1
            else:
                skipped += 1

        return {"sent": sent, "skipped": skipped, "total_users": len(all_users)}
    except Exception as e:
        logger.error(f"Error in broadcast_notification: {e}", exc_info=True)
        return {"sent": 0, "skipped": 0, "error": str(e)}


# -------------------------------------------------------------
# Domain Event Triggers (Safe / Idempotent / Non-blocking)
# -------------------------------------------------------------

def notify_attendance_absent(
    db: Session,
    school_id: int,
    student_id: int,
    student_name: str,
    class_name: str,
    att_date: str,
    parent_email: Optional[str] = None,
) -> None:
    """Trigger notification when a student is marked absent."""
    try:
        dedup_key = f"att_absent:{school_id}:{student_id}:{att_date}"
        title = f"Attendance Notice: {student_name} Absent"
        message = f"{student_name} ({class_name}) was recorded ABSENT on {att_date}."

        student = db.query(Student).filter(Student.id == student_id).first()
        
        # 1. Notify student account if user exists
        if student and student.user_id:
            create_notification(
                db=db,
                school_id=school_id,
                user_id=student.user_id,
                title=title,
                message=message,
                notif_type="Attendance Alert",
                priority="Important",
                link_url="/student",
                dedup_key=f"{dedup_key}:student",
            )

        # 2. Notify linked guardians
        guardians = db.query(Guardian).join(StudentGuardian).filter(
            StudentGuardian.student_id == student_id
        ).all()

        for g in guardians:
            if g.user_id:
                create_notification(
                    db=db,
                    school_id=school_id,
                    user_id=g.user_id,
                    title=title,
                    message=message,
                    notif_type="Attendance Alert",
                    priority="Important",
                    link_url="/parent",
                    dedup_key=f"{dedup_key}:guardian:{g.user_id}",
                    email_address=g.email or parent_email,
                    phone_number=g.phone,
                    email_template="attendance_absent",
                    email_context={
                        "student_name": student_name,
                        "class_name": class_name,
                        "date": att_date,
                    },
                )
    except Exception as e:
        logger.error(f"notify_attendance_absent failed safely: {e}")


def notify_homework_assigned(
    db: Session,
    school_id: int,
    class_id: int,
    homework_title: str,
    subject_name: str,
    due_date: str,
    teacher_name: str,
) -> None:
    """Trigger notifications to class students when new homework is assigned."""
    try:
        enrollments = db.query(StudentEnrollment).filter(
            StudentEnrollment.class_id == class_id,
            StudentEnrollment.is_active == True
        ).all()
        student_ids = [e.student_id for e in enrollments]
        students = db.query(Student).filter(Student.id.in_(student_ids)).all()

        title = f"New Homework: {homework_title}"
        message = f"Subject: {subject_name} | Due: {due_date} | Assigned by: {teacher_name}"

        for s in students:
            if s.user_id:
                dedup = f"hw:{school_id}:{class_id}:{homework_title}:{s.id}"
                create_notification(
                    db=db,
                    school_id=school_id,
                    user_id=s.user_id,
                    title=title,
                    message=message,
                    notif_type="Homework",
                    priority="Normal",
                    link_url="/student",
                    dedup_key=dedup,
                    email_template="homework_assigned",
                    email_context={
                        "title": homework_title,
                        "subject_name": subject_name,
                        "due_date": due_date,
                        "teacher_name": teacher_name,
                    },
                )
    except Exception as e:
        logger.error(f"notify_homework_assigned failed safely: {e}")


def notify_exam_published(
    db: Session,
    school_id: int,
    exam_name: str,
    start_date: str,
) -> None:
    """Broadcast notification when an exam schedule is published."""
    try:
        title = f"Examination Timetable Published: {exam_name}"
        message = f"The date-sheet and timetable for {exam_name} starting {start_date} has been released."
        broadcast_notification(
            db=db,
            school_id=school_id,
            title=title,
            message=message,
            notif_type="Exam Published",
            priority="Important",
            target_roles=["student", "parent", "teacher"],
            link_url="/examinations",
        )
    except Exception as e:
        logger.error(f"notify_exam_published failed safely: {e}")


def notify_marks_published(
    db: Session,
    school_id: int,
    student_id: int,
    exam_name: str,
) -> None:
    """Notify student and parents when exam marks/report card is published."""
    try:
        student = db.query(Student).filter(Student.id == student_id).first()
        if not student:
            return

        student_name = f"{student.first_name} {student.last_name}"
        title = f"Results Published: {exam_name}"
        message = f"The official examination marks and report for {exam_name} are now available."
        dedup = f"marks:{school_id}:{student_id}:{exam_name}"

        if student.user_id:
            create_notification(
                db=db,
                school_id=school_id,
                user_id=student.user_id,
                title=title,
                message=message,
                notif_type="Exam Published",
                priority="Important",
                link_url="/portal",
                dedup_key=f"{dedup}:student",
            )

        guardians = db.query(Guardian).join(StudentGuardian).filter(
            StudentGuardian.student_id == student_id
        ).all()
        for g in guardians:
            if g.user_id:
                create_notification(
                    db=db,
                    school_id=school_id,
                    user_id=g.user_id,
                    title=f"Results Published: {student_name} — {exam_name}",
                    message=message,
                    notif_type="Exam Published",
                    priority="Important",
                    link_url="/parent",
                    dedup_key=f"{dedup}:guardian:{g.user_id}",
                    email_address=g.email,
                )
    except Exception as e:
        logger.error(f"notify_marks_published failed safely: {e}")


def notify_fee_invoice(
    db: Session,
    school_id: int,
    student_id: int,
    invoice_number: str,
    amount: float,
    due_date: str,
) -> None:
    """Notify student and guardians about a generated or due fee invoice."""
    try:
        student = db.query(Student).filter(Student.id == student_id).first()
        if not student:
            return

        student_name = f"{student.first_name} {student.last_name}"
        title = f"Fee Invoice Generated: {invoice_number}"
        message = f"Invoice {invoice_number} of amount ₹{amount:,.2f} is due on {due_date}."
        dedup = f"fee_inv:{school_id}:{invoice_number}"

        guardians = db.query(Guardian).join(StudentGuardian).filter(
            StudentGuardian.student_id == student_id
        ).all()

        for g in guardians:
            if g.user_id:
                create_notification(
                    db=db,
                    school_id=school_id,
                    user_id=g.user_id,
                    title=title,
                    message=message,
                    notif_type="Fee Reminder",
                    priority="Important",
                    link_url="/parent",
                    dedup_key=f"{dedup}:guardian:{g.user_id}",
                    email_address=g.email,
                    phone_number=g.phone,
                    email_template="fee_reminder",
                    email_context={
                        "student_name": student_name,
                        "invoice_number": invoice_number,
                        "amount": amount,
                        "due_date": due_date,
                    },
                )
    except Exception as e:
        logger.error(f"notify_fee_invoice failed safely: {e}")


def notify_announcement_published(
    db: Session,
    school_id: int,
    announcement_id: int,
    title: str,
    target_audience: str,
    category: str = "General",
    priority: str = "Normal",
) -> None:
    """Broadcast notifications when an announcement is published."""
    try:
        audience_map = {
            "all": ["student", "parent", "teacher", "admin"],
            "students": ["student"],
            "parents": ["parent"],
            "teachers": ["teacher"],
            "staff": ["teacher", "admin"],
        }
        target_roles = audience_map.get(target_audience.lower(), ["student", "parent", "teacher"])

        broadcast_notification(
            db=db,
            school_id=school_id,
            title=f"Announcement: {title}",
            message=f"A new {category} circular has been published for {target_audience}.",
            notif_type="Announcement",
            priority=priority,
            target_roles=target_roles,
            link_url="/announcements",
        )
    except Exception as e:
        logger.error(f"notify_announcement_published failed safely: {e}")
