import sys
import os
from typing import Optional, List
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from sqlalchemy import text
from app.models.school import School, SchoolSetting, AcademicYear
from app.models.rbac import Role, Permission, RolePermission, UserRole
from app.models.user import User
from app.models.audit import AuditLog
from app.models.academic import Class, Section, StudentEnrollment
from app.models.teacher import Teacher
from app.models.student import Student, Guardian, StudentGuardian
from app.models.admission import AdmissionApplication, AdmissionDocument
from app.models.subject import Subject, ClassSubject, TeacherSubjectAllocation
from app.models.timetable import TimetablePeriod, TimetableEntry, TimetablePublicationHistory
from app.models.attendance import StudentAttendance, StaffAttendance, AttendanceCorrectionHistory, AttendanceAlert, AttendanceSetting
from app.models.finance import (
    FeeCategory,
    FeeStructure,
    FeeStructureItem,
    StudentFeeAssignment,
    Invoice,
    InvoiceItem,
    Payment,
    PaymentAllocation,
    Scholarship,
    StudentFeeAdjustment,
    LateFeeAssessment,
    RefundRequest,
    PaymentGatewayOrder,
    PaymentGatewayEvent,
    Expense
)
from app.models.communication import Announcement, Notification, Homework, HomeworkSubmission, SchoolMessage
from app.models.examination import Examination, ExamSubject, Mark, ReportCard
from app.services.grade_service import calculate_cbse_grade, calculate_overall_metrics
import app.models
from app.models.transport import Vehicle, Driver, Attendant, TransportRoute, TransportStop, StudentTransportAllocation, TransportAttendance, VehicleLocation
from app.models.library import Book, BookCopy, BookIssue, BookReservation, LibrarySetting
from app.models.hostel import Hostel, HostelRoom, HostelBed, HostelAllocation, HostelAttendance, HostelOuting
from app.models.inventory import Supplier, InventoryItem, PurchaseOrder, PurchaseOrderItem, InventoryStockMovement, AssetAssignment
from app.models.report import ReportLog, ScheduledReport

# 17 Official User Roles
SYSTEM_ROLES = [
    ("Super Admin", "super_admin", "Full unrestricted access across all schools and system configurations"),
    ("School Admin", "school_admin", "Primary administrative manager of school operations"),
    ("Principal", "principal", "Chief executive for academic, staff, and student governance"),
    ("Vice Principal", "vice_principal", "Assists principal with academic oversight and discipline"),
    ("Academic Coordinator", "academic_coordinator", "Curriculum planner and timetable coordinator"),
    ("Teacher", "teacher", "Classroom educator with class and grading access"),
    ("Class Teacher", "class_teacher", "Assigned class mentor with attendance and report card authority"),
    ("Accountant", "accountant", "Fee collection, invoices, receipts, and school financial ledger"),
    ("HR Manager", "hr_manager", "Staff onboarding, payroll, leaves, and employment records"),
    ("Receptionist", "receptionist", "Front office, visitor registry, and admission enquiry desk"),
    ("Librarian", "librarian", "Book inventory, borrowing cards, and library circulation"),
    ("Transport Manager", "transport_manager", "Bus fleet, routes, stops, and transport allocation"),
    ("Hostel Warden", "hostel_warden", "Hostel rooms, mess, hostel attendance, and discipline"),
    ("Nurse or Medical Staff", "medical_staff", "First-aid, health records, medical alerts, and nurse visits"),
    ("Student", "student", "Student portal for attendance, timetable, homework, and marks"),
    ("Parent or Guardian", "parent", "Parent portal for child performance, fees, receipts, and alerts"),
    ("Support Staff", "support_staff", "Non-instructional campus support operations"),
]

PERMISSIONS = [
    ("View School Settings", "settings:view", "settings", "Ability to view school settings and profile"),
    ("Edit School Settings", "settings:edit", "settings", "Ability to modify school configuration and profile"),
    ("Manage Academic Calendar", "calendar:manage", "settings", "Ability to manage terms and academic years"),
    ("View Users", "user:view", "users", "View user accounts and profiles"),
    ("Create Users", "user:create", "users", "Create new system user accounts"),
    ("Edit Users", "user:edit", "users", "Modify existing user profiles"),
    ("Manage Roles & Permissions", "rbac:manage", "rbac", "Assign and modify role permissions"),
    ("View Students", "student:view", "students", "View student registry and profiles"),
    ("Manage Students", "student:manage", "students", "Enroll, update, and transfer students"),
    ("View Admissions", "admission:view", "admissions", "Access admission pipeline and applications"),
    ("Process Admissions", "admission:process", "admissions", "Review, interview, and enroll applicants"),
    ("View Academics", "academic:view", "academics", "View classes, sections, subjects, and curriculum"),
    ("Manage Academics", "academic:manage", "academics", "Configure classes, assign teachers, and manage syllabus"),
    ("Manage Timetable", "timetable:manage", "academics", "Generate and edit school timetables"),
    ("View Attendance", "attendance:view", "attendance", "View student and staff attendance"),
    ("Mark Student Attendance", "attendance:mark_student", "attendance", "Record daily/period student attendance"),
    ("Mark Staff Attendance", "attendance:mark_staff", "attendance", "Record staff check-in/check-out"),
    ("Manage Exams", "exam:manage", "exams", "Create exams and schedules"),
    ("Enter Marks", "marks:enter", "exams", "Input subject marks and assessments"),
    ("Publish Report Cards", "reports:publish_cards", "exams", "Generate and publish student report cards"),
    ("View Fees", "fee:view", "fees", "View fee structures and invoice statuses"),
    ("Collect Fees", "fee:collect", "fees", "Record payments, collect fees, and generate receipts"),
    ("Manage Fee Structures", "fee:manage", "fees", "Create fee categories, discounts, and late fees"),
    ("View Accounting Ledger", "accounting:view", "accounting", "Access school income, expenses, and ledger"),
    ("Manage Employees", "employee:manage", "hr", "Manage employee records and contracts"),
    ("Process Payroll", "payroll:process", "hr", "Generate monthly salary sheets and payslips"),
    ("Manage Leaves", "leave:manage", "hr", "Approve and reject staff and teacher leaves"),
    ("Manage Library", "library:manage", "library", "Manage book catalog and circulation"),
    ("View Library", "library:view", "library", "View library catalogue and borrow status"),
    ("Manage Transport", "transport:manage", "transport", "Manage vehicles, routes, and stops"),
    ("View Transport", "transport:view", "transport", "View vehicles, routes, and schedules"),
    ("Manage Hostel", "hostel:manage", "hostel", "Manage hostel buildings, rooms, and allocations"),
    ("View Hostel", "hostel:view", "hostel", "View hostel rooms, allocations, and outings"),
    ("Manage Inventory", "inventory:manage", "inventory", "Manage inventory items, purchase orders, and stock"),
    ("View Inventory", "inventory:view", "inventory", "View inventory items and stock levels"),
    ("View Audit Logs", "audit:view", "audit", "Inspect immutable security audit trail"),
]

