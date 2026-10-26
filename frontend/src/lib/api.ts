export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

export interface UserSummary {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  phone?: string;
  avatar_url?: string;
  is_active: boolean;
  is_superuser: boolean;
  school_id?: number;
  roles: { id: number; name: string; slug: string }[];
  permissions: string[];
}

export interface SchoolData {
  id: number;
  code: string;
  name: string;
  motto?: string;
  logo_url?: string;
  email: string;
  phone: string;
  alternate_phone?: string;
  website?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  registration_number?: string;
  affiliation_number?: string;
  board?: string;
}

export interface SchoolSettingData {
  id: number;
  school_id: number;
  timezone: string;
  currency_code: string;
  currency_symbol: string;
  date_format: string;
  language: string;
  school_start_time: string;
  school_end_time: string;
  working_days: string[];
  grading_system: string;
  min_attendance_percentage: number;
  fee_grace_period_days: number;
  late_fee_per_day: number;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  extra_config?: Record<string, any>;
}

export interface AcademicYearData {
  id: number;
  school_id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  status?: string;
  description?: string;
}

export interface RoleData {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_system: boolean;
  school_id?: number;
  permissions: PermissionData[];
}

export interface PermissionData {
  id: number;
  name: string;
  slug: string;
  module: string;
  description?: string;
}

export interface AuditLogItem {
  id: number;
  school_id?: number;
  user_id?: number;
  user_name?: string;
  action: string;
  entity_type?: string;
  entity_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
  created_at: string;
}

export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_teachers: number;
  total_staff: number;
  student_attendance_today_pct: number;
  staff_attendance_today_pct: number;
  admission_enquiries: number;
  admission_applications: number;
  total_fee_collected: number;
  total_fee_outstanding: number;
  currency_symbol: string;
  active_academic_year?: string;
  recent_activities: AuditLogItem[];
  monthly_attendance_trend: { name: string; value: number; secondary_value?: number; label?: string }[];
  monthly_fee_collection: { name: string; value: number; secondary_value?: number; label?: string }[];
  enrollment_by_level: { name: string; value: number; label?: string }[];
}

// Phase 2 Types
export interface SectionItem {
  id: number;
  school_id?: number;
  class_id: number;
  name: string;
  room_number?: string;
  capacity: number;
  status?: string;
  class_teacher_id?: number;
  class_teacher_name?: string;
  student_count: number;
}

export interface ClassItem {
  id: number;
  school_id: number;
  name: string;
  code: string;
  stage: string;
  order_index: number;
  display_order?: number;
  status?: string;
  description?: string;
  sections: SectionItem[];
  total_students: number;
}

export interface TeacherItem {
  id: number;
  school_id: number;
  user_id?: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  designation: string;
  department: string;
  qualification?: string;
  experience_years: number;
  joining_date: string;
  employment_status: string;
  status?: string;
  date_of_birth?: string;
  gender?: string;
  avatar_url?: string;
  address?: string;
  specialization?: string;
  mentored_classes: string[];
}

export interface GuardianItem {
  id: number;
  school_id?: number;
  user_id?: number;
  first_name: string;
  last_name: string;
  full_name: string;
  relationship_type: string;
  phone: string;
  alternate_phone?: string;
  email?: string;
  occupation?: string;
  annual_income?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  status?: string;
  is_emergency_contact: boolean;
  is_authorized_pickup: boolean;
}

export interface StudentEnrollmentItem {
  id: number;
  student_id: number;
  academic_year_id: number;
  class_id: number;
  section_id?: number;
  roll_number?: number;
  enrollment_date: string;
  status: string;
  remarks?: string;
  academic_year_name?: string;
  class_name?: string;
  section_name?: string;
}

export interface StudentItem {
  id: number;
  school_id: number;
  student_id: string;
  admission_number: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  gender: string;
  blood_group?: string;
  religion?: string;
  mother_tongue?: string;
  nationality: string;
  category: string;
  primary_phone?: string;
  emergency_contact?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  avatar_url?: string;
  medical_notes?: string;
  academic_year_id: number;
  class_id: number;
  section_id?: number;
  roll_number?: number;
  admission_date: string;
  previous_school?: string;
  status: string;
  class_name?: string;
  section_name?: string;
  academic_year_name?: string;
  guardians: GuardianItem[];
  enrollments?: StudentEnrollmentItem[];
}

export interface AdmissionDocumentItem {
  id: number;
  application_id: number;
  document_type: string;
  file_name: string;
  file_url: string;
  is_verified: boolean;
  verified_at?: string;
  verified_by?: number;
  notes?: string;
  created_at: string;
}

