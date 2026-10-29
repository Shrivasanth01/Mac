from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.core.permissions import get_current_active_user as get_current_user
from app.models.user import User
from app.models.communication import (
    Notification,
    NotificationPreference,
    NotificationDeliveryLog,
    PushSubscription,
)
from app.schemas.communication import (
    NotificationOut,
    NotificationPaginationOut,
    NotificationPreferenceOut,
    NotificationPreferenceUpdate,
    NotificationDeliveryLogOut,
    PushSubscriptionCreate,
    PushSubscriptionOut,
    TestNotificationSendRequest,
    TestNotificationSendResponse,
)
from app.services.notification_service import (
    get_or_create_preference,
    log_delivery,
    create_notification,
)
from app.services.email_service import EmailService, mask_email
from app.services.sms_service import SmsService, mask_phone
from app.services.push_service import PushService

router = APIRouter()


def _is_admin(user: User) -> bool:
    """Checks if the user has administrative privileges."""
    if user.is_superuser:
        return True
    roles = [ur.role.slug.lower() for ur in (user.user_roles or []) if ur.role]
    return any(r in ["super_admin", "school_admin", "principal"] for r in roles)


@router.get("/history", response_model=NotificationPaginationOut)
def get_notification_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    type: Optional[str] = Query(None),
    is_read: Optional[bool] = Query(None),
    priority: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Paginated notification history for the authenticated user with filtering.
    Enforces strict user and school isolation.
    """
    base_query = db.query(Notification).filter(
        Notification.user_id == current_user.id,
    )
    if current_user.school_id:
        base_query = base_query.filter(Notification.school_id == current_user.school_id)

    if type:
        base_query = base_query.filter(Notification.type.ilike(f"%{type}%"))
    if is_read is not None:
        base_query = base_query.filter(Notification.is_read == is_read)
    if priority:
        base_query = base_query.filter(Notification.priority.ilike(priority))

    total = base_query.count()

    unread_query = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    )
    if current_user.school_id:
        unread_query = unread_query.filter(Notification.school_id == current_user.school_id)
    unread_count = unread_query.count()

    items = (
        base_query.order_by(desc(Notification.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )

    return NotificationPaginationOut(
        total=total,
        unread_count=unread_count,
        items=items,
        skip=skip,
        limit=limit,
    )


@router.get("/preferences", response_model=NotificationPreferenceOut)
def get_user_preferences(
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves notification preferences. Regular users can only access their own.
    Administrators may inspect preferences of users in their school.
    """
    target_user_id = current_user.id
    target_school_id = current_user.school_id or 1

    if user_id and user_id != current_user.id:
        if not _is_admin(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to inspect notification preferences of other users",
            )
        target_query = db.query(User).filter(User.id == user_id)
        if current_user.school_id:
            target_query = target_query.filter(User.school_id == current_user.school_id)
        target_user = target_query.first()
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found in current school",
            )
        target_user_id = user_id
        target_school_id = target_user.school_id or target_school_id

    pref = get_or_create_preference(db, target_user_id, target_school_id)
    return pref


