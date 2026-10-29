import re
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Dict, Any, Optional, Tuple
from app.core.config import settings


def is_valid_email(email: str) -> bool:
    """Validate email address format."""
    if not email or not isinstance(email, str):
        return False
    pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    return bool(re.match(pattern, email.strip()))


def mask_email(email: str) -> str:
    """Mask email for privacy in logs (e.g. s***@school.edu.in)."""
    if not email or "@" not in email:
        return "hidden@email.com"
    parts = email.strip().split("@")
    user, domain = parts[0], parts[1]
    if len(user) <= 2:
        masked_user = user[0] + "*"
    else:
        masked_user = user[0] + "*" * (len(user) - 2) + user[-1]
    return f"{masked_user}@{domain}"


class EmailService:
    """Provider-independent Email delivery service with templates and development mode."""

    @staticmethod
    def render_template(template_name: str, context: Dict[str, Any]) -> Tuple[str, str, str]:
        """
        Renders subject, HTML body, and plain-text body for a template.
        Returns: (subject, html_content, text_content)
        """
        school_name = context.get("school_name", settings.SMTP_FROM_NAME)
        
        if template_name in ["attendance", "attendance_absent"]:
            student_name = context.get("student_name", "Your Ward")
            class_name = context.get("class_name", "Assigned Class")
            att_date = context.get("date", "Today")
            subject = f"Attendance Notice: {student_name} marked Absent on {att_date} — {school_name}"
            
            html = f"""<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #FAF8F5; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 12px; border: 1px solid #E7DED5; overflow: hidden;">
    <div style="background-color: #6F4E37; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0; font-size: 20px;">{school_name}</h2>
      <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">Official Student Attendance Alert</p>
    </div>
    <div style="padding: 24px; color: #29231F; font-size: 14px; line-height: 1.6;">
      <p>Dear Parent / Guardian,</p>
      <p>This is to inform you that your ward, <strong>{student_name}</strong> ({class_name}), has been marked <span style="color: #B54747; font-weight: bold;">ABSENT</span> for official morning attendance on <strong>{att_date}</strong>.</p>
      <div style="background: #FAF8F5; border-left: 4px solid #B54747; padding: 12px; margin: 16px 0; font-size: 13px;">
        <strong>Action Required:</strong> If this absence was unplanned, please contact the class teacher or school administration promptly to regularize attendance.
      </div>
      <p style="margin-top: 24px;">Warm regards,<br><strong>Department of Student Welfare</strong><br>{school_name}</p>
    </div>
  </div>
</body>
</html>"""
            text = f"Dear Parent/Guardian, {student_name} ({class_name}) was marked ABSENT on {att_date}. Please contact {school_name} if this was unplanned."

        elif template_name in ["fee_reminder", "fee"]:
            student_name = context.get("student_name", "Student")
            invoice_no = context.get("invoice_number", "INV-2026")
            amount = context.get("amount", 0.0)
            due_date = context.get("due_date", "Upcoming")
            subject = f"School Fee Invoice Due Reminder: {invoice_no} (₹{amount:,.2f}) — {school_name}"

            html = f"""<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #FAF8F5; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 12px; border: 1px solid #E7DED5; overflow: hidden;">
    <div style="background-color: #6F4E37; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0; font-size: 20px;">{school_name}</h2>
      <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">Institutional Fee Management Reminder</p>
    </div>
    <div style="padding: 24px; color: #29231F; font-size: 14px; line-height: 1.6;">
      <p>Dear Parent / Guardian,</p>
      <p>We would like to remind you of the outstanding institutional fee invoice for <strong>{student_name}</strong>:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
        <tr><td style="padding: 8px; border-bottom: 1px solid #E7DED5; color: #766B63;">Invoice Reference:</td><td style="padding: 8px; border-bottom: 1px solid #E7DED5; font-weight: bold;">{invoice_no}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #E7DED5; color: #766B63;">Amount Outstanding:</td><td style="padding: 8px; border-bottom: 1px solid #E7DED5; font-weight: bold; color: #B7791F;">₹{amount:,.2f}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #E7DED5; color: #766B63;">Payment Due Date:</td><td style="padding: 8px; border-bottom: 1px solid #E7DED5; font-weight: bold;">{due_date}</td></tr>
      </table>
      <p>You can settle this invoice securely through the <strong>Parent Portal</strong> via UPI, Net Banking, or Debit Card.</p>
      <p style="margin-top: 24px;">Sincerely,<br><strong>Finance & Accounts Office</strong><br>{school_name}</p>
    </div>
  </div>
</body>
</html>"""
            text = f"Dear Parent, fee invoice {invoice_no} for {student_name} of amount ₹{amount:,.2f} is due on {due_date}. Please pay via Parent Portal."

        elif template_name in ["homework", "homework_assigned"]:
            title = context.get("title", "New Assignment")
            subject_name = context.get("subject_name", "Academic Subject")
            due_date = context.get("due_date", "Upcoming")
            teacher_name = context.get("teacher_name", "Faculty")
            subject = f"New Assignment: {title} ({subject_name}) — Due {due_date}"

            html = f"""<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #FAF8F5; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 12px; border: 1px solid #E7DED5; overflow: hidden;">
    <div style="background-color: #6F4E37; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0; font-size: 20px;">{school_name}</h2>
      <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">Curriculum Assignment Notification</p>
    </div>
    <div style="padding: 24px; color: #29231F; font-size: 14px; line-height: 1.6;">
      <p>Hello,</p>
      <p>A new academic assignment has been assigned by <strong>{teacher_name}</strong> for <strong>{subject_name}</strong>:</p>
      <div style="background: #FAF8F5; border: 1px solid #E7DED5; border-radius: 8px; padding: 16px; margin: 16px 0;">
        <h3 style="margin: 0 0 8px 0; color: #6F4E37;">{title}</h3>
        <p style="margin: 0; font-size: 13px; color: #4A3325;">Submission Deadline: <strong>{due_date}</strong></p>
      </div>
      <p>Log in to the Student Portal to view full instructions and submit your response.</p>
    </div>
  </div>
</body>
</html>"""
            text = f"New Assignment: {title} ({subject_name}) assigned by {teacher_name}. Due Date: {due_date}. Review in Student Portal."

        elif template_name in ["exam", "examination", "exam_schedule"]:
            exam_name = context.get("exam_name", "Examination")
            start_date = context.get("start_date", "Upcoming")
            subject = f"Official Examination Schedule Published: {exam_name} — {school_name}"

            html = f"""<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #FAF8F5; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 12px; border: 1px solid #E7DED5; overflow: hidden;">
    <div style="background-color: #6F4E37; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0; font-size: 20px;">{school_name}</h2>
      <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">Office of the Controller of Examinations</p>
    </div>
    <div style="padding: 24px; color: #29231F; font-size: 14px; line-height: 1.6;">
      <p>Dear Student and Parent,</p>
      <p>The official date-sheet and timetable for <strong>{exam_name}</strong> starting on <strong>{start_date}</strong> has been published.</p>
      <p>Please inspect the examination timetable in your portal for subject dates, hall allocations, and timings.</p>
    </div>
  </div>
</body>
</html>"""
            text = f"Notice: Examination schedule for {exam_name} (starts {start_date}) has been published. View timetable in your portal."

        else:
            # General announcement / notice
            title = context.get("title", "School Notice")
            body_content = context.get("content", context.get("message", "Please check your portal."))
            subject = f"Circular: {title} — {school_name}"

            html = f"""<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #FAF8F5; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 12px; border: 1px solid #E7DED5; overflow: hidden;">
    <div style="background-color: #6F4E37; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0; font-size: 20px;">{school_name}</h2>
      <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">Official School Circular</p>
    </div>
    <div style="padding: 24px; color: #29231F; font-size: 14px; line-height: 1.6;">
      <h3 style="color: #6F4E37; margin-top: 0;">{title}</h3>
      <p>{body_content}</p>
      <p style="margin-top: 24px;">Sincerely,<br><strong>School Administration</strong><br>{school_name}</p>
    </div>
  </div>
</body>
</html>"""
            text = f"{title}\n\n{body_content}\n\n{school_name}"

        return subject, html, text

    @classmethod
    def send_email(
        cls,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> Dict[str, Any]:
        """
        Sends an email using configured SMTP or safely mocks in development mode.
        Returns delivery result dict: {'success': bool, 'status': str, 'message_id': str, 'error': str}
        """
        if not is_valid_email(to_email):
            return {
                "success": False,
                "status": "Failed",
                "message_id": None,
                "error": f"Invalid recipient email format: '{to_email}'"
            }

        # Safe Development Mode Check
        if settings.EMAIL_DEV_MODE:
            mock_id = f"dev-email-{abs(hash(to_email + subject)) % 10000000:07d}"
            # Log masked email for privacy
            return {
                "success": True,
                "status": "Delivered",
                "message_id": mock_id,
                "dev_mode": True,
                "masked_recipient": mask_email(to_email),
                "error": None
            }

        # Live SMTP Delivery
        if not settings.SMTP_HOST:
            return {
                "success": False,
                "status": "Failed",
                "message_id": None,
                "dev_mode": False,
                "masked_recipient": mask_email(to_email),
                "error": "SMTP server host is not configured in environment"
            }

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
            msg["To"] = to_email

            part1 = MIMEText(text_body, "plain", "utf-8")
            part2 = MIMEText(html_body, "html", "utf-8")
            msg.attach(part1)
            msg.attach(part2)

            server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10)
            if settings.SMTP_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)

            server.sendmail(settings.SMTP_FROM_EMAIL, [to_email], msg.as_string())
            server.quit()

            msg_id = f"smtp-{abs(hash(to_email + subject)) % 10000000:07d}"
            return {
                "success": True,
                "status": "Delivered",
                "message_id": msg_id,
                "dev_mode": False,
                "masked_recipient": mask_email(to_email),
                "error": None
            }
        except Exception as e:
            # Graceful error handling without crashing main API
            return {
                "success": False,
                "status": "Failed",
                "message_id": None,
                "dev_mode": False,
                "masked_recipient": mask_email(to_email),
                "error": str(e)
            }