export interface AdmissionItem {
  id: number;
  school_id: number;
  application_number: string;
  first_name: string;
  applicant_middle_name?: string;
  last_name: string;
  applicant_full_name: string;
  date_of_birth: string;
  gender: string;
  blood_group?: string;
  nationality: string;
  category: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  parent_name: string;
  parent_relationship: string;
  parent_phone: string;
  parent_email?: string;
  parent_occupation?: string;
  target_academic_year_id: number;
  target_academic_year_name?: string;
  target_class_id: number;
  target_class_name?: string;
  previous_school?: string;
  previous_class?: string;
  previous_marks_percentage?: number;
  stage: string;
  status?: string;
  remarks?: string;
  interview_date?: string;
  assessment_score?: number;
  reviewer_remarks?: string;
  student_id?: number;
  created_at: string;
  documents?: AdmissionDocumentItem[];
}

// Token helper
export const getStoredToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("school_erp_token");
};

export const setStoredToken = (token: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("school_erp_token", token);
  }
};

export const removeStoredToken = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("school_erp_token");
  }
};

async function fetchAPI<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
      removeStoredToken();
      window.location.href = "/login";
    }
    const err = await response.json().catch(() => ({ detail: "Unauthorized" }));
    throw new Error(err.detail || "Authentication required");
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: `HTTP error ${response.status}` }));
    throw new Error(errorData.detail || "An error occurred while processing the request");
  }

  return response.json();
}

