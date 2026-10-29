from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.core.permissions import get_current_active_user as get_current_user
from app.models.user import User
from app.models.school import AcademicYear
from app.models.academic import Class, Section
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.student import Student, Guardian, StudentGuardian
from app.models.communication import Announcement, Notification, Homework, HomeworkSubmission, SchoolMessage
from app.models.audit import AuditLog
from app.schemas.communication import (
    AnnouncementCreate,
    AnnouncementOut,
    NotificationCreate,
    NotificationOut,
    HomeworkCreate,
    HomeworkOut,
    HomeworkSubmissionCreate,
    HomeworkSubmissionOut,
    SchoolMessageCreate,
    SchoolMessageOut,
)

router = APIRouter()


# ----------------------------------------------------
# 1. ANNOUNCEMENTS & CIRCULARS
# ----------------------------------------------------

@router.get("/announcements", response_model=List[AnnouncementOut])
def list_announcements(
    category: Optional[str] = None,
    audience: Optional[str] = None,
    class_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Announcement).filter(
        Announcement.school_id == current_user.school_id,
        Announcement.is_published == True,
    )
    if category:
        query = query.filter(Announcement.category == category)
    if audience:
        query = query.filter(Announcement.target_audience.in_(["All", audience]))
    if class_id:
        query = query.filter(
            (Announcement.target_class_id == class_id) | (Announcement.target_class_id == None)
        )
    
    announcements = query.order_by(desc(Announcement.published_date), desc(Announcement.id)).all()
    results = []
    for a in announcements:
        out = AnnouncementOut(
            id=a.id,
            school_id=a.school_id,
            title=a.title,
            content=a.content,
            category=a.category,
            priority=a.priority,
            target_audience=a.target_audience,
            target_class_id=a.target_class_id,
            target_class_name=a.target_class.name if a.target_class else None,
            author_id=a.author_id,
            author_name=a.author.full_name if a.author else "School Administration",
            published_date=a.published_date,
            is_published=a.is_published,
            attachment_url=a.attachment_url,
            created_at=a.created_at,
        )
        results.append(out)
    return results