def run_schema_migrations():
    """Safely add Phase 2 & Phase 3 columns to existing SQLite tables if not already present."""
    with engine.connect() as conn:
        migrations = [
            ("academic_years", [("status", "VARCHAR(50) DEFAULT 'Active'")]),
            ("classes", [("status", "VARCHAR(50) DEFAULT 'Active'"), ("display_order", "INTEGER DEFAULT 1")]),
            ("sections", [("school_id", "INTEGER DEFAULT 1"), ("status", "VARCHAR(50) DEFAULT 'Active'")]),
            ("students", [
                ("middle_name", "VARCHAR(100)"),
                ("religion", "VARCHAR(50)"),
                ("mother_tongue", "VARCHAR(50)"),
                ("emergency_contact", "VARCHAR(50)"),
                ("medical_notes", "TEXT")
            ]),
            ("guardians", [
                ("alternate_phone", "VARCHAR(50)"),
                ("city", "VARCHAR(100) DEFAULT 'New Delhi'"),
                ("state", "VARCHAR(100) DEFAULT 'Delhi'"),
                ("postal_code", "VARCHAR(20) DEFAULT '110075'"),
                ("emergency_contact", "VARCHAR(50)"),
                ("status", "VARCHAR(50) DEFAULT 'Active'")
            ]),
            ("teachers", [
                ("date_of_birth", "DATE"),
                ("gender", "VARCHAR(20) DEFAULT 'Male'")
            ]),
            ("admission_applications", [
                ("applicant_middle_name", "VARCHAR(100)"),
                ("remarks", "TEXT")
            ]),
            ("subjects", [
                ("status", "VARCHAR(20) DEFAULT 'Active'")
            ]),
            ("class_subjects", [
                ("academic_year_id", "INTEGER"),
                ("status", "VARCHAR(20) DEFAULT 'Active'")
            ]),
            ("student_attendance", [
                ("academic_year_id", "INTEGER"),
                ("is_finalized", "BOOLEAN DEFAULT 0"),
                ("finalized_by_id", "INTEGER"),
                ("finalized_at", "DATETIME")
            ]),
            ("timetable_entries", [
                ("timetable_type", "VARCHAR(50) DEFAULT 'Regular'"),
                ("is_published", "BOOLEAN DEFAULT 1"),
                ("status", "VARCHAR(20) DEFAULT 'Published'")
            ]),
            ("fee_structures", [
                ("code", "VARCHAR(50)"),
                ("description", "TEXT"),
                ("section_id", "INTEGER")
            ]),
            ("fee_structure_items", [
                ("is_optional", "BOOLEAN DEFAULT 0")
            ]),
            ("invoices", [
                ("scholarship_amount", "FLOAT DEFAULT 0.0"),
                ("tax_amount", "FLOAT DEFAULT 0.0"),
                ("cancellation_reason", "TEXT"),
                ("cancelled_by_id", "INTEGER"),
                ("cancelled_at", "DATETIME")
            ]),
            ("payments", [
                ("external_transaction_id", "VARCHAR(100)"),
                ("refunded_amount", "FLOAT DEFAULT 0.0")
            ]),
            ("examinations", [
                ("exam_code", "VARCHAR(50)"),
                ("status", "VARCHAR(50) DEFAULT 'Draft'"),
                ("marks_submission_deadline", "DATE"),
                ("marks_published_date", "DATE"),
                ("cancellation_reason", "TEXT"),
                ("applicable_class_ids", "JSON"),
                ("created_by_id", "INTEGER")
            ]),
            ("exam_subjects", [
                ("section_id", "INTEGER"),
                ("max_theory_marks", "FLOAT DEFAULT 80.0"),
                ("max_practical_marks", "FLOAT DEFAULT 0.0"),
                ("max_internal_marks", "FLOAT DEFAULT 20.0"),
                ("is_compulsory", "BOOLEAN DEFAULT 1"),
                ("is_graded_only", "BOOLEAN DEFAULT 0"),
                ("contributes_to_total", "BOOLEAN DEFAULT 1"),
                ("instructions", "TEXT")
            ]),
            ("marks", [
                ("theory_marks", "FLOAT"),
                ("practical_marks", "FLOAT"),
                ("internal_marks", "FLOAT"),
                ("is_exempt", "BOOLEAN DEFAULT 0"),
                ("status", "VARCHAR(30) DEFAULT 'Draft'"),
                ("submitted_at", "DATETIME"),
                ("submitted_by_id", "INTEGER"),
                ("approved_at", "DATETIME"),
                ("approved_by_id", "INTEGER"),
                ("return_reason", "TEXT")
            ])
        ]
        for table, col_defs in migrations:
            try:
                res = conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
                existing_cols = {row[1] for row in res}
                for col_name, col_type in col_defs:
                    if col_name not in existing_cols:
                        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_type}"))
                conn.commit()
            except Exception:
                pass

        # Seed initial fee categories if none exist
        try:
            cat_count = conn.execute(text("SELECT count(*) FROM fee_categories")).scalar()
            if cat_count == 0:
                categories = [
                    ("Tuition Fee", "TUITION", "Regular curriculum instructional fee"),
                    ("Admission Fee", "ADMISSION", "One-time admission processing fee"),
                    ("Registration Fee", "REGISTRATION", "Annual academic registration fee"),
                    ("Examination Fee", "EXAMINATION", "Term assessments and board evaluation fee"),
                    ("Laboratory Fee", "LABORATORY", "STEM and science laboratory consumables fee"),
                    ("Library Fee", "LIBRARY", "Library access and digital subscription fee"),
                    ("Transport Fee", "TRANSPORT", "School bus and van fleet transit fee"),
                    ("Hostel Fee", "HOSTEL", "Boarding, lodging, and mess fee"),
                    ("Sports Fee", "SPORTS", "Sports facilities and athletic training fee"),
                    ("Miscellaneous Fee", "MISC", "General campus activities and co-curricular charges"),
                ]
                now_str = datetime.utcnow().isoformat()
                for name, code, desc in categories:
                    conn.execute(text(
                        "INSERT INTO fee_categories (school_id, name, code, description, status, created_at, updated_at) "
                        "VALUES (1, :name, :code, :desc, 'Active', :now, :now)"
                    ), {"name": name, "code": code, "desc": desc, "now": now_str})
                conn.commit()
        except Exception:
            pass

        # Create any newly registered tables (grading_scales, examination_registrations, etc.)
        try:
            Base.metadata.create_all(bind=engine)
        except Exception:
            pass

        # Seed default Grading Scale if none exist
        try:
            scale_count = conn.execute(text("SELECT count(*) FROM grading_scales")).scalar()
            if scale_count == 0:
                now_str = datetime.utcnow().isoformat()
                conn.execute(text(
                    "INSERT INTO grading_scales (school_id, name, code, scale_type, description, is_default, created_at) "
                    "VALUES (1, 'CBSE Standard 9-Point Scale', 'CBSE_9_POINT', 'Percentage', 'Standard CBSE Secondary and Senior Secondary evaluation matrix', 1, :now)"
                ), {"now": now_str})
                scale_id = conn.execute(text("SELECT id FROM grading_scales WHERE code = 'CBSE_9_POINT'")).scalar()
                
                rules = [
                    ("A1", 91.0, 100.0, 10.0, "Outstanding / Top 1/8th", 1, 1),
                    ("A2", 81.0, 90.99, 9.0, "Excellent / Next 1/8th", 1, 1),
                    ("B1", 71.0, 80.99, 8.0, "Very Good / Next 1/8th", 1, 0),
                    ("B2", 61.0, 70.99, 7.0, "Good / Next 1/8th", 1, 0),
                    ("C1", 51.0, 60.99, 6.0, "Fair / Next 1/8th", 1, 0),
                    ("C2", 41.0, 50.99, 5.0, "Average / Next 1/8th", 1, 0),
                    ("D", 33.0, 40.99, 4.0, "Pass / Next 1/8th", 1, 0),
                    ("E1", 21.0, 32.99, 0.0, "Needs Improvement / Compartment", 0, 0),
                    ("E2", 0.0, 20.99, 0.0, "Needs Improvement / Repeat", 0, 0),
                ]
                for gr, min_p, max_p, gp, desc, is_p, is_d in rules:
                    conn.execute(text(
                        "INSERT INTO grading_scale_rules (grading_scale_id, grade, min_percentage, max_percentage, grade_point, description, is_passing, is_distinction) "
                        "VALUES (:sid, :gr, :min_p, :max_p, :gp, :desc, :is_p, :is_d)"
                    ), {"sid": scale_id, "gr": gr, "min_p": min_p, "max_p": max_p, "gp": gp, "desc": desc, "is_p": is_p, "is_d": is_d})
                conn.commit()
        except Exception:
            pass

        # Ensure existing examinations have valid status and code
        try:
            conn.execute(text(
                "UPDATE examinations SET exam_code = 'EXAM-2026-HY' WHERE name LIKE '%Half-Yearly%' AND (exam_code IS NULL OR exam_code = '')"
            ))
            conn.execute(text(
                "UPDATE examinations SET status = 'Published' WHERE is_published = 1 AND (status IS NULL OR status = 'Draft')"
            ))
            conn.execute(text(
                "UPDATE examinations SET status = 'Scheduled' WHERE is_published = 0 AND (status IS NULL OR status = 'Draft')"
            ))
            conn.execute(text(
                "UPDATE timetable_entries SET is_published = 1, status = 'Published' WHERE is_published IS NULL OR is_published = 0"
            ))
            conn.commit()
        except Exception:
            pass

        # Phase 7: Multi-Channel Communication & Notifications Schema Migration
        try:
            notif_cols = [r[1] for r in conn.execute(text("PRAGMA table_info(notifications)")).fetchall()]
            if "priority" not in notif_cols:
                conn.execute(text("ALTER TABLE notifications ADD COLUMN priority VARCHAR(20) DEFAULT 'Normal'"))
            if "dedup_key" not in notif_cols:
                conn.execute(text("ALTER TABLE notifications ADD COLUMN dedup_key VARCHAR(100)"))
            conn.commit()
        except Exception:
            pass

        try:
            ann_cols = [r[1] for r in conn.execute(text("PRAGMA table_info(announcements)")).fetchall()]
            if "scheduled_publish_date" not in ann_cols:
                conn.execute(text("ALTER TABLE announcements ADD COLUMN scheduled_publish_date DATE"))
            conn.commit()
        except Exception:
            pass

        try:
            Base.metadata.create_all(bind=engine)
        except Exception:
            pass


