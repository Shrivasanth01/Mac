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

export type WorkspaceId = 'admin' | 'principal' | 'educator' | 'student' | 'guardian' | 'finance';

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

  principal: {
    id: 'principal',
    name: 'Principal Workspace',
    roleDescription: 'Academic Leadership, Pedagogical Oversight & Institutional Reporting',
    defaultRoute: '/principal',
    navLinks: [
      { title: 'Principal Desk', href: '/principal', icon: 'Compass', category: 'Executive' },
      { title: 'Academic Performance', href: '/principal/academics', icon: 'Award', category: 'Academics' },
      { title: 'Attendance Oversight', href: '/principal/attendance', icon: 'ClipboardCheck', category: 'Academics' },
      { title: 'Faculty & Allocations', href: '/principal/staff', icon: 'Users', category: 'Pedagogy' },
      { title: 'Admissions Oversight', href: '/principal/admissions', icon: 'UserPlus', category: 'Enrollment' },
      { title: 'Institutional Reports', href: '/principal/reports', icon: 'FileSpreadsheet', category: 'Intelligence' },
      { title: 'Circulars & Notices', href: '/principal/announcements', icon: 'Megaphone', category: 'Communication' },
    ],
  },

  educator: {
    id: 'educator',
    name: 'Teaching Workspace',
    roleDescription: 'Teaching Faculty, Daily Attendance, Grading & Classroom',
    defaultRoute: '/educator',
    navLinks: [
      { title: 'Teacher Desk', href: '/educator', icon: 'Compass', category: 'Daily Teaching' },
      { title: 'My Classes & Sections', href: '/educator/classes', icon: 'BookOpen', category: 'Classroom' },
      { title: 'My Teaching Schedule', href: '/educator/schedule', icon: 'Clock', category: 'Classroom' },
      { title: 'Mark Daily Attendance', href: '/educator/attendance', icon: 'ClipboardCheck', category: 'Classroom' },
      { title: 'Homework & Tasks', href: '/educator/homework', icon: 'FileText', category: 'Academic' },
      { title: 'Examinations & Marks', href: '/educator/marks', icon: 'Award', category: 'Academic' },
      { title: 'Student Roster', href: '/educator/students', icon: 'GraduationCap', category: 'Academic' },
      { title: 'Announcements', href: '/educator/communication', icon: 'Megaphone', category: 'Communication' },
    ],
  },

  student: {
    id: 'student',
    name: 'Student Portal',
    roleDescription: 'My Learning, Daily Timetable, Homework & Results',
    defaultRoute: '/student',
    navLinks: [
      { title: 'My Overview', href: '/student', icon: 'Sparkles', category: 'Academics' },
      { title: 'My Timetable', href: '/student/timetable', icon: 'Clock', category: 'Academics' },
      { title: 'Homework & Tasks', href: '/student/homework', icon: 'FileText', category: 'Academics' },
      { title: 'Attendance Log', href: '/student/attendance', icon: 'CalendarCheck', category: 'Academics' },
      { title: 'My Results & Exams', href: '/student/results', icon: 'Award', category: 'Academics' },
      { title: 'Fee Invoices & Ledger', href: '/student/fees', icon: 'Receipt', category: 'Finance' },
      { title: 'Announcements', href: '/student/announcements', icon: 'Megaphone', category: 'Campus' },
      { title: 'My Profile', href: '/student/profile', icon: 'User', category: 'Campus' },
    ],
  },

  guardian: {
    id: 'guardian',
    name: 'Family Connect',
    roleDescription: 'Ward Performance, Attendance, Homework & Fee Statements',
    defaultRoute: '/guardian',
    navLinks: [
      { title: 'Family Overview', href: '/guardian', icon: 'Home', category: 'Family' },
      { title: 'My Children', href: '/guardian/children', icon: 'Users', category: 'Family' },
      { title: 'Ward Attendance', href: '/guardian/attendance', icon: 'UserCheck', category: 'Academics' },
      { title: 'Academic Progress', href: '/guardian/academics', icon: 'TrendingUp', category: 'Academics' },
      { title: 'Homework & Tasks', href: '/guardian/homework', icon: 'FileText', category: 'Academics' },
      { title: 'Fees & Receipts', href: '/guardian/fees', icon: 'CreditCard', category: 'Finance' },
      { title: 'Report Cards', href: '/guardian/results', icon: 'Award', category: 'Academics' },
      { title: 'Communication', href: '/guardian/communication', icon: 'Megaphone', category: 'Campus' },
      { title: 'Parent Profile', href: '/guardian/profile', icon: 'User', category: 'Family' },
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
  if (roles.includes('principal') || roles.includes('vice_principal')) return 'principal';
  if (roles.includes('student')) return 'student';
  if (roles.includes('parent')) return 'guardian';
  if (roles.includes('teacher') || roles.includes('class_teacher')) return 'educator';
  if (roles.includes('accountant')) return 'finance';
  return 'admin';
}

export function getAllowedWorkspaces(roles: string[] = []): WorkspaceId[] {
  const allowed = new Set<WorkspaceId>();

  // Super admin and school admin have oversight access across all workspaces
  if (roles.includes('super_admin') || roles.includes('school_admin')) {
    return ['admin', 'principal', 'educator', 'finance', 'student', 'guardian'];
  }

  if (roles.includes('principal') || roles.includes('vice_principal')) {
    allowed.add('principal');
    allowed.add('educator');
  }

  if (roles.includes('teacher') || roles.includes('class_teacher')) {
    allowed.add('educator');
  }

  if (roles.includes('accountant')) {
    allowed.add('finance');
  }

  if (roles.includes('student')) {
    allowed.add('student');
  }

  if (roles.includes('parent')) {
    allowed.add('guardian');
  }

  if (allowed.size === 0) {
    allowed.add('admin');
  }

  return Array.from(allowed);
}

export function isRouteAllowedForRoles(pathname: string, roles: string[] = []): boolean {
  if (roles.includes('super_admin') || roles.includes('school_admin')) {
    return true; // Admins have full access
  }

  const allowedWorkspaces = getAllowedWorkspaces(roles);

  if (pathname.startsWith('/admin')) {
    return allowedWorkspaces.includes('admin');
  }
  if (pathname.startsWith('/principal')) {
    return allowedWorkspaces.includes('principal');
  }
  if (pathname.startsWith('/educator')) {
    return allowedWorkspaces.includes('educator');
  }
  if (pathname.startsWith('/student')) {
    return allowedWorkspaces.includes('student');
  }
  if (pathname.startsWith('/guardian')) {
    return allowedWorkspaces.includes('guardian');
  }
  if (pathname.startsWith('/finance')) {
    return allowedWorkspaces.includes('finance');
  }

  return true;
}