@router.post("/announcements", response_model=AnnouncementOut, status_code=status.HTTP_201_CREATED)
def create_announcement(
    data: AnnouncementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    announcement = Announcement(
        school_id=current_user.school_id,
        title=data.title,
        content=data.content,
        category=data.category,
        priority=data.priority,
        target_audience=data.target_audience,
        target_class_id=data.target_class_id,
        author_id=current_user.id,
        published_date=data.published_date or date.today(),
        is_published=True,
        attachment_url=data.attachment_url,
    )
    db.add(announcement)
    
    audit = AuditLog(
        school_id=current_user.school_id,
        user_id=current_user.id,
        action="ANNOUNCEMENT_CREATED",
        entity_type="Announcement",
        entity_id=str(announcement.id),
        details={"title": data.title, "target": data.target_audience},
    )
    db.add(audit)
    db.commit()
    db.refresh(announcement)

    # Phase 7: Automatic Event-Based Announcement Notification
    try:
        from app.services.notification_service import notify_announcement_published
        if announcement.is_published:
            notify_announcement_published(
                db=db,
                school_id=announcement.school_id,
                announcement_id=announcement.id,
                title=announcement.title,
                target_audience=announcement.target_audience,
                category=announcement.category,
                priority=announcement.priority,
            )
    except Exception as e:
        pass

    return AnnouncementOut(
        id=announcement.id,
        school_id=announcement.school_id,
        title=announcement.title,
        content=announcement.content,
        category=announcement.category,
        priority=announcement.priority,
        target_audience=announcement.target_audience,
        target_class_id=announcement.target_class_id,
        target_class_name=announcement.target_class.name if announcement.target_class else None,
        author_id=announcement.author_id,
        author_name=current_user.full_name,
        published_date=announcement.published_date,
        is_published=announcement.is_published,
        attachment_url=announcement.attachment_url,
        created_at=announcement.created_at,
    )


@router.delete("/announcements/{id}")
def delete_announcement(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(Announcement).filter(
        Announcement.id == id,
        Announcement.school_id == current_user.school_id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Announcement not found")
    
    db.delete(item)
    db.commit()
    return {"message": "Announcement removed successfully"}


# ----------------------------------------------------
# 2. NOTIFICATIONS & BROADCAST
# ----------------------------------------------------

@router.get("/notifications", response_model=List[NotificationOut])
def list_notifications(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notifs = db.query(Notification).filter(
        Notification.school_id == current_user.school_id,
        Notification.user_id == current_user.id,
    ).order_by(desc(Notification.created_at)).limit(limit).all()
    
    return notifs


@router.get("/notifications/unread-count")
def get_unread_notifications_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    count = db.query(Notification).filter(
        Notification.school_id == current_user.school_id,
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).count()
    return {"unread_count": count}


@router.put("/notifications/{id}/read", response_model=NotificationOut)
@router.patch("/notifications/{id}/read", response_model=NotificationOut)
def mark_notification_read(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notif = db.query(Notification).filter(
        Notification.id == id,
        Notification.school_id == current_user.school_id,
        Notification.user_id == current_user.id,
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    notif.is_read = True
    notif.read_at = datetime.utcnow()
    db.commit()
    db.refresh(notif)
    return notif


@router.put("/notifications/read-all")
@router.post("/notifications/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.query(Notification).filter(
        Notification.school_id == current_user.school_id,
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).update({"is_read": True, "read_at": datetime.utcnow()})
    db.commit()
    return {"message": "All notifications marked as read"}


@router.post("/notifications/broadcast", response_model=dict)
def broadcast_notification(
    title: str,
    message: str,
    notification_type: str = "General",
    audience_role: str = "all", # all, parent, student, teacher
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Find targeted users
    users_query = db.query(User).filter(User.school_id == current_user.school_id, User.is_active == True)
    
    recipients = users_query.all()
    created_count = 0
    for u in recipients:
        notif = Notification(
            school_id=current_user.school_id,
            user_id=u.id,
            title=title,
            message=message,
            type=notification_type,
            channel="In-App",
            delivery_status="Delivered",
        )
        db.add(notif)
        created_count += 1
    
    db.commit()
    return {"message": f"Broadcast delivered to {created_count} users", "count": created_count}


# ----------------------------------------------------
# 3. HOMEWORK & ASSIGNMENTS
# ----------------------------------------------------

@router.get("/homework", response_model=List[HomeworkOut])
def list_homework(
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Homework).filter(Homework.school_id == current_user.school_id)
    if class_id:
        query = query.filter(Homework.class_id == class_id)
    if section_id:
        query = query.filter((Homework.section_id == section_id) | (Homework.section_id == None))
    if subject_id:
        query = query.filter(Homework.subject_id == subject_id)
    
    homeworks = query.order_by(desc(Homework.due_date), desc(Homework.id)).all()
    results = []
    for h in homeworks:
        sub_count = db.query(HomeworkSubmission).filter(HomeworkSubmission.homework_id == h.id).count()
        out = HomeworkOut(
            id=h.id,
            school_id=h.school_id,
            academic_year_id=h.academic_year_id,
            class_id=h.class_id,
            class_name=h.class_obj.name if h.class_obj else "Class",
            section_id=h.section_id,
            section_name=h.section_obj.name if h.section_obj else "All Sections",
            subject_id=h.subject_id,
            subject_name=h.subject.name if h.subject else "Subject",
            teacher_id=h.teacher_id,
            teacher_name=h.teacher.full_name if h.teacher else "Faculty",
            title=h.title,
            description=h.description,
            assigned_date=h.assigned_date,
            due_date=h.due_date,
            attachment_url=h.attachment_url,
            max_marks=h.max_marks,
            created_at=h.created_at,
            submission_count=sub_count,
        )
        results.append(out)
    return results


@router.post("/homework", response_model=HomeworkOut, status_code=status.HTTP_201_CREATED)
def create_homework(
    data: HomeworkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Lookup class academic year or default to 1
    class_obj = db.query(Class).filter(Class.id == data.class_id).first()
    if not class_obj:
        raise HTTPException(status_code=404, detail="Target class not found")
    
    acad_year = db.query(AcademicYear).filter(
        AcademicYear.school_id == current_user.school_id,
        AcademicYear.is_active == True
    ).first()
    academic_year_id = acad_year.id if acad_year else 1
    
    # Check teacher
    teacher = db.query(Teacher).filter(
        Teacher.school_id == current_user.school_id,
        Teacher.user_id == current_user.id
    ).first()
    teacher_id = teacher.id if teacher else None

    homework = Homework(
        school_id=current_user.school_id,
        academic_year_id=academic_year_id,
        class_id=data.class_id,
        section_id=data.section_id,
        subject_id=data.subject_id,
        teacher_id=teacher_id,
        title=data.title,
        description=data.description,
        assigned_date=data.assigned_date or date.today(),
        due_date=data.due_date,
        max_marks=data.max_marks,
        attachment_url=data.attachment_url,
    )
    db.add(homework)
    db.commit()
    db.refresh(homework)

    # Automatically notify students in this class
    students_in_class = db.query(Student).filter(
        Student.school_id == current_user.school_id,
        Student.class_id == data.class_id,
        Student.user_id != None
    ).all()
    for s in students_in_class:
        notif = Notification(
            school_id=current_user.school_id,
            user_id=s.user_id,
            title=f"New Homework: {homework.title}",
            message=f"Due on {homework.due_date}. Please submit via Student Portal.",
            type="Homework",
            channel="In-App",
            link_url="/portal",
        )
        db.add(notif)
    db.commit()

    return HomeworkOut(
        id=homework.id,
        school_id=homework.school_id,
        academic_year_id=homework.academic_year_id,
        class_id=homework.class_id,
        class_name=homework.class_obj.name if homework.class_obj else "Class",
        section_id=homework.section_id,
        section_name=homework.section_obj.name if homework.section_obj else "All Sections",
        subject_id=homework.subject_id,
        subject_name=homework.subject.name if homework.subject else "Subject",
        teacher_id=homework.teacher_id,
        teacher_name=homework.teacher.full_name if homework.teacher else current_user.full_name,
        title=homework.title,
        description=homework.description,
        assigned_date=homework.assigned_date,
        due_date=homework.due_date,
        attachment_url=homework.attachment_url,
        max_marks=homework.max_marks,
        created_at=homework.created_at,
        submission_count=0,
    )


@router.post("/homework/submit", response_model=HomeworkSubmissionOut)
def submit_homework(
    data: HomeworkSubmissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    homework = db.query(Homework).filter(Homework.id == data.homework_id).first()
    if not homework:
        raise HTTPException(status_code=404, detail="Homework not found")

    student = db.query(Student).filter(Student.id == data.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    is_late = date.today() > homework.due_date

    sub = db.query(HomeworkSubmission).filter(
        HomeworkSubmission.homework_id == data.homework_id,
        HomeworkSubmission.student_id == data.student_id
    ).first()

    if sub:
        sub.submission_text = data.submission_text
        sub.attachment_url = data.attachment_url
        sub.submission_date = datetime.utcnow()
        sub.status = "Late" if is_late else "Submitted"
    else:
        sub = HomeworkSubmission(
            homework_id=data.homework_id,
            student_id=data.student_id,
            submission_text=data.submission_text,
            attachment_url=data.attachment_url,
            status="Late" if is_late else "Submitted",
        )
        db.add(sub)

    db.commit()
    db.refresh(sub)

    return HomeworkSubmissionOut(
        id=sub.id,
        homework_id=sub.homework_id,
        student_id=sub.student_id,
        student_name=student.full_name,
        student_code=student.student_id,
        submission_date=sub.submission_date,
        submission_text=sub.submission_text,
        attachment_url=sub.attachment_url,
        status=sub.status,
        marks_obtained=sub.marks_obtained,
        teacher_feedback=sub.teacher_feedback,
        created_at=sub.created_at,
    )


# ----------------------------------------------------
# 4. SCHOOL MESSAGING & COMMUNICATION
# ----------------------------------------------------

@router.get("/messages", response_model=List[SchoolMessageOut])
def list_messages(
    box: str = Query("inbox", pattern="^(inbox|sent|all)$"),
    student_id: Optional[int] = None,
    category: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve school messages for the authenticated user."""
    query = db.query(SchoolMessage).filter(SchoolMessage.school_id == current_user.school_id)
    
    if box == "inbox":
        query = query.filter(SchoolMessage.recipient_id == current_user.id)
    elif box == "sent":
        query = query.filter(SchoolMessage.sender_id == current_user.id)
    else: # all
        query = query.filter((SchoolMessage.recipient_id == current_user.id) | (SchoolMessage.sender_id == current_user.id))

    if student_id:
        query = query.filter(SchoolMessage.student_id == student_id)
    if category:
        query = query.filter(SchoolMessage.category == category)

    messages = query.order_by(desc(SchoolMessage.created_at)).limit(limit).all()
    results = []
    for m in messages:
        sender_role = "Staff"
        if m.sender and hasattr(m.sender, "user_roles") and m.sender.user_roles:
            sender_role = m.sender.user_roles[0].role.name
        
        results.append(
            SchoolMessageOut(
                id=m.id,
                school_id=m.school_id,
                sender_id=m.sender_id,
                sender_name=m.sender.full_name if m.sender else "Staff",
                sender_role=sender_role,
                recipient_id=m.recipient_id,
                recipient_name=m.recipient.full_name if m.recipient else "Recipient",
                student_id=m.student_id,
                student_name=m.student.full_name if m.student else None,
                subject=m.subject,
                content=m.content,
                category=m.category,
                is_read=m.is_read,
                read_at=m.read_at,
                parent_message_id=m.parent_message_id,
                created_at=m.created_at,
            )
        )
    return results


@router.post("/messages", response_model=SchoolMessageOut, status_code=status.HTTP_201_CREATED)
def send_message(
    data: SchoolMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Send an institutional message to an authorized recipient."""
    recipient = db.query(User).filter(
        User.id == data.recipient_id,
        User.school_id == current_user.school_id,
        User.is_active == True
    ).first()
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient user not found in this school")

    if recipient.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot send message to yourself")

    # If student context is attached, check existence
    student_obj = None
    if data.student_id:
        student_obj = db.query(Student).filter(
            Student.id == data.student_id,
            Student.school_id == current_user.school_id
        ).first()
        if not student_obj:
            raise HTTPException(status_code=404, detail="Referenced student not found")

    message = SchoolMessage(
        school_id=current_user.school_id,
        sender_id=current_user.id,
        recipient_id=data.recipient_id,
        student_id=data.student_id,
        subject=data.subject,
        content=data.content,
        category=data.category,
        parent_message_id=data.parent_message_id,
        is_read=False,
    )
    db.add(message)
    
    # Notify recipient via in-app Notification
    notif = Notification(
        school_id=current_user.school_id,
        user_id=recipient.id,
        title=f"New Message from {current_user.full_name}",
        message=f"{data.subject}: {data.content[:80]}...",
        type="Message",
        channel="In-App",
        link_url="/messages",
        is_read=False,
        delivery_status="Delivered",
    )
    db.add(notif)
    db.commit()
    db.refresh(message)

    sender_role = "Staff"
    if current_user.user_roles:
        sender_role = current_user.user_roles[0].role.name

    return SchoolMessageOut(
        id=message.id,
        school_id=message.school_id,
        sender_id=message.sender_id,
        sender_name=current_user.full_name,
        sender_role=sender_role,
        recipient_id=recipient.id,
        recipient_name=recipient.full_name,
        student_id=message.student_id,
        student_name=student_obj.full_name if student_obj else None,
        subject=message.subject,
        content=message.content,
        category=message.category,
        is_read=message.is_read,
        read_at=message.read_at,
        parent_message_id=message.parent_message_id,
        created_at=message.created_at,
    )


@router.put("/messages/{id}/read", response_model=SchoolMessageOut)
@router.patch("/messages/{id}/read", response_model=SchoolMessageOut)
def mark_message_read(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a message as read by recipient."""
    msg = db.query(SchoolMessage).filter(
        SchoolMessage.id == id,
        SchoolMessage.school_id == current_user.school_id,
        SchoolMessage.recipient_id == current_user.id
    ).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found or unauthorized")
    
    msg.is_read = True
    msg.read_at = datetime.utcnow()
    db.commit()
    db.refresh(msg)

    sender_role = "Staff"
    if msg.sender and hasattr(msg.sender, "user_roles") and msg.sender.user_roles:
        sender_role = msg.sender.user_roles[0].role.name

    return SchoolMessageOut(
        id=msg.id,
        school_id=msg.school_id,
        sender_id=msg.sender_id,
        sender_name=msg.sender.full_name if msg.sender else "Staff",
        sender_role=sender_role,
        recipient_id=msg.recipient_id,
        recipient_name=msg.recipient.full_name if msg.recipient else "Recipient",
        student_id=msg.student_id,
        student_name=msg.student.full_name if msg.student else None,
        subject=msg.subject,
        content=msg.content,
        category=msg.category,
        is_read=msg.is_read,
        read_at=msg.read_at,
        parent_message_id=msg.parent_message_id,
        created_at=msg.created_at,
    )


@router.get("/messages/recipients")
def list_available_message_recipients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns list of eligible message recipients for UI selection based on user role."""
    users = db.query(User).filter(
        User.school_id == current_user.school_id,
        User.id != current_user.id,
        User.is_active == True
    ).limit(30).all()
    
    recipients = []
    for u in users:
        role_name = u.user_roles[0].role.name if u.user_roles else "User"
        recipients.append({
            "id": u.id,
            "name": u.full_name,
            "role": role_name,
            "email": u.email,
        })
    return recipients
