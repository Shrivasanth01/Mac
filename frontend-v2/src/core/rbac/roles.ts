export type RoleSlug =
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'vice_principal'
  | 'academic_coordinator'
  | 'teacher'
  | 'class_teacher'
  | 'accountant'
  | 'hr_manager'
  | 'receptionist'
  | 'librarian'
  | 'transport_manager'
  | 'hostel_warden'
  | 'medical_staff'
  | 'student'
  | 'parent'
  | 'support_staff';

export type WorkspaceId = 'admin' | 'educator' | 'student' | 'guardian' | 'finance';

export interface NavLink {
  title: string;
  href: string;
  icon: string;
  category: string;
  badge?: string;
  description?: string;
  requiredRoles?: RoleSlug[];
}

export interface WorkspaceConfig {
  id: WorkspaceId;
  name: string;
  roleDescription: string;
  defaultRoute: string;
  navLinks: NavLink[];
}

export const WORKSPACES: Record<WorkspaceId, WorkspaceConfig> = {
  admin: {
    id: 'admin',
    name: 'Executive & Administration',
    roleDescription: 'School Leadership, Academic Operations & Compliance',
    defaultRoute: '/admin',
    navLinks: [
      { title: 'Executive Overview', href: '/admin', icon: 'LayoutDashboard', category: 'Executive' },
      { title: 'Admissions Funnel', href: '/admin/admissions', icon: 'UserPlus', category: 'People & Admissions' },
      { title: 'Student Directory', href: '/admin/students', icon: 'GraduationCap', category: 'People & Admissions' },
      { title: 'Faculty & Staff', href: '/admin/teachers', icon: 'Users', category: 'People & Admissions' },
      { title: 'Guardians & Parents', href: '/admin/parents', icon: 'HeartHandshake', category: 'People & Admissions' },
      { title: 'Curriculum & Classes', href: '/admin/academics', icon: 'BookOpen', category: 'Academics' },
      { title: 'Timetable Matrix', href: '/admin/timetable', icon: 'CalendarDays', category: 'Academics' },
      { title: 'Examinations & Marks', href: '/admin/examinations', icon: 'Award', category: 'Academics' },
      { title: 'Daily Attendance', href: '/admin/attendance', icon: 'ClipboardCheck', category: 'Academics' },
      { title: 'Institutional Finance', href: '/finance', icon: 'CreditCard', category: 'Operations' },
      { title: 'Transit & Fleet', href: '/admin/transport', icon: 'Bus', category: 'Operations' },
      { title: 'Campus Hostels', href: '/admin/hostel', icon: 'Building2', category: 'Operations' },
      { title: 'Library Catalog', href: '/admin/library', icon: 'Library', category: 'Operations' },
      { title: 'Inventory & Supplies', href: '/admin/inventory', icon: 'Boxes', category: 'Operations' },
      { title: 'Announcements & News', href: '/admin/announcements', icon: 'Megaphone', category: 'Communication' },
      { title: 'Intelligence & Reports', href: '/admin/reports', icon: 'FileSpreadsheet', category: 'Intelligence' },
      { title: 'User Accounts', href: '/admin/users', icon: 'UserCog', category: 'Governance' },
      { title: 'Roles & RBAC', href: '/admin/roles', icon: 'KeyRound', category: 'Governance' },
      { title: 'System Observability', href: '/admin/monitoring', icon: 'Activity', category: 'Governance' },
      { title: 'Security & Audit', href: '/admin/audit', icon: 'ShieldCheck', category: 'Governance' },
    ],
  },

  educator: {
    id: 'educator',
    name: 'Educator Workspace',
    roleDescription: 'Teaching Faculty, Daily Attendance & Grading',
    defaultRoute: '/educator',
    navLinks: [
      { title: 'Educator Desk', href: '/educator', icon: 'Compass', category: 'Classroom' },
      { title: 'Daily Attendance', href: '/educator/attendance', icon: 'ClipboardCheck', category: 'Classroom' },
      { title: 'Marks & CCE Grading', href: '/educator/marks', icon: 'CheckSquare', category: 'Academic' },
      { title: 'Timetable Schedule', href: '/educator/schedule', icon: 'Clock', category: 'Academic' },
      { title: 'Course Materials', href: '/educator/materials', icon: 'FolderGit2', category: 'Academic' },
      { title: 'Leave Requests', href: '/educator/leaves', icon: 'Calendar', category: 'Personal' },
    ],
  },

  student: {
    id: 'student',
    name: 'Student Portal',
    roleDescription: 'My Classes, Timetable, Exams & Ledger',
    defaultRoute: '/student',
    navLinks: [
      { title: 'My Dashboard', href: '/student', icon: 'Sparkles', category: 'Academics' },
      { title: 'Class Schedule', href: '/student/timetable', icon: 'Calendar', category: 'Academics' },
      { title: 'Attendance Log', href: '/student/attendance', icon: 'CalendarCheck', category: 'Academics' },
      { title: 'Report Cards', href: '/student/results', icon: 'Award', category: 'Academics' },
      { title: 'Fee Invoices & Receipts', href: '/student/fees', icon: 'Receipt', category: 'Finance' },
      { title: 'Library Loans', href: '/student/library', icon: 'BookOpen', category: 'Campus' },
    ],
  },

  guardian: {
    id: 'guardian',
    name: 'Guardian & Parent Portal',
    roleDescription: 'Child Performance, Ward Attendance & Fee Payments',
    defaultRoute: '/guardian',
    navLinks: [
      { title: 'Family Overview', href: '/guardian', icon: 'Home', category: 'Ward' },
      { title: 'Ward Attendance', href: '/guardian/attendance', icon: 'UserCheck', category: 'Ward' },
      { title: 'Academic Progress', href: '/guardian/performance', icon: 'TrendingUp', category: 'Ward' },
      { title: 'Fee Invoices & Pay', href: '/guardian/fees', icon: 'CreditCard', category: 'Finance' },
      { title: 'Transit Tracker', href: '/guardian/transport', icon: 'Navigation', category: 'Ward' },
      { title: 'Teacher Messages', href: '/guardian/messages', icon: 'Mail', category: 'Communication' },
    ],
  },

  finance: {
    id: 'finance',
    name: 'Finance & Bursar',
    roleDescription: 'Invoicing, Collections, Reconciliations & Procurement',
    defaultRoute: '/finance',
    navLinks: [
      { title: 'Treasury Dashboard', href: '/finance', icon: 'CircleDollarSign', category: 'Finance' },
      { title: 'Fee Collections & POS', href: '/finance/collections', icon: 'Banknote', category: 'Billing' },
      { title: 'Student Fee Invoices', href: '/finance/invoices', icon: 'FileSpreadsheet', category: 'Billing' },
      { title: 'Expense Vouchers', href: '/finance/expenses', icon: 'ArrowDownRight', category: 'Accounts' },
      { title: 'Purchase Orders & Stock', href: '/finance/procurement', icon: 'ShoppingBag', category: 'Accounts' },
      { title: 'Financial Audits', href: '/finance/reports', icon: 'FileText', category: 'Reporting' },
    ],
  },
};

export function getDefaultWorkspace(roles: string[] = []): WorkspaceId {
  if (roles.includes('student')) return 'student';
  if (roles.includes('parent')) return 'guardian';
  if (roles.includes('teacher') || roles.includes('class_teacher')) return 'educator';
  if (roles.includes('accountant')) return 'finance';
  return 'admin';
}

