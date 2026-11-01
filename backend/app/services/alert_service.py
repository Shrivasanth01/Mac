import time
import threading
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.logging_config import logger

DEFAULT_COOLDOWN_SECONDS = 900  # 15 minutes cooldown to prevent notification storms


class SystemAlertManager:
    """
    Intelligent system alert manager with deduplication, cooldown intervals,
    and administrator dispatch for operational anomalies.
    """

    def __init__(self, cooldown_seconds: int = DEFAULT_COOLDOWN_SECONDS):
        self._lock = threading.Lock()
        self.cooldown_seconds = cooldown_seconds
        self._last_alert_time: Dict[str, float] = {}
        self._active_alerts: Dict[str, Dict[str, Any]] = {}
        self._alert_history: List[Dict[str, Any]] = []

    def trigger_alert(
        self,
        alert_key: str,
        severity: str,
        title: str,
        message: str,
        context: Optional[Dict[str, Any]] = None,
        db: Optional[Session] = None
    ) -> bool:
        """
        Trigger an alert if not in cooldown.
        Returns True if alert was newly dispatched, False if deduplicated/suppressed.
        """
        with self._lock:
            now = time.time()
            last_time = self._last_alert_time.get(alert_key, 0)

            # Enforce deduplication and cooldown
            if now - last_time < self.cooldown_seconds:
                return False

            self._last_alert_time[alert_key] = now
            now_iso = datetime.now(timezone.utc).isoformat()

            alert_payload = {
                "alert_key": alert_key,
                "severity": severity,  # CRITICAL, HIGH, WARNING, INFO
                "title": title,
                "message": message,
                "context": context or {},
                "triggered_at": now_iso,
                "status": "active"
            }

            self._active_alerts[alert_key] = alert_payload
            self._alert_history.append(alert_payload)
            if len(self._alert_history) > 100:
                self._alert_history.pop(0)

        # Log alert
        log_msg = f"[ALERT - {severity}] {title}: {message}"
        if severity == "CRITICAL":
            logger.critical(log_msg)
        elif severity == "HIGH":
            logger.error(log_msg)
        else:
            logger.warning(log_msg)

        # In-app administrator notification dispatch (Phase 7 integration)
        if db:
            self._dispatch_in_app_notification(db, title, message, severity)

        return True

    def resolve_alert(self, alert_key: str, resolution_note: str = "Issue automatically resolved") -> bool:
        """Mark an active alert as resolved."""
        with self._lock:
            if alert_key in self._active_alerts:
                alert = self._active_alerts.pop(alert_key)
                alert["resolved_at"] = datetime.now(timezone.utc).isoformat()
                alert["resolution_note"] = resolution_note
                alert["status"] = "resolved"
                logger.info(f"[ALERT RESOLVED] {alert.get('title')}: {resolution_note}")
                return True
            return False

    def get_active_alerts(self) -> List[Dict[str, Any]]:
        """Return all currently active alerts."""
        with self._lock:
            return list(self._active_alerts.values())

    def get_alert_history(self) -> List[Dict[str, Any]]:
        """Return history of recent alerts."""
        with self._lock:
            return list(reversed(self._alert_history[-20:]))

    def _dispatch_in_app_notification(
        self,
        db: Session,
        title: str,
        message: str,
        severity: str
    ) -> None:
        """Deliver system notification to administrators using existing Notification models."""
        try:
            from app.models.user import User
            from app.models.notification import Notification

            # Find superusers or school admins
            admin_users = db.query(User).filter(
                User.is_superuser == True,
                User.is_active == True,
                User.is_deleted == False
            ).all()

            for admin in admin_users:
                notif = Notification(
                    school_id=admin.school_id or 1,
                    sender_id=admin.id,
                    recipient_id=admin.id,
                    title=f"[System Alert] {title}",
                    message=message,
                    notification_type="SYSTEM",
                    priority="HIGH" if severity in ("CRITICAL", "HIGH") else "NORMAL",
                    status="DELIVERED"
                )
                db.add(notif)
            db.commit()
        except Exception as e:
            logger.warning(f"Could not dispatch in-app admin alert notification: {e}")

    def reset(self) -> None:
        """Reset alert state for testing suites."""
        with self._lock:
            self._last_alert_time.clear()
            self._active_alerts.clear()
            self._alert_history.clear()


# Global singleton instance
alert_manager = SystemAlertManager()