@router.put("/preferences", response_model=NotificationPreferenceOut)
def update_user_preferences(
    payload: NotificationPreferenceUpdate,
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates notification channel and event preferences.
    """
    target_user_id = current_user.id
    target_school_id = current_user.school_id or 1

    if user_id and user_id != current_user.id:
        if not _is_admin(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update notification preferences for other users",
            )
        target_query = db.query(User).filter(User.id == user_id)
        if current_user.school_id:
            target_query = target_query.filter(User.school_id == current_user.school_id)
        target_user = target_query.first()
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found in current school",
            )
        target_user_id = user_id
        target_school_id = target_user.school_id or target_school_id

    pref = get_or_create_preference(db, target_user_id, target_school_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        if hasattr(pref, field) and val is not None:
            setattr(pref, field, val)

    db.commit()
    db.refresh(pref)
    return pref


@router.get("/delivery-logs", response_model=List[NotificationDeliveryLogOut])
def get_delivery_logs(
    channel: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    event_type: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Institutional delivery tracking log audit endpoint.
    Restricted to School Administrators and Super Administrators.
    """
    if not _is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Only school administrators may inspect delivery logs",
        )

    query = db.query(NotificationDeliveryLog).filter(
        NotificationDeliveryLog.school_id == current_user.school_id
    )

    if channel:
        query = query.filter(NotificationDeliveryLog.channel.ilike(channel))
    if status_filter:
        query = query.filter(NotificationDeliveryLog.status.ilike(status_filter))
    if event_type:
        query = query.filter(NotificationDeliveryLog.event_type.ilike(f"%{event_type}%"))

    logs = (
        query.order_by(desc(NotificationDeliveryLog.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )
    return logs


@router.post("/push-subscriptions", response_model=PushSubscriptionOut, status_code=status.HTTP_201_CREATED)
def register_push_subscription(
    payload: PushSubscriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Registers a web push subscription for the authenticated user.
    """
    # Check if this endpoint already exists for user
    existing = db.query(PushSubscription).filter(
        PushSubscription.user_id == current_user.id,
        PushSubscription.endpoint == payload.endpoint
    ).first()

    if existing:
        existing.p256dh = payload.p256dh
        existing.auth = payload.auth
        db.commit()
        db.refresh(existing)
        return existing

    sub = PushSubscription(
        school_id=current_user.school_id,
        user_id=current_user.id,
        endpoint=payload.endpoint,
        p256dh=payload.p256dh,
        auth=payload.auth,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


@router.get("/push-subscriptions", response_model=List[PushSubscriptionOut])
def list_push_subscriptions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lists web push subscriptions registered for the current user."""
    return db.query(PushSubscription).filter(
        PushSubscription.user_id == current_user.id,
        PushSubscription.school_id == current_user.school_id
    ).all()


@router.delete("/push-subscriptions/{sub_id}")
def delete_push_subscription(
    sub_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Removes a push subscription belonging to the user."""
    sub = db.query(PushSubscription).filter(
        PushSubscription.id == sub_id,
        PushSubscription.user_id == current_user.id,
        PushSubscription.school_id == current_user.school_id
    ).first()

    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Push subscription not found",
        )

    db.delete(sub)
    db.commit()
    return {"message": "Push subscription successfully removed"}


@router.post("/test-send", response_model=TestNotificationSendResponse)
def test_notification_delivery(
    payload: TestNotificationSendRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Administrator tool to test email, SMS, or mock push delivery pipelines.
    Safe execution in dev mode.
    """
    if not _is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators may perform test notification dispatches",
        )

    target_school_id = current_user.school_id or 1
    channel = (payload.channel or "").strip().lower()

    if channel == "email":
        subject, html, text = EmailService.render_template(
            payload.template_type,
            {"title": payload.title or "Test Subject", "content": payload.message or "Test message"}
        )
        res = EmailService.send_email(payload.recipient, subject, html, text)
        status_str = res.get("status", "Delivered") if res.get("success") else "Failed"
        log = log_delivery(
            db=db,
            school_id=target_school_id,
            channel="Email",
            event_type="Test Email Dispatch",
            status=status_str,
            user_id=current_user.id,
            recipient_address=res.get("masked_recipient", mask_email(payload.recipient)),
            provider_message_id=res.get("message_id"),
            error_message=res.get("error"),
        )
        return TestNotificationSendResponse(
            success=res.get("success", False),
            channel="Email",
            recipient=res.get("masked_recipient", mask_email(payload.recipient)),
            status=status_str,
            delivery_log_id=log.id if log else None,
            message=f"Test email execution completed (Status: {status_str})",
        )

    elif channel == "sms":
        msg = payload.message or f"Test notification from school management system: {payload.title or 'Alert'}"
        res = SmsService.send_sms(payload.recipient, msg)
        status_str = res.get("status", "Delivered") if res.get("success") else "Failed"
        log = log_delivery(
            db=db,
            school_id=target_school_id,
            channel="SMS",
            event_type="Test SMS Dispatch",
            status=status_str,
            user_id=current_user.id,
            recipient_address=res.get("masked_recipient", mask_phone(payload.recipient)),
            provider_message_id=res.get("message_id"),
            error_message=res.get("error"),
        )
        return TestNotificationSendResponse(
            success=res.get("success", False),
            channel="SMS",
            recipient=res.get("masked_recipient", mask_phone(payload.recipient)),
            status=status_str,
            delivery_log_id=log.id if log else None,
            message=f"Test SMS execution completed (Status: {status_str})",
        )

    elif channel in ["push", "in-app"]:
        display_channel = "Push" if channel == "push" else "In-App"
        log = log_delivery(
            db=db,
            school_id=target_school_id,
            channel=display_channel,
            event_type=f"Test {display_channel} Dispatch",
            status="Delivered",
            user_id=current_user.id,
            recipient_address=payload.recipient,
            provider_message_id=f"test-{channel}-001",
        )
        return TestNotificationSendResponse(
            success=True,
            channel=display_channel,
            recipient=payload.recipient,
            status="Delivered",
            delivery_log_id=log.id if log else None,
            message=f"Test {display_channel} dispatched successfully",
        )

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported channel '{payload.channel}'",
        )