def init_db(db: Session):
    Base.metadata.create_all(bind=engine)
    run_schema_migrations()

    # 1. Seed Roles
    role_map = {}
    for name, slug, desc in SYSTEM_ROLES:
        role = db.query(Role).filter(Role.slug == slug).first()
        if not role:
            role = Role(name=name, slug=slug, description=desc, is_system=True)
            db.add(role)
            db.flush()
        role_map[slug] = role

    # 2. Seed Permissions
    perm_map = {}
    for name, slug, mod, desc in PERMISSIONS:
        perm = db.query(Permission).filter(Permission.slug == slug).first()
        if not perm:
            perm = Permission(name=name, slug=slug, module=mod, description=desc)
            db.add(perm)
            db.flush()
        perm_map[slug] = perm

    # 3. Associate Permissions
    admin_role = role_map["school_admin"]
    for p in perm_map.values():
        existing = db.query(RolePermission).filter_by(role_id=admin_role.id, permission_id=p.id).first()
        if not existing:
            db.add(RolePermission(role_id=admin_role.id, permission_id=p.id))

    principal_role = role_map["principal"]
    for p_slug, p in perm_map.items():
        if not p_slug.startswith("payroll:"):
            existing = db.query(RolePermission).filter_by(role_id=principal_role.id, permission_id=p.id).first()
            if not existing:
                db.add(RolePermission(role_id=principal_role.id, permission_id=p.id))

    db.commit()

    # 4. Seed Default School
    school = db.query(School).filter(School.code == "DPS001").first()
    if not school:
        school = School(
            code="DPS001",
            name="Delhi Public International School",
            motto="Service Before Self & Academic Excellence",
            email="admin@dpis-school.edu.in",
            phone="+91 11 2689 4500",
            alternate_phone="+91 11 2689 4501",
            website="https://dpis-school.edu.in",
            address="Plot No. 12, Institutional Area, Sector 5",
            city="New Delhi",
            state="Delhi",
            country="India",
            postal_code="110075",
            registration_number="REG/DEL/2012/8892",
            affiliation_number="CBSE/AFF/2730124",
            board="CBSE"
        )
        db.add(school)
        db.flush()

        settings = SchoolSetting(
            school_id=school.id,
            timezone="Asia/Kolkata",
            currency_code="INR",
            currency_symbol="₹",
            school_start_time="08:00",
            school_end_time="14:30",
            grading_system="CBSE_9_POINT",
            min_attendance_percentage=75,
            fee_grace_period_days=10,
            late_fee_per_day=50,
            primary_color="#6F4E37",
            secondary_color="#FAF8F5",
            accent_color="#B08968"
        )
        db.add(settings)

    acad_year = db.query(AcademicYear).filter(AcademicYear.school_id == school.id, AcademicYear.is_current == True).first()
    if not acad_year:
        acad_year = AcademicYear(
            school_id=school.id,
            name="2026-2027",
            start_date=date(2026, 4, 1),
            end_date=date(2027, 3, 31),
            is_current=True,
            description="Academic Session 2026-2027"
        )
        db.add(acad_year)
        db.flush()

    # 5. Seed Core Administrative Users
    super_admin = db.query(User).filter(User.username == "admin").first()
    if not super_admin:
        super_admin = User(
            school_id=school.id,
            email="admin@school.edu.in",
            username="admin",
            first_name="Super",
            last_name="Administrator",
            phone="+91 9811002233",
            hashed_password=get_password_hash("admin123"),
            is_superuser=True,
            is_staff=True,
            is_active=True
        )
        db.add(super_admin)
        db.flush()
        db.add(UserRole(user_id=super_admin.id, role_id=role_map["super_admin"].id))

    # 6. Seed Faculty (Teachers)
    sample_teachers = [
        ("Anita", "Singh", "teacher@school.edu.in", "+91 9811006677", "PGT Mathematics", "Mathematics", "M.Sc Mathematics, B.Ed", 8, "Calculus & Algebra"),
        ("Ramesh", "Verma", "ramesh.verma@school.edu.in", "+91 9811001122", "PGT Physics", "Science", "M.Sc Physics, M.Ed", 11, "Electromagnetism & Optics"),
        ("Sunita", "Rao", "sunita.rao@school.edu.in", "+91 9811003344", "TGT English Literature", "Humanities", "M.A. English, B.Ed", 6, "Grammar & Creative Writing"),
        ("Meenakshi", "Iyer", "meenakshi.iyer@school.edu.in", "+91 9811005566", "TGT Biology", "Science", "M.Sc Zoology, B.Ed", 7, "Genetics & Botany"),
        ("Vikram", "Khanna", "vikram.khanna@school.edu.in", "+91 9811007788", "PGT Computer Science", "Computer Science", "M.Tech CSE, B.Ed", 9, "Python, AI & Data Structures"),
    ]

    teacher_objs = []
    for idx, (fn, ln, em, ph, des, dept, qual, exp, spec) in enumerate(sample_teachers):
        t = db.query(Teacher).filter(Teacher.email == em).first()
        if not t:
            t_user = db.query(User).filter(User.email == em).first()
            if not t_user:
                t_user = User(
                    school_id=school.id,
                    email=em,
                    username=em.split("@")[0],
                    first_name=fn,
                    last_name=ln,
                    phone=ph,
                    hashed_password=get_password_hash("teacher123"),
                    is_staff=True,
                    is_active=True
                )
                db.add(t_user)
                db.flush()
                db.add(UserRole(user_id=t_user.id, role_id=role_map["teacher"].id))
                if idx in [0, 1]:
                    db.add(UserRole(user_id=t_user.id, role_id=role_map["class_teacher"].id))

            t = Teacher(
                school_id=school.id,
                user_id=t_user.id,
                employee_id=f"EMP-TCH-{idx+1:04d}",
                first_name=fn,
                last_name=ln,
                email=em,
                phone=ph,
                designation=des,
                department=dept,
                qualification=qual,
                experience_years=exp,
                joining_date=date(2020 + (idx % 4), 6, 1),
                employment_status="Active",
                specialization=spec,
                address="Delhi Teachers Colony, Dwarka, New Delhi"
            )
            db.add(t)
            db.flush()
        teacher_objs.append(t)

    # 7. Seed Classes and Sections
    class_configs = [
        ("Class 1", "CLS-01", "Primary", 1),
        ("Class 2", "CLS-02", "Primary", 2),
        ("Class 3", "CLS-03", "Primary", 3),
        ("Class 4", "CLS-04", "Primary", 4),
        ("Class 5", "CLS-05", "Primary", 5),
        ("Class 6", "CLS-06", "Middle", 6),
        ("Class 7", "CLS-07", "Middle", 7),
        ("Class 8", "CLS-08", "Middle", 8),
        ("Class 9", "CLS-09", "Secondary", 9),
        ("Class 10", "CLS-10", "Secondary", 10),
        ("Class 11", "CLS-11", "Senior Secondary", 11),
        ("Class 12", "CLS-12", "Senior Secondary", 12),
    ]

    class_objs = []
    section_objs = []
    for c_name, c_code, c_stage, c_order in class_configs:
        cls_item = db.query(Class).filter(Class.school_id == school.id, Class.code == c_code).first()
        if not cls_item:
            cls_item = Class(
                school_id=school.id,
                name=c_name,
                code=c_code,
                stage=c_stage,
                order_index=c_order,
                description=f"{c_name} CBSE Curriculum"
            )
            db.add(cls_item)
            db.flush()

            for sec_idx, s_name in enumerate(["A", "B"]):
                mentor = teacher_objs[sec_idx % len(teacher_objs)] if (c_order in [9, 10, 11, 12]) else None
                sec = Section(
                    class_id=cls_item.id,
                    name=s_name,
                    room_number=f"Room {c_order*10 + sec_idx + 1}",
                    capacity=40,
                    class_teacher_id=mentor.id if mentor else None
                )
                db.add(sec)
                db.flush()
                section_objs.append(sec)
        class_objs.append(cls_item)

    # 8. Seed Students
    sample_students_data = [
        ("Aarav", "Gupta", date(2010, 5, 14), "Male", "B+", "Class 10", "A", "Rajesh Gupta", "+91 9876500111", "Software Architect"),
        ("Diya", "Sharma", date(2010, 8, 22), "Female", "O+", "Class 10", "A", "Sunil Sharma", "+91 9876500222", "Civil Engineer"),
        ("Vivaan", "Malhotra", date(2011, 2, 10), "Male", "A+", "Class 9", "A", "Vikram Malhotra", "+91 9876500333", "Financial Analyst"),
        ("Ananya", "Choudhury", date(2011, 11, 5), "Female", "AB+", "Class 9", "B", "Amit Choudhury", "+91 9876500444", "Doctor"),
        ("Reyansh", "Verma", date(2012, 4, 18), "Male", "O+", "Class 8", "A", "Suresh Verma", "+91 9876500555", "Business Executive"),
        ("Isha", "Nair", date(2009, 9, 30), "Female", "A-", "Class 11", "A", "Kiran Nair", "+91 9876500666", "Professor"),
        ("Kabir", "Mehta", date(2008, 12, 12), "Male", "B+", "Class 12", "A", "Prakash Mehta", "+91 9876500777", "Senior Advocate"),
        ("Myra", "Kapoor", date(2014, 3, 25), "Female", "O+", "Class 6", "A", "Kunal Kapoor", "+91 9876500888", "Entrepreneur"),
    ]

    student_records = []
    for idx, (s_fn, s_ln, dob, gdr, bld, c_target_name, s_target_name, p_name, p_phone, p_occ) in enumerate(sample_students_data):
        stu = db.query(Student).filter(Student.first_name == s_fn, Student.last_name == s_ln).first()
        if not stu:
            cls_record = db.query(Class).filter(Class.name == c_target_name).first()
            sec_record = db.query(Section).filter(Section.class_id == cls_record.id, Section.name == s_target_name).first() if cls_record else None

            stu = Student(
                school_id=school.id,
                student_id=f"STU2026-{idx+1:04d}",
                admission_number=f"ADM-2026-{8800+idx+1}",
                first_name=s_fn,
                last_name=s_ln,
                date_of_birth=dob,
                gender=gdr,
                blood_group=bld,
                nationality="Indian",
                category="General",
                primary_phone=p_phone,
                email=f"{s_fn.lower()}.{s_ln.lower()}@student.edu.in",
                address="Sector 14, Rohini, New Delhi",
                city="New Delhi",
                state="Delhi",
                postal_code="110085",
                academic_year_id=acad_year.id,
                class_id=cls_record.id if cls_record else class_objs[0].id,
                section_id=sec_record.id if sec_record else None,
                roll_number=idx + 1,
                admission_date=date(2026, 4, 1),
                status="Active"
            )
            db.add(stu)
            db.flush()

            guardian = Guardian(
                school_id=school.id,
                first_name=p_name.split()[0],
                last_name=p_name.split()[-1],
                relationship_type="Father",
                phone=p_phone,
                email=f"{p_name.split()[0].lower()}@gmail.com",
                occupation=p_occ,
                address="Sector 14, Rohini, New Delhi",
                is_emergency_contact=True,
                is_authorized_pickup=True
            )
            db.add(guardian)
            db.flush()
            db.add(StudentGuardian(student_id=stu.id, guardian_id=guardian.id, is_primary=True, relationship_name="Father"))
        
        # Ensure StudentEnrollment record exists for student
        if stu:
            existing_enr = db.query(StudentEnrollment).filter_by(student_id=stu.id, academic_year_id=stu.academic_year_id).first()
            if not existing_enr:
                enr = StudentEnrollment(
                    school_id=stu.school_id,
                    student_id=stu.id,
                    academic_year_id=stu.academic_year_id,
                    class_id=stu.class_id,
                    section_id=stu.section_id,
                    roll_number=stu.roll_number,
                    enrollment_date=stu.admission_date or date(2026, 4, 1),
                    status="Active"
                )
                db.add(enr)
        student_records.append(stu)

    # 9. Phase 3: Seed Core Subjects
    subjects_data = [
        ("Mathematics", "SUB-MATH-10", "Theory", "Core", "Mathematics", 6, "CBSE Class 10 Standard Mathematics"),
        ("Physics", "SUB-PHY-10", "Theory + Practical", "Core", "Science", 6, "CBSE Secondary Physics & Lab Work"),
        ("Chemistry", "SUB-CHEM-10", "Theory + Practical", "Core", "Science", 5, "Chemical Reactions, Acids & Bases, Lab Experiments"),
        ("Biology", "SUB-BIO-10", "Theory + Practical", "Core", "Science", 5, "Life Processes, Control & Coordination, Heredity"),
        ("English Core", "SUB-ENG-10", "Theory", "Core", "Humanities", 6, "Literature, Formal Writing, Comprehension Skills"),
        ("Computer Science", "SUB-CS-10", "Theory + Practical", "Elective", "Computer Science", 5, "Python Programming, Database Management & Cyber Ethics"),
        ("Social Science", "SUB-SST-10", "Theory", "Core", "Humanities", 5, "History, Geography, Democratic Politics & Economics"),
        ("Hindi Course A", "SUB-HIN-10", "Theory", "Language", "Languages", 4, "CBSE Hindi Literature & Grammar"),
    ]

    subject_objs = []
    for s_name, s_code, s_type, s_cat, s_dept, s_cred, s_desc in subjects_data:
        sub = db.query(Subject).filter(Subject.school_id == school.id, Subject.code == s_code).first()
        if not sub:
            sub = Subject(
                school_id=school.id,
                name=s_name,
                code=s_code,
                type=s_type,
                category=s_cat,
                department=s_dept,
                credit_hours=s_cred,
                description=s_desc
            )
            db.add(sub)
            db.flush()
        subject_objs.append(sub)

    # Map Subjects to Class 10 with assigned faculty
    class10 = db.query(Class).filter(Class.name == "Class 10").first()
    if class10 and len(teacher_objs) >= 5 and len(subject_objs) >= 5:
        sub_teacher_pairs = [
            (subject_objs[0], teacher_objs[0]), # Maths -> Anita Singh
            (subject_objs[1], teacher_objs[1]), # Physics -> Ramesh Verma
            (subject_objs[4], teacher_objs[2]), # English -> Sunita Rao
            (subject_objs[3], teacher_objs[3]), # Biology -> Meenakshi Iyer
            (subject_objs[5], teacher_objs[4]), # Computer Science -> Vikram Khanna
        ]
        for sub_item, tch_item in sub_teacher_pairs:
            cs = db.query(ClassSubject).filter(ClassSubject.class_id == class10.id, ClassSubject.subject_id == sub_item.id).first()
            if not cs:
                cs = ClassSubject(class_id=class10.id, subject_id=sub_item.id, teacher_id=tch_item.id, is_compulsory=True)
                db.add(cs)

    # 10. Phase 3: Seed Timetable Periods
    period_configs = [
        (0, "Morning Assembly", "08:00", "08:20", True, 0),
        (1, "Period 1", "08:20", "09:05", False, 1),
        (2, "Period 2", "09:05", "09:50", False, 2),
        (3, "Period 3", "09:50", "10:35", False, 3),
        (4, "Fruit Break", "10:35", "10:50", True, 4),
        (5, "Period 4", "10:50", "11:35", False, 5),
        (6, "Period 5", "11:35", "12:20", False, 6),
        (7, "Lunch Break", "12:20", "13:00", True, 7),
        (8, "Period 6", "13:00", "13:45", False, 8),
        (9, "Period 7", "13:45", "14:30", False, 9),
    ]

    period_objs = []
    for p_num, p_name, p_start, p_end, p_break, p_order in period_configs:
        p = db.query(TimetablePeriod).filter(TimetablePeriod.school_id == school.id, TimetablePeriod.period_number == p_num).first()
        if not p:
            p = TimetablePeriod(
                school_id=school.id,
                period_number=p_num,
                name=p_name,
                start_time=p_start,
                end_time=p_end,
                is_break=p_break,
                order_index=p_order
            )
            db.add(p)
            db.flush()
        period_objs.append(p)

    # 11. Phase 3: Seed Weekly Timetable for Class 10 Section A
    sec_10a = db.query(Section).join(Class).filter(Class.name == "Class 10", Section.name == "A").first()
    if sec_10a and len(period_objs) >= 10 and len(subject_objs) >= 6:
        # Non-break periods: period index 1, 2, 3, 5, 6, 8, 9
        instructional_periods = [p for p in period_objs if not p.is_break]
        weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

        # Subject schedule rotation across days
        rotation = [
            # Monday
            [subject_objs[0], subject_objs[1], subject_objs[4], subject_objs[2], subject_objs[3], subject_objs[5], subject_objs[6]],
            # Tuesday
            [subject_objs[1], subject_objs[0], subject_objs[2], subject_objs[4], subject_objs[5], subject_objs[3], subject_objs[7]],
            # Wednesday
            [subject_objs[4], subject_objs[0], subject_objs[1], subject_objs[3], subject_objs[2], subject_objs[5], subject_objs[6]],
            # Thursday
            [subject_objs[0], subject_objs[5], subject_objs[4], subject_objs[1], subject_objs[3], subject_objs[2], subject_objs[7]],
            # Friday
            [subject_objs[5], subject_objs[1], subject_objs[0], subject_objs[4], subject_objs[2], subject_objs[6], subject_objs[3]],
        ]

        # Subject to Teacher mapping
        sub_to_teacher = {
            subject_objs[0].id: teacher_objs[0], # Maths -> Anita Singh
            subject_objs[1].id: teacher_objs[1], # Physics -> Ramesh Verma
            subject_objs[2].id: teacher_objs[1], # Chemistry -> Ramesh Verma
            subject_objs[3].id: teacher_objs[3], # Biology -> Meenakshi Iyer
            subject_objs[4].id: teacher_objs[2], # English -> Sunita Rao
            subject_objs[5].id: teacher_objs[4], # Computer Science -> Vikram Khanna
            subject_objs[6].id: teacher_objs[2], # Social Science -> Sunita Rao
            subject_objs[7].id: teacher_objs[2], # Hindi -> Sunita Rao
        }

        for day_idx, day_name in enumerate(weekdays):
            day_schedule = rotation[day_idx]
            for p_idx, sub_item in enumerate(day_schedule):
                if p_idx < len(instructional_periods):
                    target_p = instructional_periods[p_idx]
                    assigned_teacher = sub_to_teacher.get(sub_item.id, teacher_objs[0])
                    existing_tt = db.query(TimetableEntry).filter(
                        TimetableEntry.section_id == sec_10a.id,
                        TimetableEntry.day_of_week == day_name,
                        TimetableEntry.period_id == target_p.id
                    ).first()
                    if not existing_tt:
                        tt_entry = TimetableEntry(
                            school_id=school.id,
                            academic_year_id=acad_year.id,
                            class_id=sec_10a.class_id,
                            section_id=sec_10a.id,
                            day_of_week=day_name,
                            period_id=target_p.id,
                            subject_id=sub_item.id,
                            teacher_id=assigned_teacher.id,
                            room_number="Room 101"
                        )
                        db.add(tt_entry)

    # 12. Phase 3: Seed Sample Daily Attendance Records
    if sec_10a:
        students_10a = db.query(Student).filter(Student.section_id == sec_10a.id).all()
        today = date.today()
        # Seed for today and past 2 days
        for offset in range(3):
            att_date = today - timedelta(days=offset)
            if att_date.weekday() < 6: # Monday - Saturday
                for s_idx, stu_item in enumerate(students_10a):
                    existing_att = db.query(StudentAttendance).filter(
                        StudentAttendance.student_id == stu_item.id,
                        StudentAttendance.date == att_date
                    ).first()
                    if not existing_att:
                        # Diya Sharma (index 1) has absences to trigger low-attendance escalation alert (< 75%)
                        att_status = "Present"
                        if s_idx == 1 and offset in [1, 2]:
                            att_status = "Absent"
                        att_entry = StudentAttendance(
                            school_id=school.id,
                            student_id=stu_item.id,
                            class_id=sec_10a.class_id,
                            section_id=sec_10a.id,
                            date=att_date,
                            status=att_status,
                            marked_by_id=super_admin.id
                        )
                        db.add(att_entry)

    # 13. Phase 4: Seed Examination, Exam Subjects, Marks Ledger, and Report Cards
    exam = db.query(Examination).filter(Examination.school_id == school.id, Examination.name == "Half-Yearly Examination 2026-27").first()
    if not exam:
        exam = Examination(
            school_id=school.id,
            academic_year_id=acad_year.id,
            name="Half-Yearly Examination 2026-27",
            exam_type="Half-Yearly",
            start_date=date(2026, 9, 15),
            end_date=date(2026, 9, 28),
            description="CBSE Mid-Term Summative Assessment for Classes 9 to 12",
            is_published=True,
            published_at=datetime.utcnow()
        )
        db.add(exam)
        db.flush()

    if sec_10a:
        class_10 = db.query(Class).filter(Class.id == sec_10a.class_id).first()
        core_subjects = db.query(Subject).filter(
            Subject.school_id == school.id,
            Subject.code.in_(["SUB-MATH-10", "SUB-PHY-10", "SUB-CHEM-10", "SUB-BIO-10", "SUB-ENG-10"])
        ).all()

        exam_subject_objs = []
        exam_dates = [
            date(2026, 9, 15),
            date(2026, 9, 18),
            date(2026, 9, 21),
            date(2026, 9, 24),
            date(2026, 9, 28)
        ]

        for idx, sub in enumerate(core_subjects):
            es = db.query(ExamSubject).filter(
                ExamSubject.examination_id == exam.id,
                ExamSubject.class_id == class_10.id,
                ExamSubject.subject_id == sub.id
            ).first()
            if not es:
                assigned_teacher = teacher_objs[idx % len(teacher_objs)] if teacher_objs else None
                es = ExamSubject(
                    examination_id=exam.id,
                    class_id=class_10.id,
                    subject_id=sub.id,
                    exam_date=exam_dates[idx % len(exam_dates)],
                    start_time="09:00",
                    end_time="12:00",
                    max_marks=100.0,
                    pass_marks=33.0,
                    room_number="Examination Hall 1",
                    invigilator_id=assigned_teacher.id if assigned_teacher else None
                )
                db.add(es)
                db.flush()
            exam_subject_objs.append(es)

        # Seed Marks for Class 10 Section A Students
        students_10a = db.query(Student).filter(Student.section_id == sec_10a.id).all()
        # Student 1: Aarav Gupta (High Achiever: 95, 88, 92, 86, 90)
        # Student 2: Diya Sharma (Good: 78, 82, 74, 70, 85)
        scores_matrix = {
            0: [95.0, 88.0, 92.0, 86.0, 90.0],
            1: [78.0, 82.0, 74.0, 70.0, 85.0]
        }

        for s_idx, stu in enumerate(students_10a):
            stu_scores = scores_matrix.get(s_idx, [80.0, 80.0, 80.0, 80.0, 80.0])
            marks_items = []

            for es_idx, es in enumerate(exam_subject_objs):
                score = stu_scores[es_idx % len(stu_scores)]
                existing_m = db.query(Mark).filter(
                    Mark.exam_subject_id == es.id,
                    Mark.student_id == stu.id
                ).first()

                grade, grade_pt = calculate_cbse_grade(score, es.max_marks)

                if not existing_m:
                    m = Mark(
                        exam_subject_id=es.id,
                        student_id=stu.id,
                        marks_obtained=score,
                        is_absent=False,
                        grade=grade,
                        grade_point=grade_pt,
                        remarks="Consistent analytical reasoning and commendable effort.",
                        entered_by_id=super_admin.id,
                        verified_by_id=super_admin.id
                    )
                    db.add(m)
                
                marks_items.append({
                    "marks_obtained": score,
                    "max_marks": es.max_marks,
                    "is_absent": False,
                    "grade": grade,
                    "grade_point": grade_pt
                })

            # Generate Report Card
            existing_rc = db.query(ReportCard).filter(
                ReportCard.examination_id == exam.id,
                ReportCard.student_id == stu.id
            ).first()

            if not existing_rc:
                metrics = calculate_overall_metrics(marks_items)
                att_pct = 100.0 if s_idx == 0 else 33.3
                
                rc = ReportCard(
                    school_id=school.id,
                    academic_year_id=acad_year.id,
                    examination_id=exam.id,
                    student_id=stu.id,
                    class_id=class_10.id,
                    section_id=sec_10a.id,
                    total_marks_obtained=metrics["total_marks_obtained"],
                    total_max_marks=metrics["total_max_marks"],
                    percentage=metrics["percentage"],
                    overall_grade=metrics["overall_grade"],
                    overall_cgpa=metrics["overall_cgpa"],
                    attendance_percentage=att_pct,
                    class_rank=s_idx + 1,
                    teacher_remarks=f"{stu.full_name} exhibits exemplary diligence, strong conceptual grasp, and disciplined classroom conduct.",
                    principal_remarks="Outstanding performance. Promoted with Distinction.",
                    co_curricular_grades={
                        "Work Education": "A1",
                        "Art Education": "A1",
                        "Health & Physical Education": "A",
                        "Discipline": "A1"
                    },
                    promotion_status=metrics["promotion_status"],
                    is_published=True,
                    published_at=datetime.utcnow()
                )
                db.add(rc)

    # 13b. Seed Fee Categories
    sample_categories = [
        ("Tuition Fee", "TUITION", "Regular curriculum instructional fee"),
        ("Admission Fee", "ADMISSION", "One-time admission processing fee"),
        ("Registration Fee", "REGISTRATION", "Annual academic registration fee"),
        ("Examination Fee", "EXAMINATION", "Term assessments and board evaluation fee"),
        ("Laboratory Fee", "LABORATORY", "STEM and science laboratory consumables fee"),
        ("Library Fee", "LIBRARY", "Library access and digital subscription fee"),
        ("Transport Fee", "TRANSPORT", "School bus and van fleet transit fee"),
        ("Hostel Fee", "HOSTEL", "Boarding, lodging, and mess fee"),
        ("Sports Fee", "SPORTS", "Sports facilities and athletic training fee"),
        ("Miscellaneous Fee", "MISC", "General campus activities and co-curricular charges"),
    ]
    for cat_name, cat_code, cat_desc in sample_categories:
        existing_cat = db.query(FeeCategory).filter(FeeCategory.school_id == school.id, FeeCategory.code == cat_code).first()
        if not existing_cat:
            db.add(FeeCategory(
                school_id=school.id,
                name=cat_name,
                code=cat_code,
                description=cat_desc,
                status="Active"
            ))
    db.flush()

    # 14. Phase 5: Seed Fee Structures, Student Invoices, Payments, and Expenses
    fs = db.query(FeeStructure).filter(FeeStructure.school_id == school.id, FeeStructure.name == "Senior Secondary Composite Fee 2026-27").first()
    if not fs:
        fs = FeeStructure(
            school_id=school.id,
            academic_year_id=acad_year.id,
            name="Senior Secondary Composite Fee 2026-27",
            class_id=class10.id if class10 else None,
            frequency="Quarterly",
            total_amount=45000.0,
            is_active=True
        )
        db.add(fs)
        db.flush()

        fs_items = [
            ("Tuition", "Quarterly Tuition & Faculty Instruction", 30000.0),
            ("Laboratory", "Science & Computer Laboratory Consumables", 6000.0),
            ("Library", "Library Access & Digital Learning Resources", 3000.0),
            ("Examination", "Term Summative Evaluation & Examination Fee", 3000.0),
            ("Activities", "Sports Facilities & Co-Curricular Activities", 3000.0),
        ]
        for cat, it_name, it_amt in fs_items:
            db.add(FeeStructureItem(
                fee_structure_id=fs.id,
                fee_category=cat,
                name=it_name,
                amount=it_amt
            ))
        db.flush()

    # Seed Invoices and Payments for Class 10 Section A Students
    if sec_10a:
        students_10a = db.query(Student).filter(Student.section_id == sec_10a.id).all()
        due_dt = date.today() + timedelta(days=15)
        
        # Student 1: Aarav Gupta (Paid in Full via UPI)
        if len(students_10a) > 0:
            st1 = students_10a[0]
            inv1 = db.query(Invoice).filter(Invoice.invoice_number == "INV-2026-0001").first()
            if not inv1:
                inv1 = Invoice(
                    school_id=school.id,
                    academic_year_id=acad_year.id,
                    invoice_number="INV-2026-0001",
                    student_id=st1.id,
                    class_id=st1.class_id,
                    section_id=st1.section_id,
                    title="Q1 Academic Tuition & Composite Resources Fee",
                    subtotal_amount=45000.0,
                    discount_amount=0.0,
                    late_fee_amount=0.0,
                    total_amount=45000.0,
                    paid_amount=45000.0,
                    due_amount=0.0,
                    due_date=due_dt,
                    status="Paid",
                    notes="Paid on time via UPI portal."
                )
                db.add(inv1)
                db.flush()

                for cat, it_name, it_amt in [
                    ("Tuition", "Tuition Fee Q1", 30000.0),
                    ("Laboratory", "Science & Computer Lab Fee", 6000.0),
                    ("Library", "Library & Learning Resources", 3000.0),
                    ("Examination", "Examination & Term Assessment", 3000.0),
                    ("Activities", "Co-Curricular & Sports", 3000.0),
                ]:
                    db.add(InvoiceItem(invoice_id=inv1.id, fee_category=cat, description=it_name, amount=it_amt))

                # Payment 1
                db.add(Payment(
                    school_id=school.id,
                    invoice_id=inv1.id,
                    student_id=st1.id,
                    receipt_number="REC-2026-0001",
                    amount=45000.0,
                    payment_method="UPI",
                    payment_date=date.today(),
                    transaction_reference="UPI/402918849201/DPIS",
                    collected_by_id=super_admin.id,
                    status="Success",
                    notes="Instant UPI settlement confirmed"
                ))

        # Student 2: Diya Sharma (Partially Paid: ₹20,000 paid, ₹25,000 due)
        if len(students_10a) > 1:
            st2 = students_10a[1]
            inv2 = db.query(Invoice).filter(Invoice.invoice_number == "INV-2026-0002").first()
            if not inv2:
                inv2 = Invoice(
                    school_id=school.id,
                    academic_year_id=acad_year.id,
                    invoice_number="INV-2026-0002",
                    student_id=st2.id,
                    class_id=st2.class_id,
                    section_id=st2.section_id,
                    title="Q1 Academic Tuition & Composite Resources Fee",
                    subtotal_amount=45000.0,
                    discount_amount=0.0,
                    late_fee_amount=0.0,
                    total_amount=45000.0,
                    paid_amount=20000.0,
                    due_amount=25000.0,
                    due_date=due_dt,
                    status="Partially Paid",
                    notes="First installment recorded via Net Banking."
                )
                db.add(inv2)
                db.flush()

                for cat, it_name, it_amt in [
                    ("Tuition", "Tuition Fee Q1", 30000.0),
                    ("Laboratory", "Science & Computer Lab Fee", 6000.0),
                    ("Library", "Library & Learning Resources", 3000.0),
                    ("Examination", "Examination & Term Assessment", 3000.0),
                    ("Activities", "Co-Curricular & Sports", 3000.0),
                ]:
                    db.add(InvoiceItem(invoice_id=inv2.id, fee_category=cat, description=it_name, amount=it_amt))

                # Payment 2
                db.add(Payment(
                    school_id=school.id,
                    invoice_id=inv2.id,
                    student_id=st2.id,
                    receipt_number="REC-2026-0002",
                    amount=20000.0,
                    payment_method="Net Banking",
                    payment_date=date.today(),
                    transaction_reference="HDFC-NB-88912401",
                    collected_by_id=super_admin.id,
                    status="Success",
                    notes="Installment 1 of 2 recorded"
                ))

    # Seed Operational School Expenses
    expenses_data = [
        ("EXP-2026-0001", "Lab Supplies", "Chemistry & Physics Laboratory Consumables", 35000.0, "Bank Transfer", "Sigma Chemicals Ltd"),
        ("EXP-2026-0002", "Campus Maintenance", "Campus Solar & Electrical Grid Annual Maintenance", 48000.0, "Cheque", "Tata Power Solar Systems"),
        ("EXP-2026-0003", "Library & Books", "CBSE Curriculum Reference Textbooks & Periodicals", 22500.0, "Bank Transfer", "Oxford University Press"),
        ("EXP-2026-0004", "Utilities", "High-Speed Campus Dedicated Fiber Internet Lease", 18000.0, "UPI", "Airtel Enterprise Telecom"),
    ]

    for v_num, cat, title, amt, method, vendor in expenses_data:
        existing_exp = db.query(Expense).filter(Expense.voucher_number == v_num).first()
        if not existing_exp:
            db.add(Expense(
                school_id=school.id,
                academic_year_id=acad_year.id,
                voucher_number=v_num,
                category=cat,
                title=title,
                amount=amt,
                payment_method=method,
                expense_date=date.today() - timedelta(days=5),
                vendor_name=vendor,
                recorded_by_id=super_admin.id,
                notes="Verified and approved by School Accounts Department"
            ))

    # Seed Phase 6: Communication, Circulars, Homework & Portals
    # -------------------------------------------------------------------------
    # 1. Circulars & Announcements
    announcements_data = [
        ("Annual Sports Day & Inter-School Athletic Meet 2026-27", 
         "The 24th Annual Sports Day will be held on 15th November 2026 at the Main Athletics Ground. Track and field trials begin next Monday. Students interested in 100m, 400m relay, long jump, and shot put must register with the Sports Department.",
         "Sports", "Important", "All", None),
        ("Mid-Term Examination Guidelines & Question Paper Pattern",
         "The CBSE Class 10 Mid-Term Examinations will adhere strictly to competency-based assessment guidelines. Practical and internal assessments will carry 20 marks. All students are advised to review the blueprint shared by subject teachers.",
         "Academic", "Urgent", "Students", class10.id if class10 else None),
        ("CBSE Regional Science & Robotics Olympiad Nominations",
         "Nominations are invited for the Regional STEM & Robotics Olympiad 2026. Top two projects from Senior Secondary will receive institutional sponsorship for prototyping materials.",
         "Event", "Normal", "All", None),
        ("Winter Vacation Schedule & Online Learning Modules",
         "School will observe Winter Vacation from 28th December 2026 to 10th January 2027. Holiday homework and interactive revision modules are now uploaded to the Student Portal.",
         "Holiday", "Normal", "All", None),
    ]

    for a_title, a_content, a_cat, a_pri, a_aud, a_cls in announcements_data:
        existing_ann = db.query(Announcement).filter(Announcement.title == a_title).first()
        if not existing_ann:
            db.add(Announcement(
                school_id=school.id,
                title=a_title,
                content=a_content,
                category=a_cat,
                priority=a_pri,
                target_audience=a_aud,
                target_class_id=a_cls,
                author_id=super_admin.id,
                published_date=date.today() - timedelta(days=2),
                is_published=True,
            ))

    # 2. Homework Assignments for Class 10 Section A
    if class10 and sec_10a and subject_objs:
        math_sub = db.query(Subject).filter(Subject.code == "SUB-MATH-10").first() or subject_objs[0]
        sci_sub = db.query(Subject).filter(Subject.code == "SUB-PHY-10").first() or subject_objs[1]
        eng_sub = db.query(Subject).filter(Subject.code == "SUB-ENG-10").first() or subject_objs[4]

        teacher_math = db.query(Teacher).filter(Teacher.employee_id == "EMP2026-0001").first()

        homeworks_data = [
            (math_sub.id, "Quadratic Equations Problem Set 4.2", 
             "Complete exercises 4.2 and 4.3 from NCERT textbook. Formulate standard quadratic equations for the word problems and solve using quadratic formula method.", 
             date.today() + timedelta(days=2), 20),
            (sci_sub.id, "Ray Optics & Spherical Mirrors Diagram Work", 
             "Draw neat ray diagrams for convex and concave mirrors with object placed at Infinity, Centre of Curvature, and Focus. Calculate focal lengths using mirror formula.", 
             date.today() + timedelta(days=4), 25),
            (eng_sub.id, "Analytical Paragraph on Environmental Conservation", 
             "Write an analytical paragraph of 150-200 words based on the statistical chart regarding solar energy adoption in urban Indian schools.", 
             date.today() + timedelta(days=3), 15),
        ]

        for sub_id, h_title, h_desc, h_due, h_marks in homeworks_data:
            existing_hw = db.query(Homework).filter(Homework.title == h_title).first()
            if not existing_hw:
                db.add(Homework(
                    school_id=school.id,
                    academic_year_id=acad_year.id,
                    class_id=class10.id,
                    section_id=sec_10a.id,
                    subject_id=sub_id,
                    teacher_id=teacher_math.id if teacher_math else None,
                    title=h_title,
                    description=h_desc,
                    assigned_date=date.today() - timedelta(days=1),
                    due_date=h_due,
                    max_marks=h_marks,
                ))

    # 3. System Notifications
    sample_notifs = [
        ("Fee Invoice Due Reminder", "Term 1 School Fee invoice INV-2026-0002 has a pending balance of ₹25,000. Due date: 24th November.", "Fee Reminder", "/fees"),
        ("Official Date Sheet Published", "CBSE Mid-Term Examination 2026-27 schedule and room allocation has been released.", "Exam Published", "/examinations"),
        ("Quarterly Attendance Alert", "Aarav Gupta has maintained 96.5% overall attendance this quarter. Keep up the regularity!", "Attendance Alert", "/attendance"),
    ]

    for n_title, n_msg, n_type, n_link in sample_notifs:
        existing_n = db.query(Notification).filter(Notification.title == n_title, Notification.user_id == super_admin.id).first()
        if not existing_n:
            db.add(Notification(
                school_id=school.id,
                user_id=super_admin.id,
                title=n_title,
                message=n_msg,
                type=n_type,
                channel="In-App",
                link_url=n_link,
                is_read=False,
                delivery_status="Delivered",
            ))

    # 4. Phase 6: Student & Parent Demo Users, Multi-Child Links, Role Notifications & Messages
    # -------------------------------------------------------------------------
    # Seed Parent User
    parent_user = db.query(User).filter(User.username == "parent").first()
    if not parent_user:
        parent_user = User(
            school_id=school.id,
            email="parent@school.edu.in",
            username="parent",
            first_name="Rajesh",
            last_name="Gupta",
            phone="+91 9876500111",
            hashed_password=get_password_hash("parent123"),
            is_staff=False,
            is_active=True
        )
        db.add(parent_user)
        db.flush()
        db.add(UserRole(user_id=parent_user.id, role_id=role_map["parent"].id))

    # Link Parent User to Guardian Rajesh Gupta
    rajesh_guardian = db.query(Guardian).filter(Guardian.first_name == "Rajesh", Guardian.last_name == "Gupta").first()
    if rajesh_guardian:
        rajesh_guardian.user_id = parent_user.id
        db.flush()

        # Link Rajesh Gupta to Aarav Gupta (Student 1) and Diya Sharma (Student 2) for Multi-Child testing
        aarav_student = db.query(Student).filter(Student.first_name == "Aarav", Student.last_name == "Gupta").first()
        diya_student = db.query(Student).filter(Student.first_name == "Diya", Student.last_name == "Sharma").first()

        if aarav_student:
            link1 = db.query(StudentGuardian).filter(
                StudentGuardian.student_id == aarav_student.id,
                StudentGuardian.guardian_id == rajesh_guardian.id
            ).first()
            if not link1:
                db.add(StudentGuardian(student_id=aarav_student.id, guardian_id=rajesh_guardian.id, is_primary=True, relationship_name="Father"))

        if diya_student:
            link2 = db.query(StudentGuardian).filter(
                StudentGuardian.student_id == diya_student.id,
                StudentGuardian.guardian_id == rajesh_guardian.id
            ).first()
            if not link2:
                db.add(StudentGuardian(student_id=diya_student.id, guardian_id=rajesh_guardian.id, is_primary=False, relationship_name="Legal Guardian"))

    # Seed Student User
    student_user = db.query(User).filter(User.username == "student").first()
    if not student_user:
        student_user = User(
            school_id=school.id,
            email="student@school.edu.in",
            username="student",
            first_name="Aarav",
            last_name="Gupta",
            phone="+91 9876500111",
            hashed_password=get_password_hash("student123"),
            is_staff=False,
            is_active=True
        )
        db.add(student_user)
        db.flush()
        db.add(UserRole(user_id=student_user.id, role_id=role_map["student"].id))

    # Link Student User to Student Aarav Gupta
    aarav_stu = db.query(Student).filter(Student.first_name == "Aarav", Student.last_name == "Gupta").first()
    if aarav_stu:
        aarav_stu.user_id = student_user.id
        db.flush()

    # Seed Teacher User reference (Anita Singh)
    teacher_user = db.query(User).filter(User.email == "teacher@school.edu.in").first()

    # Seed Role-specific notifications
    if student_user:
        s_notifs = [
            ("CBSE Term Results Available", "Your Mid-Term Examination 2026-27 results and digital report card are now published.", "Result Published", "/portal"),
            ("New Mathematics Homework", "Quadratic Equations Problem Set 4.2 has been assigned. Due in 2 days.", "Homework", "/portal"),
            ("Library Return Reminder", "NCERT Exemplar Class 10 is due for return by Friday to the central library.", "Library", "/portal"),
        ]
        for t, m, n_t, lk in s_notifs:
            if not db.query(Notification).filter(Notification.title == t, Notification.user_id == student_user.id).first():
                db.add(Notification(school_id=school.id, user_id=student_user.id, title=t, message=m, type=n_t, channel="In-App", link_url=lk, is_read=False, delivery_status="Delivered"))

    if parent_user:
        p_notifs = [
            ("Aarav Attendance Commendation", "Aarav has attained 96.5% attendance for the current term.", "Attendance Alert", "/parent"),
            ("Diya Fee Due Reminder", "Tuition invoice INV-2026-0002 has an outstanding due of ₹25,000.", "Fee Due", "/parent"),
            ("Parent-Teacher Conference Scheduled", "Annual Term 1 PTM will take place on Saturday, 10:00 AM to 1:00 PM.", "Event", "/parent"),
        ]
        for t, m, n_t, lk in p_notifs:
            if not db.query(Notification).filter(Notification.title == t, Notification.user_id == parent_user.id).first():
                db.add(Notification(school_id=school.id, user_id=parent_user.id, title=t, message=m, type=n_t, channel="In-App", link_url=lk, is_read=False, delivery_status="Delivered"))

    if teacher_user:
        t_notifs = [
            ("Pending Marks Submission", "Class 10 A Mathematics Mid-Term examination marks entry deadline is approaching.", "Marks Submission", "/teacher"),
            ("Daily Attendance Pending", "Class 10 Section A attendance for today has not been finalized.", "Attendance Task", "/teacher"),
            ("Timetable Update", "Period 3 on Wednesday has been relocated to Physics Lab 2.", "Timetable Change", "/teacher"),
        ]
        for t, m, n_t, lk in t_notifs:
            if not db.query(Notification).filter(Notification.title == t, Notification.user_id == teacher_user.id).first():
                db.add(Notification(school_id=school.id, user_id=teacher_user.id, title=t, message=m, type=n_t, channel="In-App", link_url=lk, is_read=False, delivery_status="Delivered"))

    # Seed School Messages (Teacher <-> Parent communication)
    if teacher_user and parent_user and aarav_stu:
        msg1 = db.query(SchoolMessage).filter(SchoolMessage.subject == "Aarav's Mathematics Progress & Olympiad Mentorship").first()
        if not msg1:
            msg1 = SchoolMessage(
                school_id=school.id,
                sender_id=teacher_user.id,
                recipient_id=parent_user.id,
                student_id=aarav_stu.id,
                subject="Aarav's Mathematics Progress & Olympiad Mentorship",
                content="Dear Mr. Gupta,\n\nAarav has shown exceptional mathematical aptitude in quadratic equations and algebra this term. We would like to nominate him for the CBSE Regional Mathematics Olympiad.\n\nPlease confirm if you would like him to participate in the special after-school coaching sessions starting this Thursday.\n\nWarm regards,\nAnita Singh\nPGT Mathematics",
                category="Academic Inquiry",
                is_read=True,
                read_at=datetime.utcnow() - timedelta(days=1),
                created_at=datetime.utcnow() - timedelta(days=2),
            )
            db.add(msg1)
            db.flush()

            msg2 = SchoolMessage(
                school_id=school.id,
                sender_id=parent_user.id,
                recipient_id=teacher_user.id,
                student_id=aarav_stu.id,
                subject="Re: Aarav's Mathematics Progress & Olympiad Mentorship",
                content="Dear Mrs. Singh,\n\nThank you so much for the encouraging feedback and nomination. We are delighted to support Aarav's participation in the Olympiad coaching.\n\nCould you please let us know if any specific reference textbooks or problem sets are recommended for home study?\n\nSincerely,\nRajesh Gupta",
                category="Academic Inquiry",
                parent_message_id=msg1.id,
                is_read=False,
                created_at=datetime.utcnow() - timedelta(hours=14),
            )
            db.add(msg2)

    # Seed Phase 8 Data: Transport, Library, Hostel, Inventory
    seed_phase8_data(db, school, aarav_stu)

    db.commit()
    print("Database initialization, Phase 5 finance, Phase 6 portals, and Phase 8 modules complete!")