export const api = {
  // Auth
  login: (credentials: { username_or_email: string; password: string }) =>
    fetchAPI<{ access_token: string; token_type: string; expires_in: number }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  getMe: () => fetchAPI<UserSummary>("/auth/me"),
  logout: () => fetchAPI<{ message: string }>("/auth/logout", { method: "POST" }),
  changePassword: (data: { old_password: string; new_password: string }) =>
    fetchAPI<{ message: string }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Schools & Settings
  getCurrentSchool: () => fetchAPI<SchoolData>("/schools/current"),
  updateCurrentSchool: (data: Partial<SchoolData>) =>
    fetchAPI<SchoolData>("/schools/current", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  getSettings: () => fetchAPI<SchoolSettingData>("/schools/settings"),
  updateSettings: (data: Partial<SchoolSettingData>) =>
    fetchAPI<SchoolSettingData>("/schools/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  getAcademicYears: () => fetchAPI<AcademicYearData[]>("/academic-years"),
  getAcademicYearById: (id: number) => fetchAPI<AcademicYearData>(`/academic-years/${id}`),
  createAcademicYear: (data: { name: string; start_date: string; end_date: string; is_current?: boolean; status?: string; description?: string }) =>
    fetchAPI<AcademicYearData>("/academic-years", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateAcademicYear: (id: number, data: Partial<AcademicYearData>) =>
    fetchAPI<AcademicYearData>(`/academic-years/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateAcademicYearStatus: (id: number, status: string) =>
    fetchAPI<AcademicYearData>(`/academic-years/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  activateAcademicYear: (yearId: number) =>
    fetchAPI<AcademicYearData>(`/academic-years/${yearId}/current`, {
      method: "PATCH",
      body: JSON.stringify({ is_current: true }),
    }),
  deleteAcademicYear: (id: number) =>
    fetchAPI<{ message: string }>(`/academic-years/${id}`, {
      method: "DELETE",
    }),

  // RBAC
  getRoles: () => fetchAPI<RoleData[]>("/rbac/roles"),
  getPermissions: () => fetchAPI<PermissionData[]>("/rbac/permissions"),
  assignRolePermissions: (roleId: number, permissionIds: number[]) =>
    fetchAPI<{ message: string; count: number }>(`/rbac/roles/${roleId}/permissions`, {
      method: "POST",
      body: JSON.stringify({ permission_ids: permissionIds }),
    }),

  // Dashboard
  getDashboardStats: () => fetchAPI<DashboardStats>("/dashboard/stats"),

  // Audit
  getAuditLogs: (params?: { skip?: number; limit?: number; action?: string }) => {
    const q = new URLSearchParams();
    if (params?.skip) q.append("skip", params.skip.toString());
    if (params?.limit) q.append("limit", params.limit.toString());
    if (params?.action) q.append("action", params.action);
    return fetchAPI<AuditLogItem[]>(`/audit/logs?${q.toString()}`);
  },

  // Users
  getUsers: (params?: { search?: string; role_slug?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.append("search", params.search);
    if (params?.role_slug) q.append("role_slug", params.role_slug);
    return fetchAPI<UserSummary[]>(`/users?${q.toString()}`);
  },

  // Phase 2: Academic Years & Classes
  getClasses: (params?: { status?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append("status", params.status);
    return fetchAPI<ClassItem[]>(`/classes?${q.toString()}`);
  },
  getClassById: (id: number) => fetchAPI<ClassItem>(`/classes/${id}`),
  createClass: (data: { name: string; code: string; stage: string; order_index?: number; display_order?: number; description?: string }) =>
    fetchAPI<ClassItem>("/classes", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateClass: (id: number, data: Partial<ClassItem>) =>
    fetchAPI<ClassItem>(`/classes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateClassStatus: (id: number, status: string) =>
    fetchAPI<ClassItem>(`/classes/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteClass: (id: number) =>
    fetchAPI<{ message: string }>(`/classes/${id}`, {
      method: "DELETE",
    }),

  // Phase 2: Sections
  getSections: (params?: { class_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.status) q.append("status", params.status);
    return fetchAPI<SectionItem[]>(`/sections?${q.toString()}`);
  },
  getSectionById: (id: number) => fetchAPI<SectionItem>(`/sections/${id}`),
  createSection: (data: { class_id: number; name: string; room_number?: string; capacity: number; class_teacher_id?: number }) =>
    fetchAPI<SectionItem>("/sections", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSection: (sectionId: number, data: Partial<SectionItem>) =>
    fetchAPI<SectionItem>(`/sections/${sectionId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateSectionStatus: (sectionId: number, status: string) =>
    fetchAPI<SectionItem>(`/sections/${sectionId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  updateSectionClassTeacher: (sectionId: number, class_teacher_id?: number | null) =>
    fetchAPI<SectionItem>(`/sections/${sectionId}/class-teacher`, {
      method: "PATCH",
      body: JSON.stringify({ class_teacher_id }),
    }),
  deleteSection: (sectionId: number) =>
    fetchAPI<{ message: string }>(`/sections/${sectionId}`, {
      method: "DELETE",
    }),

  // Phase 2: Student Enrollments
  getEnrollments: (params?: { academic_year_id?: number; class_id?: number; section_id?: number; status?: string; student_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.status) q.append("status", params.status);
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    return fetchAPI<StudentEnrollmentItem[]>(`/enrollments?${q.toString()}`);
  },
  getEnrollmentById: (id: number) => fetchAPI<StudentEnrollmentItem>(`/enrollments/${id}`),
  createEnrollment: (data: { student_id: number; academic_year_id: number; class_id: number; section_id?: number; roll_number?: number; enrollment_date?: string }) =>
    fetchAPI<StudentEnrollmentItem>("/enrollments", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateEnrollment: (id: number, data: Partial<StudentEnrollmentItem>) =>
    fetchAPI<StudentEnrollmentItem>(`/enrollments/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  transferEnrollment: (id: number, data: { class_id: number; section_id?: number; roll_number?: number; remarks?: string }) =>
    fetchAPI<StudentEnrollmentItem>(`/enrollments/${id}/transfer`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateEnrollmentStatus: (id: number, status: string, remarks?: string) =>
    fetchAPI<StudentEnrollmentItem>(`/enrollments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, remarks }),
    }),

  // Phase 2: Guardians
  getGuardians: (params?: { search?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.append("search", params.search);
    if (params?.status) q.append("status", params.status);
    return fetchAPI<GuardianItem[]>(`/guardians?${q.toString()}`);
  },
  getGuardianById: (id: number) => fetchAPI<GuardianItem>(`/guardians/${id}`),
  createGuardian: (data: Partial<GuardianItem>) =>
    fetchAPI<GuardianItem>("/guardians", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateGuardian: (id: number, data: Partial<GuardianItem>) =>
    fetchAPI<GuardianItem>(`/guardians/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  getGuardianChildren: (id: number) => fetchAPI<StudentItem[]>(`/guardians/${id}/children`),

  // Phase 2: Teachers
  getTeachers: (params?: { department?: string; search?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.department) q.append("department", params.department);
    if (params?.search) q.append("search", params.search);
    if (params?.status) q.append("status", params.status);
    return fetchAPI<TeacherItem[]>(`/teachers?${q.toString()}`);
  },
  getTeacherDetails: (id: number) => fetchAPI<TeacherItem>(`/teachers/${id}`),
  createTeacher: (data: any) =>
    fetchAPI<TeacherItem>("/teachers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateTeacher: (teacherId: number, data: any) =>
    fetchAPI<TeacherItem>(`/teachers/${teacherId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateTeacherStatus: (teacherId: number, status: string) =>
    fetchAPI<TeacherItem>(`/teachers/${teacherId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  getTeacherSections: (teacherId: number) =>
    fetchAPI<SectionItem[]>(`/teachers/${teacherId}/sections`),

  // Phase 2: Students
  getStudents: (params?: { class_id?: number; section_id?: number; status?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.status) q.append("status", params.status);
    if (params?.search) q.append("search", params.search);
    return fetchAPI<StudentItem[]>(`/students?${q.toString()}`);
  },
  getStudentDetails: (studentId: number) => fetchAPI<StudentItem>(`/students/${studentId}`),
  registerStudent: (data: any) =>
    fetchAPI<StudentItem>("/students", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateStudent: (studentId: number, data: any) =>
    fetchAPI<StudentItem>(`/students/${studentId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateStudentStatus: (studentId: number, status: string) =>
    fetchAPI<StudentItem>(`/students/${studentId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  getStudentEnrollments: (studentId: number) =>
    fetchAPI<StudentEnrollmentItem[]>(`/students/${studentId}/enrollments`),
  getStudentGuardians: (studentId: number) =>
    fetchAPI<GuardianItem[]>(`/students/${studentId}/guardians`),
  linkStudentGuardian: (studentId: number, data: { guardian_id: number; relationship_type: string; is_emergency_contact?: boolean; is_authorized_pickup?: boolean }) =>
    fetchAPI<{ message: string }>(`/students/${studentId}/guardians`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  unlinkStudentGuardian: (studentId: number, guardianId: number) =>
    fetchAPI<{ message: string }>(`/students/${studentId}/guardians/${guardianId}`, {
      method: "DELETE",
    }),

  // Phase 2: Admissions
  getAdmissions: (params?: { stage?: string; status?: string; class_id?: number; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.stage) q.append("stage", params.stage);
    if (params?.status) q.append("status", params.status);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.search) q.append("search", params.search);
    return fetchAPI<AdmissionItem[]>(`/admissions?${q.toString()}`);
  },
  getAdmissionDetails: (id: number) => fetchAPI<AdmissionItem>(`/admissions/${id}`),
  submitApplication: (data: any) =>
    fetchAPI<AdmissionItem>("/admissions", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateAdmission: (appId: number, data: any) =>
    fetchAPI<AdmissionItem>(`/admissions/${appId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateAdmissionStage: (appId: number, data: { stage: string; interview_date?: string; assessment_score?: number; reviewer_remarks?: string }) =>
    fetchAPI<AdmissionItem>(`/admissions/${appId}/stage`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateAdmissionStatus: (appId: number, status: string, remarks?: string) =>
    fetchAPI<AdmissionItem>(`/admissions/${appId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, remarks }),
    }),
  approveAdmission: (appId: number, remarks?: string) =>
    fetchAPI<AdmissionItem>(`/admissions/${appId}/approve`, {
      method: "POST",
      body: JSON.stringify({ remarks }),
    }),
  rejectAdmission: (appId: number, reason: string) =>
    fetchAPI<AdmissionItem>(`/admissions/${appId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  enrollApplicant: (appId: number, data: { academic_year_id?: number; class_id?: number; section_id?: number; roll_number?: number; admission_date?: string }) =>
    fetchAPI<AdmissionItem>(`/admissions/${appId}/enroll`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getAdmissionDocuments: (appId: number) =>
    fetchAPI<AdmissionDocumentItem[]>(`/admissions/${appId}/documents`),
  uploadAdmissionDocument: (appId: number, data: { document_type: string; file_name: string; file_url: string; notes?: string }) =>
    fetchAPI<AdmissionDocumentItem>(`/admissions/${appId}/documents`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Phase 3: Subjects & Curriculum
  getSubjects: (params?: { department?: string; category?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.department) q.append("department", params.department);
    if (params?.category) q.append("category", params.category);
    if (params?.search) q.append("search", params.search);
    return fetchAPI<SubjectItem[]>(`/subjects?${q.toString()}`);
  },
  createSubject: (data: {
    name: string;
    code: string;
    type?: string;
    category?: string;
    department?: string;
    credit_hours?: number;
    description?: string;
  }) =>
    fetchAPI<SubjectItem>("/subjects", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getClassSubjectAssignments: (classId?: number) => {
    const q = new URLSearchParams();
    if (classId) q.append("class_id", classId.toString());
    return fetchAPI<ClassSubjectItem[]>(`/subjects/assignments?${q.toString()}`);
  },
  assignSubjectToClass: (data: { class_id: number; subject_id: number; teacher_id?: number; is_compulsory?: boolean }) =>
    fetchAPI<ClassSubjectItem>("/subjects/assign", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Phase 3: Timetable Management
  getTimetablePeriods: () => fetchAPI<TimetablePeriodItem[]>("/timetable/periods"),
  createTimetablePeriod: (data: {
    period_number: number;
    name: string;
    start_time: string;
    end_time: string;
    is_break?: boolean;
    order_index?: number;
  }) =>
    fetchAPI<TimetablePeriodItem>("/timetable/periods", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getTimetableGrid: (params?: { section_id?: number; teacher_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.teacher_id) q.append("teacher_id", params.teacher_id.toString());
    return fetchAPI<WeeklyTimetableGridData>(`/timetable/grid?${q.toString()}`);
  },
  createTimetableEntry: (data: {
    academic_year_id: number;
    class_id: number;
    section_id: number;
    day_of_week: string;
    period_id: number;
    subject_id: number;
    teacher_id: number;
    room_number?: string;
  }) =>
    fetchAPI<TimetableEntryItem>("/timetable/entries", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteTimetableEntry: (entryId: number) =>
    fetchAPI<{ message: string }>(`/timetable/entries/${entryId}`, {
      method: "DELETE",
    }),

  // Phase 3: Attendance Management
  getStudentAttendanceSheet: (classId: number, sectionId: number, targetDate?: string) => {
    const q = new URLSearchParams();
    q.append("class_id", classId.toString());
    q.append("section_id", sectionId.toString());
    if (targetDate) q.append("target_date", targetDate);
    return fetchAPI<StudentAttendanceSheetData>(`/attendance/students?${q.toString()}`);
  },
  saveBulkStudentAttendance: (data: {
    class_id: number;
    section_id: number;
    date: string;
    records: { student_id: number; status: string; remarks?: string }[];
  }) =>
    fetchAPI<{ message: string; count: number }>("/attendance/students/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getLowAttendanceAlerts: () => fetchAPI<LowAttendanceAlertItem[]>("/attendance/low-attendance-alerts"),

  // Phase 4: Examinations & Report Cards
  getExaminations: (academicYearId?: number) => {
    const q = new URLSearchParams();
    if (academicYearId) q.append("academic_year_id", academicYearId.toString());
    return fetchAPI<ExaminationItem[]>(`/examinations?${q.toString()}`);
  },
  createExamination: (data: {
    name: string;
    exam_type: string;
    start_date: string;
    end_date: string;
    description?: string;
    academic_year_id?: number;
  }) =>
    fetchAPI<ExaminationItem>("/examinations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  publishExamination: (examId: number) =>
    fetchAPI<{ message: string }>(`/examinations/${examId}/publish`, {
      method: "PUT",
    }),
  getExamDateSheet: (examId: number, classId?: number) => {
    const q = new URLSearchParams();
    if (classId) q.append("class_id", classId.toString());
    return fetchAPI<ExamSubjectItem[]>(`/examinations/${examId}/date-sheet?${q.toString()}`);
  },
  scheduleExamSubject: (examId: number, data: {
    class_id: number;
    subject_id: number;
    exam_date: string;
    start_time?: string;
    end_time?: string;
    max_marks?: number;
    pass_marks?: number;
    room_number?: string;
    invigilator_id?: number;
  }) =>
    fetchAPI<ExamSubjectItem>(`/examinations/${examId}/schedule-subject`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getExamSubjectMarksSheet: (examSubjectId: number, sectionId?: number) => {
    const q = new URLSearchParams();
    if (sectionId) q.append("section_id", sectionId.toString());
    return fetchAPI<ExamSubjectMarksSheetData>(`/examinations/subjects/${examSubjectId}/marks-sheet?${q.toString()}`);
  },
  saveExamSubjectMarks: (examSubjectId: number, records: { student_id: number; marks_obtained?: number; is_absent?: boolean; remarks?: string }[]) =>
    fetchAPI<{ message: string; count: number }>(`/examinations/subjects/${examSubjectId}/marks`, {
      method: "POST",
      body: JSON.stringify({ records }),
    }),
  generateReportCards: (examId: number, data: { class_id: number; section_id: number; teacher_remarks?: string; principal_remarks?: string }) =>
    fetchAPI<{ message: string; count: number }>(`/examinations/${examId}/generate-report-cards`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getExamReportCards: (examId: number, params?: { section_id?: number; class_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    return fetchAPI<ReportCardItem[]>(`/examinations/${examId}/report-cards?${q.toString()}`);
  },
  getReportCardDetails: (reportCardId: number) =>
    fetchAPI<ReportCardItem>(`/examinations/report-cards/${reportCardId}`),

  // Phase 5: Fees & Finance
  getFeeStructures: (classId?: number) => {
    const q = new URLSearchParams();
    if (classId) q.append("class_id", classId.toString());
    return fetchAPI<FeeStructureItemMaster[]>(`/fees/structures?${q.toString()}`);
  },
  createFeeStructure: (data: {
    academic_year_id: number;
    class_id?: number;
    name: string;
    code: string;
    frequency: string;
    items: { name: string; category: string; amount: number; is_optional?: boolean; description?: string }[];
  }) =>
    fetchAPI<FeeStructureItemMaster>("/fees/structures", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getInvoices: (params?: { student_id?: number; status?: string; class_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.status) q.append("status", params.status);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    return fetchAPI<InvoiceItemRecord[]>(`/fees/invoices?${q.toString()}`);
  },
  createInvoice: (data: {
    student_id: number;
    academic_year_id: number;
    title: string;
    due_date: string;
    fee_structure_id?: number;
    discount_amount?: number;
    late_fee?: number;
    items: { fee_head: string; category: string; amount: number }[];
  }) =>
    fetchAPI<InvoiceItemRecord>("/fees/invoices", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  recordPayment: (data: {
    invoice_id: number;
    amount: number;
    payment_method: string;
    transaction_reference?: string;
    notes?: string;
  }) =>
    fetchAPI<PaymentItemRecord>("/fees/payments", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getReceipts: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<PaymentItemRecord[]>(`/fees/receipts?${q.toString()}`);
  },
  getExpenses: (category?: string) => {
    const q = new URLSearchParams();
    if (category) q.append("category", category);
    return fetchAPI<ExpenseItemRecord[]>(`/fees/expenses?${q.toString()}`);
  },
  recordExpense: (data: {
    title: string;
    category: string;
    amount: number;
    expense_date?: string;
    payment_method?: string;
    vendor_name?: string;
    notes?: string;
  }) =>
    fetchAPI<ExpenseItemRecord>("/fees/expenses", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getFinancialSummary: () =>
    fetchAPI<FinancialSummaryData>("/fees/financial-summary"),

  // Phase 6: Communication, Notifications, Homework & Portals
  getAnnouncements: (params?: { category?: string; audience?: string; class_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.category) q.append("category", params.category);
    if (params?.audience) q.append("audience", params.audience);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    return fetchAPI<AnnouncementItemRecord[]>(`/communication/announcements?${q.toString()}`);
  },
  createAnnouncement: (data: {
    title: string;
    content: string;
    category?: string;
    priority?: string;
    target_audience?: string;
    target_class_id?: number;
    published_date?: string;
    attachment_url?: string;
  }) =>
    fetchAPI<AnnouncementItemRecord>("/communication/announcements", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteAnnouncement: (id: number) =>
    fetchAPI<{ message: string }>(`/communication/announcements/${id}`, {
      method: "DELETE",
    }),
  getNotifications: (limit: number = 50) =>
    fetchAPI<NotificationItemRecord[]>(`/communication/notifications?limit=${limit}`),
  markNotificationRead: (id: number) =>
    fetchAPI<NotificationItemRecord>(`/communication/notifications/${id}/read`, {
      method: "PUT",
    }),
  markAllNotificationsRead: () =>
    fetchAPI<{ message: string }>("/communication/notifications/read-all", {
      method: "PUT",
    }),
  broadcastNotification: (params: {
    title: string;
    message: string;
    notification_type?: string;
    audience_role?: string;
  }) => {
    const q = new URLSearchParams();
    q.append("title", params.title);
    q.append("message", params.message);
    if (params.notification_type) q.append("notification_type", params.notification_type);
    if (params.audience_role) q.append("audience_role", params.audience_role);
    return fetchAPI<{ message: string; count: number }>(`/communication/notifications/broadcast?${q.toString()}`, {
      method: "POST",
    });
  },
  getHomeworkList: (params?: { class_id?: number; section_id?: number; subject_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.subject_id) q.append("subject_id", params.subject_id.toString());
    return fetchAPI<HomeworkItemRecord[]>(`/communication/homework?${q.toString()}`);
  },
  createHomework: (data: {
    class_id: number;
    section_id?: number;
    subject_id: number;
    title: string;
    description: string;
    due_date: string;
    assigned_date?: string;
    max_marks?: number;
    attachment_url?: string;
  }) =>
    fetchAPI<HomeworkItemRecord>("/communication/homework", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  submitHomework: (data: {
    homework_id: number;
    student_id: number;
    submission_text?: string;
    attachment_url?: string;
  }) =>
    fetchAPI<HomeworkSubmissionItemRecord>("/communication/homework/submit", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getParentChildren: () =>
    fetchAPI<ChildSummaryRecord[]>("/portals/parent/children"),
  getChildOverview: (studentId: number) =>
    fetchAPI<ChildOverviewRecordData>(`/portals/parent/child/${studentId}/overview`),
  getStudentPortalOverview: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<StudentPortalOverviewRecordData>(`/portals/student/overview?${q.toString()}`);
  },
};

// Phase 3 Types
export interface SubjectItem {
  id: number;
  school_id: number;
  name: string;
  code: string;
  type: string;
  category: string;
  department: string;
  credit_hours: number;
  description?: string;
}

export interface ClassSubjectItem {
  id: number;
  class_id: number;
  class_name: string;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  teacher_id?: number;
  teacher_name?: string;
  is_compulsory: boolean;
}

export interface TimetablePeriodItem {
  id: number;
  school_id: number;
  period_number: number;
  name: string;
  start_time: string;
  end_time: string;
  is_break: boolean;
  order_index: number;
}

export interface TimetableEntryItem {
  id: number;
  school_id: number;
  academic_year_id: number;
  class_id: number;
  section_id: number;
  day_of_week: string;
  period_id: number;
  subject_id: number;
  teacher_id: number;
  room_number?: string;
  subject_name?: string;
  subject_code?: string;
  teacher_name?: string;
  class_name?: string;
  section_name?: string;
  period_name?: string;
  start_time?: string;
  end_time?: string;
}

export interface WeeklyTimetableGridData {
  periods: TimetablePeriodItem[];
  days: string[];
  schedule: Record<string, Record<string | number, TimetableEntryItem | null>>;
}

export interface StudentAttendanceSheetItem {
  student_id: number;
  student_code: string;
  full_name: string;
  roll_number?: number;
  status: string;
  remarks?: string;
}

export interface StudentAttendanceSheetData {
  date: string;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  attendance_percentage: number;
  records: StudentAttendanceSheetItem[];
}

export interface LowAttendanceAlertItem {
  student_id: number;
  student_code: string;
  full_name: string;
  class_name: string;
  section_name?: string;
  total_working_days: number;
  days_present: number;
  attendance_percentage: number;
  parent_phone?: string;
}

// Phase 4 Types: Examinations & Report Cards
export interface ExaminationItem {
  id: number;
  school_id: number;
  academic_year_id: number;
  name: string;
  exam_type: string;
  start_date: string;
  end_date: string;
  description?: string;
  is_published: boolean;
  published_at?: string;
  created_at: string;
  subject_count: number;
}

export interface ExamSubjectItem {
  id: number;
  examination_id: number;
  class_id: number;
  subject_id: number;
  exam_date: string;
  start_time: string;
  end_time: string;
  max_marks: number;
  pass_marks: number;
  room_number?: string;
  invigilator_id?: number;
  class_name?: string;
  subject_name?: string;
  subject_code?: string;
  invigilator_name?: string;
}

export interface StudentMarkItem {
  student_id: number;
  student_code: string;
  full_name: string;
  roll_number?: number;
  marks_obtained?: number;
  is_absent: boolean;
  grade?: string;
  grade_point?: number;
  remarks?: string;
}

export interface ExamSubjectMarksSheetData {
  exam_subject_id: number;
  examination_id: number;
  exam_name: string;
  class_id: number;
  class_name: string;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  max_marks: number;
  pass_marks: number;
  records: StudentMarkItem[];
}

export interface ReportCardSubjectItem {
  subject_name: string;
  subject_code: string;
  max_marks: number;
  pass_marks: number;
  marks_obtained?: number;
  is_absent: boolean;
  grade: string;
  grade_point: number;
}

export interface ReportCardItem {
  id: number;
  examination_id: number;
  exam_name: string;
  academic_year: string;
  student_id: number;
  student_name: string;
  student_code: string;
  admission_number: string;
  roll_number?: number;
  class_name: string;
  section_name?: string;
  date_of_birth?: string;
  total_marks_obtained: number;
  total_max_marks: number;
  percentage: number;
  overall_grade: string;
  overall_cgpa: number;
  attendance_percentage?: number;
  class_rank?: number;
  teacher_remarks?: string;
  principal_remarks?: string;
  co_curricular_grades?: Record<string, string>;
  promotion_status: string;
  is_published: boolean;
  published_at?: string;
  created_at: string;
  subjects: ReportCardSubjectItem[];
}

// Phase 5 Types: Fees, Invoicing & Financial Accounting
export interface FeeStructureSubItem {
  id?: number;
  fee_structure_id?: number;
  name: string;
  category: string;
  amount: number;
  is_optional?: boolean;
  description?: string;
}

export interface FeeStructureItemMaster {
  id: number;
  school_id: number;
  academic_year_id: number;
  class_id?: number;
  class_name?: string;
  name: string;
  code: string;
  frequency: string;
  total_amount: number;
  is_active: boolean;
  items: FeeStructureSubItem[];
  created_at: string;
}

export interface InvoiceSubItem {
  id: number;
  invoice_id: number;
  fee_head: string;
  category: string;
  amount: number;
}

export interface InvoiceItemRecord {
  id: number;
  school_id: number;
  invoice_number: string;
  student_id: number;
  student_name: string;
  student_code: string;
  admission_number?: string;
  class_name?: string;
  section_name?: string;
  academic_year_id: number;
  fee_structure_id?: number;
  title: string;
  issue_date: string;
  due_date: string;
  subtotal: number;
  discount_amount: number;
  late_fee: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  status: "Unpaid" | "Partially Paid" | "Paid" | "Overdue" | "Cancelled";
  items: InvoiceSubItem[];
  created_at: string;
}

export interface PaymentItemRecord {
  id: number;
  school_id: number;
  receipt_number: string;
  invoice_id: number;
  invoice_number?: string;
  student_id: number;
  student_name?: string;
  student_code?: string;
  amount: number;
  amount_paid?: number;
  payment_date: string;
  payment_method: string;
  payment_mode?: string;
  transaction_reference?: string;
  status?: string;
  collected_by_name?: string;
  cashier_name?: string;
  notes?: string;
  remarks?: string;
  created_at: string;
}

export interface ExpenseItemRecord {
  id: number;
  school_id: number;
  academic_year_id?: number;
  voucher_number: string;
  title: string;
  category: string;
  amount: number;
  expense_date: string;
  payment_method: string;
  payment_mode?: string;
  vendor_name?: string;
  payee_name?: string;
  invoice_bill_number?: string;
  notes?: string;
  remarks?: string;
  recorded_by_name?: string;
  created_at: string;
}

export interface FinancialSummaryData {
  total_billed: number;
  total_collected: number;
  total_outstanding: number;
  collection_rate_percentage: number;
  total_expenses: number;
  net_operating_balance: number;
  payment_method_distribution: Record<string, number>;
  category_collection: Record<string, number>;
}

// Phase 6 Types: Communication, Notifications, Homework & Portals
export interface AnnouncementItemRecord {
  id: number;
  school_id: number;
  title: string;
  content: string;
  category: "Academic" | "Circular" | "Event" | "Holiday" | "Emergency" | "Sports" | "General";
  priority: "Normal" | "Important" | "Urgent";
  target_audience: "All" | "Students" | "Parents" | "Teachers" | "Staff";
  target_class_id?: number;
  target_class_name?: string;
  author_id?: number;
  author_name?: string;
  published_date: string;
  is_published: boolean;
  attachment_url?: string;
  created_at: string;
}

export interface NotificationItemRecord {
  id: number;
  school_id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  channel: string;
  link_url?: string;
  is_read: boolean;
  read_at?: string;
  delivery_status: string;
  created_at: string;
}

export interface HomeworkItemRecord {
  id: number;
  school_id: number;
  academic_year_id: number;
  class_id: number;
  class_name?: string;
  section_id?: number;
  section_name?: string;
  subject_id: number;
  subject_name?: string;
  teacher_id?: number;
  teacher_name?: string;
  title: string;
  description: string;
  assigned_date: string;
  due_date: string;
  attachment_url?: string;
  max_marks: number;
  created_at: string;
  submission_count: number;
}

export interface HomeworkSubmissionItemRecord {
  id: number;
  homework_id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  submission_date: string;
  submission_text?: string;
  attachment_url?: string;
  status: "Submitted" | "Late" | "Graded";
  marks_obtained?: number;
  teacher_feedback?: string;
  created_at: string;
}

export interface ChildSummaryRecord {
  id: number;
  student_id: string;
  admission_number: string;
  full_name: string;
  roll_number?: number;
  class_id: number;
  class_name: string;
  section_id?: number;
  section_name?: string;
  avatar_url?: string;
}

export interface ChildOverviewRecordData {
  student: ChildSummaryRecord;
  attendance_percentage: number;
  total_present: number;
  total_working_days: number;
  pending_fee_balance: number;
  total_invoiced: number;
  total_paid: number;
  recent_homework: HomeworkItemRecord[];
  upcoming_exams: {
    exam_name: string;
    subject_name: string;
    subject_code: string;
    exam_date: string;
    start_time?: string;
    end_time?: string;
    max_marks: number;
    room_number?: string;
  }[];
  published_report_cards: {
    id: number;
    exam_name: string;
    percentage: number;
    overall_grade: string;
    total_marks_obtained: number;
    total_max_marks: number;
    attendance_percentage?: number;
    promotion_status: string;
    published_at?: string;
  }[];
}

export interface StudentPortalOverviewRecordData {
  student: ChildSummaryRecord;
  attendance_percentage: number;
  total_present: number;
  total_working_days: number;
  pending_fee_balance: number;
  recent_homework: HomeworkItemRecord[];
  upcoming_exams: {
    exam_name: string;
    subject_name: string;
    subject_code: string;
    exam_date: string;
    start_time?: string;
    end_time?: string;
    max_marks: number;
    room_number?: string;
  }[];
  published_report_cards: {
    id: number;
    exam_name: string;
    percentage: number;
    overall_grade: string;
    total_marks_obtained: number;
    total_max_marks: number;
    attendance_percentage?: number;
    promotion_status: string;
    published_at?: string;
  }[];
  recent_announcements: AnnouncementItemRecord[];
}