def seed_phase8_data(db: Session, school: School, aarav_stu: Optional[Student]):
    """Seed comprehensive sample records for Transport, Library, Hostel, and Inventory."""
    from datetime import time

    # 1. Transport Seeding
    driver = db.query(Driver).filter(Driver.school_id == school.id, Driver.license_number == "DL-0420110023456").first()
    if not driver:
        driver = Driver(
            school_id=school.id,
            name="Ramesh Kumar",
            phone="+91 98765 43210",
            license_number="DL-0420110023456",
            license_expiry_date=date(2028, 5, 20),
            emergency_contact="+91 98765 00000",
            address="Sector 12, Dwarka, New Delhi",
            status="Active"
        )
        db.add(driver)
        db.flush()

    attendant = db.query(Attendant).filter(Attendant.school_id == school.id, Attendant.phone == "+91 98765 43211").first()
    if not attendant:
        attendant = Attendant(
            school_id=school.id,
            name="Sunita Devi",
            phone="+91 98765 43211",
            address="Sector 8, Dwarka, New Delhi",
            status="Active"
        )
        db.add(attendant)
        db.flush()

    vehicle = db.query(Vehicle).filter(Vehicle.school_id == school.id, Vehicle.registration_number == "DL-01-AB-1234").first()
    if not vehicle:
        vehicle = Vehicle(
            school_id=school.id,
            registration_number="DL-01-AB-1234",
            vehicle_type="Bus",
            make_model="Tata Starbus 40-Seater",
            seating_capacity=40,
            insurance_expiry_date=date(2027, 8, 15),
            fitness_expiry_date=date(2027, 4, 10),
            pollution_expiry_date=date(2026, 12, 30),
            permit_expiry_date=date(2028, 3, 31),
            driver_id=driver.id,
            attendant_id=attendant.id,
            status="Active"
        )
        db.add(vehicle)
        db.flush()

    route = db.query(TransportRoute).filter(TransportRoute.school_id == school.id, TransportRoute.route_code == "R-01").first()
    if not route:
        route = TransportRoute(
            school_id=school.id,
            route_name="Route 1 - Dwarka Express",
            route_code="R-01",
            vehicle_id=vehicle.id,
            driver_id=driver.id,
            attendant_id=attendant.id,
            start_point="Sector 6 Central Market",
            destination="DPS Campus Sector 5",
            distance_km=14.5,
            status="Active"
        )
        db.add(route)
        db.flush()
        vehicle.route_id = route.id

        stops_data = [
            ("Sector 6 Central Market", 1, "07:15 AM", "02:55 PM", 1500.0),
            ("Sector 10 Metro Station", 2, "07:25 AM", "02:45 PM", 1800.0),
            ("Sector 14 Rose Garden", 3, "07:35 AM", "02:35 PM", 2000.0),
            ("DPS Campus Main Gate", 4, "07:55 AM", "02:15 PM", 2200.0),
        ]
        for s_name, s_order, p_time, d_time, fare in stops_data:
            stop = TransportStop(
                school_id=school.id,
                route_id=route.id,
                stop_name=s_name,
                stop_order=s_order,
                pickup_time=p_time,
                drop_time=d_time,
                fare=fare
            )
            db.add(stop)
        db.flush()

    # Transport allocation for Aarav Gupta
    if aarav_stu and route:
        first_stop = db.query(TransportStop).filter(TransportStop.route_id == route.id, TransportStop.stop_order == 1).first()
        alloc = db.query(StudentTransportAllocation).filter(
            StudentTransportAllocation.student_id == aarav_stu.id,
            StudentTransportAllocation.school_id == school.id
        ).first()
        if not alloc:
            alloc = StudentTransportAllocation(
                school_id=school.id,
                student_id=aarav_stu.id,
                route_id=route.id,
                pickup_stop_id=first_stop.id if first_stop else None,
                drop_stop_id=first_stop.id if first_stop else None,
                fee_amount=1800.0,
                status="Active"
            )
            db.add(alloc)

    # 2. Library Seeding
    setting = db.query(LibrarySetting).filter(LibrarySetting.school_id == school.id).first()
    if not setting:
        setting = LibrarySetting(
            school_id=school.id,
            max_books_student=3,
            max_books_staff=5,
            issue_duration_days_student=14,
            issue_duration_days_staff=30,
            fine_per_day=5.0,
            allow_renewal=True,
            max_renewals=2
        )
        db.add(setting)
        db.flush()

    books_data = [
        ("NCERT Mathematics Class 10", "978-8174506344", "NCERT", "NCERT Publication", "Mathematics", 2023, "Shelf M-1", 5),
        ("Concepts of Physics (Part 1)", "978-8177091878", "H.C. Verma", "Bharati Bhawan", "Science", 2022, "Shelf P-2", 4),
        ("Wings of Fire: An Autobiography", "978-8173711466", "A.P.J. Abdul Kalam", "Universities Press", "Biography", 2020, "Shelf B-4", 3),
        ("CBSE Science Exemplar Class 10", "978-8174507891", "NCERT", "NCERT Publication", "Science", 2023, "Shelf S-3", 4),
    ]

    for title, isbn, author, pub, cat, yr, loc, copies_count in books_data:
        bk = db.query(Book).filter(Book.school_id == school.id, Book.isbn == isbn).first()
        if not bk:
            bk = Book(
                school_id=school.id,
                title=title,
                isbn=isbn,
                author=author,
                publisher=pub,
                category=cat,
                edition="Latest",
                publication_year=yr,
                shelf_location=loc,
                total_copies=copies_count,
                available_copies=copies_count,
                status="Active"
            )
            db.add(bk)
            db.flush()

            for c_idx in range(1, copies_count + 1):
                cat_code = cat[:3].upper()
                copy = BookCopy(
                    school_id=school.id,
                    book_id=bk.id,
                    accession_number=f"ACC-{cat_code}-{bk.id:03d}-{c_idx:02d}",
                    copy_number=c_idx,
                    barcode=f"978{bk.id:04d}{c_idx:04d}",
                    condition="Good",
                    status="Available"
                )
                db.add(copy)
            db.flush()

    # Issue one book to Aarav
    if aarav_stu:
        hcv_book = db.query(Book).filter(Book.school_id == school.id, Book.title.like("%Physics%")).first()
        if hcv_book:
            existing_iss = db.query(BookIssue).filter(
                BookIssue.student_id == aarav_stu.id,
                BookIssue.book_id == hcv_book.id,
                BookIssue.status == "Issued"
            ).first()
            if not existing_iss:
                copy = db.query(BookCopy).filter(
                    BookCopy.book_id == hcv_book.id,
                    BookCopy.status == "Available"
                ).first()
                if copy:
                    copy.status = "Issued"
                    hcv_book.available_copies = max(0, hcv_book.available_copies - 1)
                    iss = BookIssue(
                        school_id=school.id,
                        book_id=hcv_book.id,
                        copy_id=copy.id,
                        student_id=aarav_stu.id,
                        issue_date=date.today() - timedelta(days=5),
                        due_date=date.today() + timedelta(days=9),
                        status="Issued"
                    )
                    db.add(iss)

    # 3. Hostel Seeding
    hostel = db.query(Hostel).filter(Hostel.school_id == school.id, Hostel.name == "Tagore Boys Hostel").first()
    if not hostel:
        hostel = Hostel(
            school_id=school.id,
            name="Tagore Boys Hostel",
            type="Boys",
            building_name="Block B Resident Hall",
            address="North Campus, DPS Institutional Area",
            warden_name="Col. Rajesh Bakshi",
            warden_phone="+91 98101 23456",
            total_rooms=2,
            status="Active"
        )
        db.add(hostel)
        db.flush()

        for r_num in ["101", "102"]:
            room = HostelRoom(
                school_id=school.id,
                hostel_id=hostel.id,
                room_number=r_num,
                floor=1,
                room_type="Double",
                capacity=2,
                available_beds=2,
                facilities="Air Conditioned, Study Desks, Attached Washroom, High Speed Wi-Fi",
                rent_per_term=35000.0,
                status="Available"
            )
            db.add(room)
            db.flush()

            for b_idx in ["A", "B"]:
                bed = HostelBed(
                    school_id=school.id,
                    room_id=room.id,
                    bed_number=f"{r_num}-{b_idx}",
                    is_occupied=False,
                    status="Available"
                )
                db.add(bed)
        db.flush()

    # 4. Inventory Seeding
    supplier = db.query(Supplier).filter(Supplier.school_id == school.id, Supplier.code == "SUP-APX-01").first()
    if not supplier:
        supplier = Supplier(
            school_id=school.id,
            name="Apex Educational Supplies Pvt Ltd",
            code="SUP-APX-01",
            contact_person="Vikram Malhotra",
            phone="+91 11 2345 6789",
            email="orders@apexsupplies.co.in",
            address="Plot 44, Okhla Industrial Area Phase III, New Delhi",
            tax_id="07AAACA1234A1Z5",
            payment_terms="Net 30",
            status="Active"
        )
        db.add(supplier)
        db.flush()

    inv_items = [
        ("Graph Notebooks 100pg", "STAT-NB-001", "Stationery", "A4 Grid Paper Graph Notebooks for Mathematics", "pcs", 150, 20, 45.0, "Stationery Store Shelf 2"),
        ("Classroom Whiteboard Markers (Box of 10)", "STAT-MK-002", "Stationery", "Non-toxic dry erase markers assortment", "boxes", 35, 10, 250.0, "Main Admin Store Room 102"),
        ("Physics Vernier Calipers", "LAB-PHY-001", "Lab Equipment", "Stainless steel dual-scale precision calipers", "units", 25, 5, 650.0, "Physics Lab Cabinet 4"),
        ("Ergonomic Student Desk & Chair Set", "FURN-DSK-001", "Furniture", "Dual student wooden table with steel frame", "sets", 40, 5, 2400.0, "Campus Furniture Depot"),
    ]

    for iname, icode, icat, idesc, iunit, istock, iminstock, iprice, iloc in inv_items:
        it = db.query(InventoryItem).filter(InventoryItem.school_id == school.id, InventoryItem.code == icode).first()
        if not it:
            it = InventoryItem(
                school_id=school.id,
                name=iname,
                code=icode,
                category=icat,
                description=idesc,
                unit=iunit,
                current_stock=istock,
                minimum_stock=iminstock,
                purchase_price=iprice,
                storage_location=iloc,
                status="Active"
            )
            db.add(it)
            db.flush()

            mv = InventoryStockMovement(
                school_id=school.id,
                item_id=it.id,
                transaction_type="Receipt",
                quantity=istock,
                previous_stock=0,
                new_stock=istock,
                date=date.today(),
                reference_number="INIT-STOCK",
                remarks="Initial inventory opening stock"
            )
            db.add(mv)
            db.flush()

    # Phase 9: Scheduled Reports & Sample Report Audit Logs
    sched_reports = [
        ("Weekly Executive Management Summary", "executive", "Weekly", "PDF", "principal"),
        ("Monthly Fee Collection & Defaulter Audit", "finance", "Monthly", "XLSX", "accountant"),
        ("Class Attendance & Absenteeism Monitor", "attendance", "Daily", "CSV", "teacher"),
        ("Term Academic Performance & Grade Distribution", "academics", "Monthly", "PDF", "school_admin"),
        ("Transport Fleet & Bus Route Occupancy", "transport", "Weekly", "XLSX", "transport_manager"),
    ]
    for s_title, s_type, s_freq, s_fmt, s_role in sched_reports:
        sr = db.query(ScheduledReport).filter(ScheduledReport.school_id == school.id, ScheduledReport.title == s_title).first()
        if not sr:
            sr = ScheduledReport(
                school_id=school.id,
                title=s_title,
                report_type=s_type,
                frequency=s_freq,
                export_format=s_fmt,
                recipient_role=s_role,
                recipient_emails=f"{s_role}@mmschool.edu",
                is_active=True,
                created_by_id=admin_user.id if 'admin_user' in locals() else None
            )
            db.add(sr)
            db.flush()

    if db.query(ReportLog).filter(ReportLog.school_id == school.id).count() == 0:
        db.add(ReportLog(
            school_id=school.id,
            report_type="students",
            title="Enrolled Students Comprehensive Register",
            export_format="XLSX",
            parameters="status=Active",
            record_count=120,
            file_name="students_register_sample.xlsx",
            generated_by_id=admin_user.id if 'admin_user' in locals() else None,
            generated_by_name="System Administrator",
            execution_time_ms=145
        ))
        db.add(ReportLog(
            school_id=school.id,
            report_type="finance",
            title="Fee Collection & Payments Audit Register",
            export_format="PDF",
            parameters="academic_year=2026-2027",
            record_count=85,
            file_name="fee_collection_audit_sample.pdf",
            generated_by_id=admin_user.id if 'admin_user' in locals() else None,
            generated_by_name="System Administrator",
            execution_time_ms=210
        ))
        db.flush()

    db.commit()



if __name__ == "__main__":
    db = SessionLocal()
    try:
        init_db(db)
    finally:
        db.close()

