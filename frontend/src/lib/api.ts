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
  getSubjects: (params?: { department?: string; category?: string; search?: string; status?: string; subject_type?: string }) => {
    const q = new URLSearchParams();
    if (params?.department) q.append("department", params.department);
    if (params?.category) q.append("category", params.category);
    if (params?.search) q.append("search", params.search);
    if (params?.status) q.append("status", params.status);
    if (params?.subject_type) q.append("subject_type", params.subject_type);
    return fetchAPI<SubjectItem[]>(`/subjects?${q.toString()}`);
  },
  getSubject: (id: number) => fetchAPI<SubjectItem>(`/subjects/${id}`),
  createSubject: (data: {
    name: string;
    code: string;
    type?: string;
    category?: string;
    department?: string;
    credit_hours?: number;
    description?: string;
    status?: string;
  }) =>
    fetchAPI<SubjectItem>("/subjects", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSubject: (id: number, data: Partial<SubjectItem>) =>
    fetchAPI<SubjectItem>(`/subjects/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateSubjectStatus: (id: number, status: string) =>
    fetchAPI<SubjectItem>(`/subjects/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteSubject: (id: number) =>
    fetchAPI<{ message: string; subject_id: number }>(`/subjects/${id}`, {
      method: "DELETE",
    }),

  // Phase 3: Subject Allocations (Class & Teacher)
  getClassSubjectAssignments: (classId?: number, academicYearId?: number) => {
    const q = new URLSearchParams();
    if (classId) q.append("class_id", classId.toString());
    if (academicYearId) q.append("academic_year_id", academicYearId.toString());
    return fetchAPI<ClassSubjectItem[]>(`/subjects/assignments?${q.toString()}`);
  },
  assignSubjectToClass: (data: {
    class_id: number;
    subject_id: number;
    academic_year_id?: number;
    teacher_id?: number;
    is_compulsory?: boolean;
    status?: string;
  }) =>
    fetchAPI<ClassSubjectItem>("/subjects/assign", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getSubjectAllocations: (params?: {
    academic_year_id?: number;
    teacher_id?: number;
    subject_id?: number;
    class_id?: number;
    section_id?: number;
    status?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    if (params?.teacher_id) q.append("teacher_id", params.teacher_id.toString());
    if (params?.subject_id) q.append("subject_id", params.subject_id.toString());
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.status) q.append("status", params.status);
    return fetchAPI<SubjectAllocationItem[]>(`/subject-allocations?${q.toString()}`);
  },
  createSubjectAllocation: (data: {
    academic_year_id: number;
    teacher_id: number;
    subject_id: number;
    class_id: number;
    section_id?: number;
    status?: string;
  }) =>
    fetchAPI<SubjectAllocationItem>("/subject-allocations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSubjectAllocation: (id: number, data: Partial<SubjectAllocationItem>) =>
    fetchAPI<SubjectAllocationItem>(`/subject-allocations/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteSubjectAllocation: (id: number) =>
    fetchAPI<{ message: string }>(`/subject-allocations/${id}`, {
      method: "DELETE",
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
  getTimetableGrid: (params?: { section_id?: number; teacher_id?: number; class_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.teacher_id) q.append("teacher_id", params.teacher_id.toString());
    if (params?.class_id) q.append("class_id", params.class_id.toString());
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
    timetable_type?: string;
    is_published?: boolean;
  }) =>
    fetchAPI<TimetableEntryItem>("/timetable/entries", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  validateTimetableSlot: (data: {
    academic_year_id: number;
    class_id: number;
    section_id: number;
    day_of_week: string;
    period_id: number;
    subject_id: number;
    teacher_id: number;
    room_number?: string;
    entry_id?: number;
  }) =>
    fetchAPI<TimetableValidateResult>("/timetable/validate", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  publishTimetable: (data: { academic_year_id: number; class_id: number; section_id: number; notes?: string }) =>
    fetchAPI<{ is_published: boolean; message: string }>("/timetable/publish", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  unpublishTimetable: (data: { academic_year_id: number; class_id: number; section_id: number; notes?: string }) =>
    fetchAPI<{ is_published: boolean; message: string }>("/timetable/unpublish", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getTeacherWorkload: (teacherId: number) =>
    fetchAPI<TeacherWorkloadData>(`/timetable/workload/${teacherId}`),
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
    return fetchAPI<StudentAttendanceSheetData>(`/attendance/daily?${q.toString()}`);
  },
  saveBulkStudentAttendance: (data: {
    class_id: number;
    section_id: number;
    date: string;
    records: { student_id: number; status: string; remarks?: string }[];
  }) =>
    fetchAPI<{ message: string; count: number }>("/attendance/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getDailyAttendanceSheet: (classId: number, sectionId: number, targetDate?: string) => {
    const q = new URLSearchParams();
    q.append("class_id", classId.toString());
    q.append("section_id", sectionId.toString());
    if (targetDate) q.append("target_date", targetDate);
    return fetchAPI<StudentAttendanceSheetData>(`/attendance/daily?${q.toString()}`);
  },
  getAttendanceDetail: (id: number) =>
    fetchAPI<StudentAttendanceDetailItem>(`/attendance/${id}`),
  recordAttendanceCorrection: (id: number, data: { new_status: string; reason: string }) =>
    fetchAPI<StudentAttendanceDetailItem>(`/attendance/${id}/corrections`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  finalizeAttendance: (data: { class_id: number; section_id: number; date: string; notes?: string }) =>
    fetchAPI<{ message: string; records_locked: number }>("/attendance/finalize", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  reopenAttendance: (data: { class_id: number; section_id: number; date: string; reason: string }) =>
    fetchAPI<{ message: string; records_unlocked: number }>("/attendance/reopen", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getStudentAttendanceHistory: (studentId: number) =>
    fetchAPI<StudentAttendanceHistoryData>(`/attendance/students/${studentId}/history`),
  getAttendanceAnalytics: (params?: { class_id?: number; section_id?: number; target_date?: string }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.target_date) q.append("target_date", params.target_date);
    return fetchAPI<AttendanceAnalyticsData>(`/attendance/analytics?${q.toString()}`);
  },
  getAttendanceReports: (params: { start_date: string; end_date: string; class_id?: number; section_id?: number }) => {
    const q = new URLSearchParams();
    q.append("start_date", params.start_date);
    q.append("end_date", params.end_date);
    if (params.class_id) q.append("class_id", params.class_id.toString());
    if (params.section_id) q.append("section_id", params.section_id.toString());
    return fetchAPI<any>(`/attendance/reports?${q.toString()}`);
  },
  getAttendanceAlerts: (params?: { status?: string; class_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append("status", params.status);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    return fetchAPI<AttendanceAlertRecord[]>(`/attendance-alerts?${q.toString()}`);
  },
  acknowledgeAttendanceAlert: (id: number, data?: { notes?: string }) =>
    fetchAPI<AttendanceAlertRecord>(`/attendance-alerts/${id}/acknowledge`, {
      method: "POST",
      body: JSON.stringify(data || {}),
    }),
  resolveAttendanceAlert: (id: number, data: { resolution_notes: string }) =>
    fetchAPI<AttendanceAlertRecord>(`/attendance-alerts/${id}/resolve`, {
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

  // Phase 5: Complete Examination & Performance Management System
  updateExamination: (examId: number, data: Partial<{
    name: string;
    exam_type: string;
    start_date: string;
    end_date: string;
    marks_submission_deadline?: string;
    marks_published_date?: string;
    description?: string;
    applicable_class_ids?: number[];
  }>) =>
    fetchAPI<ExaminationItem>(`/examinations/${examId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  updateExaminationStatus: (examId: number, status: string, cancellation_reason?: string) =>
    fetchAPI<{ message: string; status: string }>(`/examinations/${examId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, cancellation_reason }),
    }),

  validateScheduleConflict: (data: {
    examination_id: number;
    exam_date: string;
    start_time: string;
    end_time: string;
    room_number?: string;
    invigilator_id?: number;
    class_id: number;
    section_id?: number;
    subject_id?: number;
    exclude_schedule_id?: number;
  }) =>
    fetchAPI<ScheduleConflictCheckResult>("/examination-schedules/validate", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getExamSchedules: (params?: { examination_id?: number; class_id?: number; section_id?: number; exam_date?: string; room_number?: string; invigilator_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.examination_id) q.append("examination_id", params.examination_id.toString());
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.exam_date) q.append("exam_date", params.exam_date);
    if (params?.room_number) q.append("room_number", params.room_number);
    if (params?.invigilator_id) q.append("invigilator_id", params.invigilator_id.toString());
    return fetchAPI<ExamSubjectItem[]>(`/examination-schedules?${q.toString()}`);
  },

  deleteExamSchedule: (scheduleId: number) =>
    fetchAPI<{ message: string }>(`/examination-schedules/${scheduleId}`, {
      method: "DELETE",
    }),

  getExamEligibleStudents: (examId: number, params?: { class_id?: number; section_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    return fetchAPI<StudentEligibilityItem[]>(`/examinations/${examId}/eligible-students?${q.toString()}`);
  },

  updateExamEligibleStudents: (examId: number, registrations: {
    student_id: number;
    is_eligible?: boolean;
    ineligibility_reason?: string;
    is_exempt?: boolean;
  }[]) =>
    fetchAPI<{ message: string; count: number }>(`/examinations/${examId}/register-students`, {
      method: "POST",
      body: JSON.stringify({ registrations }),
    }),

  saveBulkMarks: (examSubjectId: number, records: {
    student_id: number;
    marks_obtained?: number;
    theory_marks?: number;
    practical_marks?: number;
    internal_marks?: number;
    is_absent?: boolean;
    is_exempt?: boolean;
    remarks?: string;
  }[], submitForReview: boolean = false) =>
    fetchAPI<{ message: string; count: number }>(`/examinations/subjects/${examSubjectId}/marks`, {
      method: "POST",
      body: JSON.stringify({ records, submit_for_review: submitForReview }),
    }),

  submitExamMarksForReview: (examSubjectId: number, comments?: string) =>
    fetchAPI<{ message: string; count: number }>("/marks/submit", {
      method: "POST",
      body: JSON.stringify({ exam_subject_id: examSubjectId, comments }),
    }),

  returnExamMarks: (examSubjectId: number, reason: string) =>
    fetchAPI<{ message: string }>(`/marks/${examSubjectId}/return`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  approveExamMarks: (examSubjectId: number, comments?: string) =>
    fetchAPI<{ message: string; count: number }>(`/marks/${examSubjectId}/approve`, {
      method: "POST",
      body: JSON.stringify({ comments }),
    }),

  calculateExaminationResults: (examId: number, data: {
    class_id: number;
    section_id?: number;
    grading_scale_id?: number;
    teacher_remarks?: string;
    principal_remarks?: string;
  }) =>
    fetchAPI<{ message: string; count: number; report_cards: ReportCardItem[] }>(`/examinations/${examId}/calculate-results`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  publishExaminationResults: (examId: number, classId?: number) =>
    fetchAPI<{ message: string; examination_id: number; published_at: string; published_report_cards_count: number }>(`/results/${examId}/publish`, {
      method: "POST",
      body: JSON.stringify({ class_id: classId }),
    }),

  getGradingScales: () =>
    fetchAPI<GradingScaleItem[]>("/grading-scales"),

  createGradingScale: (data: {
    name: string;
    code: string;
    scale_type?: string;
    description?: string;
    is_default?: boolean;
    rules: {
      grade: string;
      min_percentage: number;
      max_percentage: number;
      grade_point: number;
      description?: string;
      is_passing?: boolean;
      is_distinction?: boolean;
    }[];
  }) =>
    fetchAPI<GradingScaleItem>("/grading-scales", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getExaminationAnalytics: (examId: number, params?: { class_id?: number; section_id?: number; subject_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.section_id) q.append("section_id", params.section_id.toString());
    if (params?.subject_id) q.append("subject_id", params.subject_id.toString());
    return fetchAPI<ExaminationAnalyticsData>(`/academic-performance/examinations/${examId}/analytics?${q.toString()}`);
  },

  requestResultCorrection: (data: {
    examination_id: number;
    student_id: number;
    exam_subject_id: number;
    new_marks_obtained: number;
    reason: string;
  }) =>
    fetchAPI<ResultCorrectionItem>("/results/request-correction", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  reviewResultCorrection: (correctionId: number, data: { action: "Approve" | "Reject"; review_comments?: string }) =>
    fetchAPI<ResultCorrectionItem>(`/results/${correctionId}/approve-correction`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getResultCorrections: (params?: { examination_id?: number; student_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.examination_id) q.append("examination_id", params.examination_id.toString());
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.status) q.append("status", params.status);
    return fetchAPI<ResultCorrectionItem[]>(`/results/corrections?${q.toString()}`);
  },

  getReportCardPdfUrl: (reportCardId: number) => {
    return `${API_BASE_URL}/report-cards/${reportCardId}/pdf`;
  },

  getReportCardHtmlUrl: (reportCardId: number) => {
    return `${API_BASE_URL}/report-cards/${reportCardId}/html`;
  },

  // Phase 4 & Phase 5: Fees, Finance & Institutional Bursar
  // Fee Categories
  getFeeCategories: (params?: { search?: string; active_only?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.search) q.append("search", params.search);
    if (params?.active_only !== undefined) q.append("active_only", params.active_only.toString());
    return fetchAPI<FeeCategoryItem[]>(`/fee-categories?${q.toString()}`);
  },
  createFeeCategory: (data: { name: string; code: string; description?: string; is_active?: boolean }) =>
    fetchAPI<FeeCategoryItem>("/fee-categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateFeeCategory: (id: number, data: Partial<{ name: string; code: string; description: string; is_active: boolean }>) =>
    fetchAPI<FeeCategoryItem>(`/fee-categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Fee Structures
  getFeeStructures: (params?: { class_id?: number; academic_year_id?: number; is_active?: boolean } | number) => {
    const q = new URLSearchParams();
    if (typeof params === "number") {
      q.append("class_id", params.toString());
    } else if (params) {
      if (params.class_id) q.append("class_id", params.class_id.toString());
      if (params.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
      if (params.is_active !== undefined) q.append("is_active", params.is_active.toString());
    }
    return fetchAPI<FeeStructureItemMaster[]>(`/fee-structures?${q.toString()}`);
  },
  getFeeStructureById: (id: number) =>
    fetchAPI<FeeStructureItemMaster>(`/fee-structures/${id}`),
  createFeeStructure: (data: {
    academic_year_id: number;
    class_id?: number;
    section_id?: number;
    name: string;
    code: string;
    description?: string;
    frequency: string;
    items: { name: string; category: string; amount: number; is_optional?: boolean; description?: string }[];
  }) =>
    fetchAPI<FeeStructureItemMaster>("/fee-structures", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateFeeStructure: (id: number, data: Partial<{
    name: string;
    code: string;
    description: string;
    class_id: number;
    section_id: number;
    frequency: string;
    is_active: boolean;
    items: { name: string; category: string; amount: number; is_optional?: boolean; description?: string }[];
  }>) =>
    fetchAPI<FeeStructureItemMaster>(`/fee-structures/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Student Fee Assignments
  getFeeAssignments: (params?: { student_id?: number; fee_structure_id?: number; academic_year_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.fee_structure_id) q.append("fee_structure_id", params.fee_structure_id.toString());
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    return fetchAPI<StudentFeeAssignmentItem[]>(`/fee-assignments?${q.toString()}`);
  },
  assignStudentFee: (data: {
    student_id: number;
    fee_structure_id: number;
    academic_year_id: number;
    billing_frequency?: string;
    is_active?: boolean;
  }) =>
    fetchAPI<StudentFeeAssignmentItem>("/fee-assignments", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  bulkAssignStudentFees: (data: {
    academic_year_id: number;
    fee_structure_id: number;
    class_id?: number;
    section_id?: number;
    billing_frequency?: string;
    exclude_withdrawn?: boolean;
  }) =>
    fetchAPI<{ message: string; count: number; skipped: number }>("/fee-assignments/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Invoices & Student Billings
  getInvoices: (params?: { student_id?: number; status?: string; class_id?: number; academic_year_id?: number; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.status) q.append("status", params.status);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    if (params?.search) q.append("search", params.search);
    return fetchAPI<InvoiceItemRecord[]>(`/invoices?${q.toString()}`);
  },
  getInvoiceById: (id: number) =>
    fetchAPI<InvoiceItemRecord>(`/invoices/${id}`),
  createInvoice: (data: {
    student_id: number;
    academic_year_id: number;
    title: string;
    due_date: string;
    fee_structure_id?: number;
    discount_amount?: number;
    late_fee?: number;
    tax_amount?: number;
    items: { fee_head: string; category: string; amount: number }[];
  }) =>
    fetchAPI<InvoiceItemRecord>("/invoices", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  createBulkInvoices: (data: {
    academic_year_id: number;
    class_id?: number;
    section_id?: number;
    fee_structure_id?: number;
    title?: string;
    due_date: string;
  }) =>
    fetchAPI<{ message: string; generated_count: number; skipped_count: number }>("/invoices/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  issueInvoice: (id: number) =>
    fetchAPI<InvoiceItemRecord>(`/invoices/${id}/issue`, {
      method: "POST",
    }),
  cancelInvoice: (id: number, reason: string) =>
    fetchAPI<InvoiceItemRecord>(`/invoices/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  assessLateFee: (invoiceId: number, data: { amount?: number; percentage?: number; reason?: string }) =>
    fetchAPI<InvoiceItemRecord>(`/invoices/${invoiceId}/assess-late-fee`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  waiveLateFee: (invoiceId: number, reason: string) =>
    fetchAPI<InvoiceItemRecord>(`/invoices/${invoiceId}/waive-late-fee`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  getStudentFeeStatement: (studentId: number, academicYearId?: number) => {
    const q = new URLSearchParams();
    if (academicYearId) q.append("academic_year_id", academicYearId.toString());
    return fetchAPI<StudentFeeStatementData>(`/students/${studentId}/fee-statement?${q.toString()}`);
  },
  createStudentFeeAdjustment: (studentId: number, data: { invoice_id?: number; adjustment_type: string; amount: number; reason: string }) =>
    fetchAPI<StudentFeeAdjustmentItem>(`/students/${studentId}/fee-adjustments`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Payments & Receipts
  getPayments: (params?: { student_id?: number; invoice_id?: number; status?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.invoice_id) q.append("invoice_id", params.invoice_id.toString());
    if (params?.status) q.append("status", params.status);
    if (params?.search) q.append("search", params.search);
    return fetchAPI<PaymentItemRecord[]>(`/payments?${q.toString()}`);
  },
  getPaymentById: (id: number) =>
    fetchAPI<PaymentItemRecord>(`/payments/${id}`),
  recordPayment: (data: {
    invoice_id?: number;
    student_id?: number;
    amount: number;
    payment_method: string;
    transaction_reference?: string;
    notes?: string;
    allocations?: { invoice_id: number; amount: number }[];
  }) =>
    fetchAPI<PaymentItemRecord>("/payments/manual", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  allocatePayment: (paymentId: number, allocations: { invoice_id: number; amount: number }[]) =>
    fetchAPI<PaymentItemRecord>(`/payments/${paymentId}/allocate`, {
      method: "POST",
      body: JSON.stringify({ allocations }),
    }),
  getReceipts: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<PaymentItemRecord[]>(`/receipts?${q.toString()}`);
  },
  getReceiptById: (id: number) =>
    fetchAPI<ReceiptDetailItem>(`/receipts/${id}`),
  getReceiptPdfHtml: (id: number) =>
    fetchAPI<string>(`/receipts/${id}/pdf`),

  // Discounts & Scholarships
  getScholarships: (params?: { student_id?: number; status?: string; academic_year_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.status) q.append("status", params.status);
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    return fetchAPI<ScholarshipItem[]>(`/scholarships?${q.toString()}`);
  },
  createScholarship: (data: {
    student_id: number;
    name: string;
    discount_type: string;
    discount_value: number;
    applicable_fee_category?: string;
    academic_year_id: number;
    reason?: string;
  }) =>
    fetchAPI<ScholarshipItem>("/scholarships", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateScholarship: (id: number, data: Partial<{ name: string; discount_type: string; discount_value: number; reason: string }>) =>
    fetchAPI<ScholarshipItem>(`/scholarships/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  approveScholarship: (id: number, status: "Approved" | "Rejected") =>
    fetchAPI<ScholarshipItem>(`/scholarships/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }),

  // Refunds & Reversals
  getRefunds: (params?: { payment_id?: number; student_id?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.payment_id) q.append("payment_id", params.payment_id.toString());
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.status) q.append("status", params.status);
    return fetchAPI<RefundItem[]>(`/refunds?${q.toString()}`);
  },
  createRefund: (data: {
    payment_id: number;
    invoice_id?: number;
    student_id: number;
    amount: number;
    reason: string;
  }) =>
    fetchAPI<RefundItem>("/refunds", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  approveRefund: (id: number, status: "Approved" | "Rejected") =>
    fetchAPI<RefundItem>(`/refunds/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }),
  processRefund: (id: number, refundReference?: string) =>
    fetchAPI<RefundItem>(`/refunds/${id}/process`, {
      method: "POST",
      body: JSON.stringify({ refund_reference: refundReference }),
    }),

  // Payment Gateway
  createGatewayOrder: (invoiceId: number, amount?: number) =>
    fetchAPI<{ order_id: string; amount: number; currency: string; key_id?: string; invoice_number: string; student_name: string }>("/payments/gateway/order", {
      method: "POST",
      body: JSON.stringify({ invoice_id: invoiceId, amount }),
    }),
  verifyGatewayPayment: (data: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    fetchAPI<{ message: string; receipt_number: string; payment_id: number }>("/payments/gateway/verify", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Finance Dashboard & Reports
  getFinanceDashboard: (academicYearId?: number) => {
    const q = new URLSearchParams();
    if (academicYearId) q.append("academic_year_id", academicYearId.toString());
    return fetchAPI<FinanceDashboardData>(`/finance/dashboard?${q.toString()}`);
  },
  getCollectionsReport: (params?: { start_date?: string; end_date?: string; class_id?: number; academic_year_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.start_date) q.append("start_date", params.start_date);
    if (params?.end_date) q.append("end_date", params.end_date);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    return fetchAPI<CollectionsReportData>(`/finance/reports/collections?${q.toString()}`);
  },
  getOutstandingReport: (params?: { class_id?: number; academic_year_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.academic_year_id) q.append("academic_year_id", params.academic_year_id.toString());
    return fetchAPI<OutstandingReportData>(`/finance/reports/outstanding?${q.toString()}`);
  },
  getReconciliationReport: (params?: { start_date?: string; end_date?: string }) => {
    const q = new URLSearchParams();
    if (params?.start_date) q.append("start_date", params.start_date);
    if (params?.end_date) q.append("end_date", params.end_date);
    return fetchAPI<ReconciliationReportData>(`/finance/reports/reconciliation?${q.toString()}`);
  },

  // Operational Expenses & Financial Summary (Legacy/Phase 5 compatibility)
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
  // Phase 7: Notifications v2, History, Preferences & Multi-Channel
  getNotificationHistory: (params?: {
    skip?: number;
    limit?: number;
    type?: string;
    is_read?: boolean;
    priority?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.skip !== undefined) q.append("skip", params.skip.toString());
    if (params?.limit !== undefined) q.append("limit", params.limit.toString());
    if (params?.type) q.append("type", params.type);
    if (params?.is_read !== undefined) q.append("is_read", params.is_read.toString());
    if (params?.priority) q.append("priority", params.priority);
    return fetchAPI<NotificationPaginationRecord>(`/notifications/history?${q.toString()}`);
  },
  getNotificationPreferences: (userId?: number) => {
    const q = userId ? `?user_id=${userId}` : "";
    return fetchAPI<NotificationPreferenceRecord>(`/notifications/preferences${q}`);
  },
  updateNotificationPreferences: (data: Partial<NotificationPreferenceRecord>, userId?: number) => {
    const q = userId ? `?user_id=${userId}` : "";
    return fetchAPI<NotificationPreferenceRecord>(`/notifications/preferences${q}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  getDeliveryLogs: (params?: {
    channel?: string;
    status?: string;
    event_type?: string;
    skip?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.channel) q.append("channel", params.channel);
    if (params?.status) q.append("status", params.status);
    if (params?.event_type) q.append("event_type", params.event_type);
    if (params?.skip !== undefined) q.append("skip", params.skip.toString());
    if (params?.limit !== undefined) q.append("limit", params.limit.toString());
    return fetchAPI<NotificationDeliveryLogRecord[]>(`/notifications/delivery-logs?${q.toString()}`);
  },
  registerPushSubscription: (data: { endpoint: string; p256dh: string; auth: string }) => {
    return fetchAPI<PushSubscriptionRecord>("/notifications/push-subscriptions", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  getPushSubscriptions: () => {
    return fetchAPI<PushSubscriptionRecord[]>("/notifications/push-subscriptions");
  },
  deletePushSubscription: (subId: number) => {
    return fetchAPI<{ message: string }>(`/notifications/push-subscriptions/${subId}`, {
      method: "DELETE",
    });
  },
  testNotificationSend: (data: {
    channel: string;
    recipient: string;
    template_type: string;
    title?: string;
    message?: string;
  }) => {
    return fetchAPI<{
      success: boolean;
      channel: string;
      recipient: string;
      status: string;
      delivery_log_id?: number;
      message: string;
    }>("/notifications/test-send", {
      method: "POST",
      body: JSON.stringify(data),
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

  // Phase 6: Universal Dashboard & Profile
  getPortalDashboard: () => fetchAPI<any>("/portal/dashboard"),
  getPortalProfile: () => fetchAPI<any>("/portal/profile"),
  updatePortalProfile: (data: any) =>
    fetchAPI<any>("/portal/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Phase 6: Student Portal Sub-Resources
  getStudentProfile: () => fetchAPI<StudentProfileData>("/portals/student/profile"),
  updateStudentProfile: (data: Partial<StudentProfileData>) =>
    fetchAPI<StudentProfileData>("/portals/student/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  getStudentAttendance: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<PortalAttendanceDetailData>(`/portals/student/attendance?${q.toString()}`);
  },
  getStudentTimetable: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<any>(`/portals/student/timetable?${q.toString()}`);
  },
  getStudentResults: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<any>(`/portals/student/results?${q.toString()}`);
  },
  getStudentFees: (studentId?: number) => {
    const q = new URLSearchParams();
    if (studentId) q.append("student_id", studentId.toString());
    return fetchAPI<any>(`/portals/student/fees?${q.toString()}`);
  },

  // Phase 6: Parent Portal Sub-Resources & Fee Payment
  getParentProfile: () => fetchAPI<ParentProfileData>("/portals/parent/profile"),
  updateParentProfile: (data: Partial<ParentProfileData>) =>
    fetchAPI<ParentProfileData>("/portals/parent/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  getParentChildOverview: (studentId: number) =>
    fetchAPI<ChildOverviewRecordData>(`/portals/parent/child/${studentId}/overview`),
  getParentChildAttendance: (studentId: number) =>
    fetchAPI<PortalAttendanceDetailData>(`/portals/parent/child/${studentId}/attendance`),
  getParentChildTimetable: (studentId: number) =>
    fetchAPI<any>(`/portals/parent/child/${studentId}/timetable`),
  getParentChildResults: (studentId: number) =>
    fetchAPI<any>(`/portals/parent/child/${studentId}/results`),
  getParentChildFees: (studentId: number) =>
    fetchAPI<any>(`/portals/parent/child/${studentId}/fees`),
  payChildFee: (
    studentId: number,
    invoiceIdOrData: number | {
      invoice_id?: number;
      amount: number;
      payment_method?: string;
      transaction_reference?: string;
      notes?: string;
      remarks?: string;
    },
    maybeData?: {
      amount: number;
      payment_method?: string;
      transaction_reference?: string;
      notes?: string;
      remarks?: string;
    }
  ) => {
    let payload: any;
    if (typeof invoiceIdOrData === "number") {
      payload = {
        invoice_id: invoiceIdOrData,
        ...maybeData,
        notes: maybeData?.notes || maybeData?.remarks,
      };
    } else {
      payload = {
        ...invoiceIdOrData,
        notes: invoiceIdOrData.notes || invoiceIdOrData.remarks,
      };
    }
    return fetchAPI<{
      success: boolean;
      message: string;
      receipt_number: string;
      transaction_reference?: string;
      amount_paid: number;
      remaining_due: number;
      invoice_status: string;
      payment_date: string;
    }>(`/portals/parent/child/${studentId}/pay-fee`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  payStudentFee: (payload: {
    invoice_id: number;
    amount: number;
    payment_method?: string;
    transaction_reference?: string;
    notes?: string;
  }) => {
    return fetchAPI<{
      success: boolean;
      message: string;
      receipt_number: string;
      transaction_reference?: string;
      amount_paid: number;
      remaining_due: number;
      invoice_status: string;
      payment_date: string;
    }>("/portals/student/pay-fee", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // Phase 6: Teacher Workspace & Portal
  getTeacherPortalOverview: () =>
    fetchAPI<TeacherPortalOverviewData>("/portals/teacher/overview"),
  getTeacherClasses: () =>
    fetchAPI<TeacherAssignedClassData[]>("/portals/teacher/classes"),
  getTeacherSectionStudents: (classId: number, sectionId: number, search?: string) => {
    const q = new URLSearchParams();
    if (search) q.append("search", search);
    return fetchAPI<{ total: number; students: any[]; [key: string]: any }>(`/portals/teacher/classes/${classId}/sections/${sectionId}/students?${q.toString()}`);
  },
  getTeacherTimetable: () =>
    fetchAPI<any>("/portals/teacher/timetable"),
  getTeacherAttendanceTasks: () =>
    fetchAPI<any[]>("/portals/teacher/attendance-tasks"),
  getTeacherExaminationTasks: () =>
    fetchAPI<any[]>("/portals/teacher/examination-tasks"),

  // Phase 6: Messaging & Real-Time Notifications
  getUnreadNotificationsCount: () =>
    fetchAPI<{ unread_count: number }>("/notifications/unread-count"),
  getSchoolMessages: (params?: { box?: "inbox" | "sent" | "all"; student_id?: number; category?: string }) => {
    const q = new URLSearchParams();
    if (params?.box) q.append("box", params.box);
    if (params?.student_id) q.append("student_id", params.student_id.toString());
    if (params?.category) q.append("category", params.category);
    return fetchAPI<SchoolMessageData[]>(`/messages?${q.toString()}`);
  },
  sendSchoolMessage: (data: {
    recipient_id?: number;
    receiver_id?: number;
    subject: string;
    content: string;
    student_id?: number;
    category?: string;
    priority?: string;
    parent_message_id?: number;
  }) =>
    fetchAPI<SchoolMessageData>("/messages", {
      method: "POST",
      body: JSON.stringify({
        ...data,
        receiver_id: data.receiver_id ?? data.recipient_id,
        recipient_id: data.recipient_id ?? data.receiver_id,
      }),
    }),
  markSchoolMessageRead: (id: number) =>
    fetchAPI<SchoolMessageData>(`/messages/${id}/read`, {
      method: "PUT",
    }),
  getMessageRecipients: () =>
    fetchAPI<{ id: number; name: string; role: string; email: string }[]>("/messages/recipients"),

  // Phase 10.4: Monitoring & Observability
  getSystemMonitoringStatus: () =>
    fetchAPI<SystemObservabilityData>("/monitoring/system-status"),
  runDbIntegrityCheck: () =>
    fetchAPI<{ engine: string; integrity: string; is_healthy: boolean }>("/monitoring/db-integrity-check", {
      method: "POST",
    }),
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
  status: string; // Active, Inactive
  subject_name?: string;
  subject_code?: string;
  subject_type?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ClassSubjectItem {
  id: number;
  class_id: number;
  class_name: string;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  academic_year_id?: number;
  teacher_id?: number;
  teacher_name?: string;
  is_compulsory: boolean;
  status?: string;
}

export interface SubjectAllocationItem {
  id: number;
  school_id: number;
  academic_year_id: number;
  academic_year_name?: string;
  teacher_id: number;
  teacher_name: string;
  teacher_code?: string;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  class_id: number;
  class_name: string;
  section_id?: number;
  section_name?: string;
  status: string;
  created_at?: string;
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
  timetable_type?: string;
  is_published?: boolean;
  status?: string;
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
  is_published?: boolean;
}

export interface TimetableValidateResult {
  is_valid: boolean;
  conflicts: {
    conflict_type: string;
    message: string;
    severity: string;
  }[];
}

export interface TeacherWorkloadData {
  teacher_id: number;
  teacher_name: string;
  teacher_code?: string;
  assigned_subjects: string[];
  assigned_sections: string[];
  total_periods_per_week: number;
  max_weekly_load: number;
  is_overloaded: boolean;
  daily_distribution: Record<string, number>;
  daily_schedule: Record<string, {
    period_id: number;
    period_name: string;
    time: string;
    subject: string;
    class_section: string;
    room: string;
  }[]>;
  conflicts: string[];
}

export interface StudentAttendanceSheetItem {
  attendance_id?: number;
  student_id: number;
  student_code: string;
  full_name: string;
  roll_number?: number;
  status: string;
  remarks?: string;
  is_finalized?: boolean;
}

export interface StudentAttendanceSheetData {
  date: string;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  academic_year_id?: number;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count?: number;
  half_day_count?: number;
  leave_count: number;
  attendance_percentage: number;
  is_finalized?: boolean;
  records: StudentAttendanceSheetItem[];
}

export interface AttendanceCorrectionHistoryItem {
  id: number;
  attendance_id: number;
  previous_status: string;
  new_status: string;
  reason: string;
  updated_by_id?: number;
  updated_by_name?: string;
  created_at: string;
}

export interface StudentAttendanceDetailItem {
  id: number;
  school_id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  roll_number?: number;
  class_id: number;
  class_name?: string;
  section_id: number;
  section_name?: string;
  date: string;
  status: string;
  remarks?: string;
  marked_by_id?: number;
  is_finalized: boolean;
  finalized_at?: string;
  corrections: AttendanceCorrectionHistoryItem[];
}

export interface StudentAttendanceHistoryData {
  student_id: number;
  student_code: string;
  student_name: string;
  class_name: string;
  section_name?: string;
  total_days: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  half_day_count: number;
  attendance_percentage: number;
  history: {
    id: number;
    date: string;
    status: string;
    remarks?: string;
    is_finalized: boolean;
  }[];
}

export interface AttendanceAnalyticsData {
  total_enrolled: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  excused_today: number;
  half_day_today: number;
  overall_percentage: number;
  repeated_absences_count: number;
  class_breakdown: {
    class_id: number;
    class_name: string;
    total_students: number;
    present_count: number;
    absent_count: number;
    late_count: number;
    attendance_percentage: number;
  }[];
  section_breakdown: {
    section_id: number;
    section_name: string;
    class_name: string;
    total_students: number;
    present_count: number;
    absent_count: number;
    attendance_percentage: number;
  }[];
}

export interface AttendanceAlertRecord {
  id: number;
  school_id: number;
  student_id: number;
  student_code: string;
  student_name: string;
  class_name: string;
  section_name?: string;
  consecutive_absences: number;
  last_attendance_date: string;
  status: "Pending" | "Acknowledged" | "Resolved";
  notes?: string;
  acknowledged_by_name?: string;
  acknowledged_at?: string;
  resolved_by_name?: string;
  resolved_at?: string;
  created_at?: string;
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

// Phase 4 & Phase 5 Types: Examinations, Marks, Grading & Report Cards
export interface ExaminationItem {
  id: number;
  school_id: number;
  academic_year_id: number;
  name: string;
  exam_code?: string;
  exam_type: string;
  status: "Draft" | "Scheduled" | "In Progress" | "Completed" | "Results Processing" | "Published" | "Archived" | "Cancelled";
  start_date: string;
  end_date: string;
  marks_submission_deadline?: string;
  marks_published_date?: string;
  description?: string;
  cancellation_reason?: string;
  applicable_class_ids?: number[];
  is_published: boolean;
  published_at?: string;
  created_at: string;
  subject_count: number;
}

export interface ExamSubjectItem {
  id: number;
  examination_id: number;
  class_id: number;
  section_id?: number;
  subject_id: number;
  exam_date: string;
  start_time: string;
  end_time: string;
  max_marks: number;
  pass_marks: number;
  max_theory_marks?: number;
  max_practical_marks?: number;
  max_internal_marks?: number;
  is_compulsory?: boolean;
  is_graded_only?: boolean;
  contributes_to_total?: boolean;
  instructions?: string;
  room_number?: string;
  invigilator_id?: number;
  class_name?: string;
  section_name?: string;
  subject_name?: string;
  subject_code?: string;
  invigilator_name?: string;
}

export interface StudentMarkItem {
  id?: number;
  student_id: number;
  student_code: string;
  full_name: string;
  roll_number?: number;
  theory_marks?: number;
  practical_marks?: number;
  internal_marks?: number;
  marks_obtained?: number;
  is_absent: boolean;
  is_exempt?: boolean;
  status?: string;
  grade?: string;
  grade_point?: number;
  return_reason?: string;
  remarks?: string;
}

export interface ExamSubjectMarksSheetData {
  exam_subject_id: number;
  examination_id: number;
  exam_name: string;
  class_id: number;
  class_name: string;
  section_id?: number;
  section_name?: string;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  max_theory_marks?: number;
  max_practical_marks?: number;
  max_internal_marks?: number;
  max_marks: number;
  pass_marks: number;
  submission_status: string;
  records: StudentMarkItem[];
}

export interface StudentEligibilityItem {
  registration_id?: number;
  student_id: number;
  student_code: string;
  full_name: string;
  admission_number: string;
  class_id: number;
  class_name: string;
  section_id?: number;
  section_name?: string;
  roll_number?: number;
  attendance_percentage: number;
  is_eligible: boolean;
  ineligibility_reason?: string;
  is_exempt: boolean;
}

export interface ScheduleConflictCheckResult {
  has_conflict: boolean;
  conflicts: {
    conflict_type: string;
    message: string;
    details?: any;
  }[];
}

export interface GradingScaleRuleItem {
  id?: number;
  grade: string;
  min_percentage: number;
  max_percentage: number;
  grade_point: number;
  description?: string;
  is_passing: boolean;
  is_distinction: boolean;
}

export interface GradingScaleItem {
  id: number;
  school_id: number;
  name: string;
  code: string;
  scale_type: string;
  description?: string;
  is_default: boolean;
  rules: GradingScaleRuleItem[];
  created_at?: string;
}

export interface ResultCorrectionItem {
  id: number;
  school_id: number;
  examination_id: number;
  student_id: number;
  exam_subject_id: number;
  old_marks_obtained?: number;
  new_marks_obtained?: number;
  old_grade?: string;
  new_grade?: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  student_name?: string;
  subject_name?: string;
  exam_name?: string;
  review_comments?: string;
  created_at: string;
  reviewed_at?: string;
}

export interface ExaminationAnalyticsData {
  examination_id: number;
  examination_name: string;
  total_eligible_students: number;
  total_appeared_students: number;
  total_passed_students: number;
  total_failed_students: number;
  overall_pass_percentage: number;
  overall_average_percentage: number;
  highest_percentage: number;
  lowest_percentage: number;
  grade_distribution: Record<string, number>;
  subject_wise_analytics: {
    exam_subject_id: number;
    subject_id: number;
    subject_name: string;
    subject_code: string;
    class_id: number;
    class_name: string;
    total_students: number;
    passed_students: number;
    failed_students: number;
    pass_percentage: number;
    average_marks: number;
    max_marks: number;
    highest_marks: number;
    lowest_marks: number;
  }[];
  academic_support_students: {
    student_id: number;
    student_name: string;
    roll_number?: number;
    admission_number: string;
    class_name: string;
    percentage: number;
    overall_grade: string;
    failed_subjects_count: number;
  }[];
}

export interface ReportCardSubjectItem {
  subject_name: string;
  subject_code: string;
  theory_marks?: number;
  practical_marks?: number;
  internal_marks?: number;
  max_marks: number;
  pass_marks: number;
  marks_obtained?: number;
  is_absent: boolean;
  is_exempt?: boolean;
  grade: string;
  grade_point: number;
  status?: string;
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

// Phase 4 & Phase 5 Types: Fees, Invoicing & Financial Accounting
export interface FeeCategoryItem {
  id: number;
  school_id: number;
  name: string;
  code: string;
  description?: string;
  is_active: boolean;
  created_at?: string;
}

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
  section_id?: number;
  class_name?: string;
  section_name?: string;
  name: string;
  code: string;
  description?: string;
  frequency: string;
  total_amount: number;
  is_active: boolean;
  items: FeeStructureSubItem[];
  created_at: string;
}

export interface StudentFeeAssignmentItem {
  id: number;
  school_id: number;
  student_id: number;
  fee_structure_id: number;
  academic_year_id: number;
  billing_frequency: string;
  is_active: boolean;
  student_name?: string;
  student_code?: string;
  admission_number?: string;
  class_name?: string;
  section_name?: string;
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
  scholarship_amount?: number;
  late_fee: number;
  tax_amount?: number;
  total_amount: number;
  paid_amount: number;
  refunded_amount?: number;
  due_amount: number;
  status: "Draft" | "Issued" | "Unpaid" | "Partially Paid" | "Paid" | "Overdue" | "Cancelled";
  cancellation_reason?: string;
  cancelled_at?: string;
  items: InvoiceSubItem[];
  payments?: PaymentItemRecord[];
  created_at: string;
}

export interface PaymentAllocationItem {
  id: number;
  payment_id: number;
  invoice_id: number;
  invoice_number?: string;
  amount: number;
  created_at?: string;
}

export interface PaymentItemRecord {
  id: number;
  school_id: number;
  receipt_number: string;
  invoice_id?: number;
  invoice_number?: string;
  student_id: number;
  student_name?: string;
  student_code?: string;
  admission_number?: string;
  class_name?: string;
  amount: number;
  amount_paid?: number;
  refunded_amount?: number;
  payment_date: string;
  payment_method: string;
  payment_mode?: string;
  transaction_reference?: string;
  external_transaction_id?: string;
  status?: string;
  collected_by_name?: string;
  cashier_name?: string;
  notes?: string;
  remarks?: string;
  allocations?: PaymentAllocationItem[];
  created_at: string;
}

export interface ReceiptDetailItem {
  id: number;
  receipt_number: string;
  payment_id: number;
  receipt_date: string;
  total_amount: number;
  payment_method: string;
  transaction_reference?: string;
  student_name: string;
  student_code: string;
  admission_number?: string;
  class_name?: string;
  section_name?: string;
  school_name: string;
  school_address?: string;
  school_phone?: string;
  school_email?: string;
  cashier_name?: string;
  remaining_balance: number;
  allocations: {
    invoice_id: number;
    invoice_number: string;
    allocated_amount: number;
  }[];
}

export interface ScholarshipItem {
  id: number;
  school_id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  admission_number?: string;
  class_name?: string;
  name: string;
  discount_type: string;
  discount_value: number;
  applicable_fee_category?: string;
  academic_year_id: number;
  reason?: string;
  status: "Pending" | "Approved" | "Rejected";
  approved_by_id?: number;
  approved_at?: string;
  created_at: string;
}

export interface StudentFeeAdjustmentItem {
  id: number;
  student_id: number;
  invoice_id?: number;
  adjustment_type: string;
  amount: number;
  reason: string;
  created_at: string;
}

export interface RefundItem {
  id: number;
  school_id: number;
  payment_id: number;
  invoice_id?: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  admission_number?: string;
  amount: number;
  reason: string;
  status: "Pending" | "Approved" | "Processed" | "Rejected" | "Failed";
  approved_by_id?: number;
  approved_at?: string;
  processed_at?: string;
  refund_reference?: string;
  created_at: string;
}

export interface FinanceDashboardData {
  assessed_fees: number;
  collected_amount: number;
  outstanding_balance: number;
  overdue_balance: number;
  collections_today: number;
  collections_this_month: number;
  fully_paid_students_count: number;
  outstanding_students_count: number;
  overdue_invoices_count: number;
  recent_payments: PaymentItemRecord[];
  upcoming_due_dates: {
    invoice_id: number;
    invoice_number: string;
    student_name: string;
    due_date: string;
    due_amount: number;
  }[];
  collection_trends: {
    month: string;
    amount: number;
  }[];
  class_wise_collection: {
    class_name: string;
    collected: number;
    assessed: number;
  }[];
  outstanding_by_class: {
    class_name: string;
    outstanding: number;
  }[];
}

export interface StudentFeeStatementData {
  student: {
    id: number;
    name: string;
    admission_number?: string;
    class_name?: string;
    section_name?: string;
  };
  summary: {
    total_billed: number;
    total_paid: number;
    total_discount: number;
    total_late_fee: number;
    total_refunded: number;
    total_outstanding: number;
    overdue_amount: number;
    invoice_count: number;
    payment_count: number;
  };
  invoices: InvoiceItemRecord[];
  payments: PaymentItemRecord[];
  adjustments: StudentFeeAdjustmentItem[];
}

export interface CollectionsReportData {
  total_collections: number;
  payment_method_breakdown: Record<string, number>;
  daily_collections: { date: string; amount: number }[];
  class_collections: { class_name: string; amount: number }[];
  payments: PaymentItemRecord[];
}

export interface OutstandingReportData {
  total_outstanding: number;
  total_overdue: number;
  invoices_count: number;
  aging: {
    "0-30": number;
    "31-60": number;
    "61-90": number;
    "90+": number;
  };
  by_class: {
    class_name: string;
    outstanding: number;
    overdue: number;
  }[];
  invoices: InvoiceItemRecord[];
}

export interface ReconciliationReportData {
  total_recorded_payments: number;
  total_allocated_to_invoices: number;
  total_unallocated_payments: number;
  total_refunded_payments: number;
  net_collected_realized: number;
  payments_count: number;
  reconciliation_status: string;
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
  priority?: string;
  channel: string;
  link_url?: string;
  is_read: boolean;
  read_at?: string;
  delivery_status: string;
  created_at: string;
}

export interface NotificationPaginationRecord {
  total: number;
  unread_count: number;
  items: NotificationItemRecord[];
  skip: number;
  limit: number;
}

export interface NotificationPreferenceRecord {
  id: number;
  user_id: number;
  school_id: number;
  in_app_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  push_enabled: boolean;
  attendance_alerts: boolean;
  fee_reminders: boolean;
  exam_updates: boolean;
  homework_alerts: boolean;
  announcements: boolean;
  messages: boolean;
}

export interface NotificationDeliveryLogRecord {
  id: number;
  school_id: number;
  notification_id?: number;
  user_id?: number;
  channel: string;
  recipient_address?: string;
  event_type: string;
  status: string;
  attempt_count: number;
  last_attempt_at: string;
  error_message?: string;
  provider_message_id?: string;
  created_at: string;
}

export interface PushSubscriptionRecord {
  id: number;
  user_id: number;
  endpoint: string;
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

export interface StudentProfileData {
  id: number;
  student_id: string;
  admission_number: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  gender: string;
  blood_group?: string;
  category?: string;
  nationality: string;
  primary_phone?: string;
  emergency_contact?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  class_id: number;
  class_name: string;
  section_id?: number;
  section_name?: string;
  roll_number?: number;
  admission_date: string;
  academic_year: string;
  avatar_url?: string;
  medical_notes?: string;
  phone?: string;
  dob?: string;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_email?: string;
  guardians: {
    id: number;
    name: string;
    relationship: string;
    phone: string;
    email?: string;
    is_primary: boolean;
  }[];
}

export interface ParentProfileData {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  name?: string;
  relationship_type: string;
  relationship?: string;
  phone: string;
  alternate_phone?: string;
  email?: string;
  occupation?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  emergency_contact?: string;
  linked_children: ChildSummaryRecord[];
}

export interface PortalAttendanceDetailData {
  student_id: number;
  student_name: string;
  attendance_percentage: number;
  total_working_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  half_days: number;
  excused_days: number;
  daily_records: {
    id: number;
    date: string;
    status: string;
    remarks?: string;
    is_finalized: boolean;
    recorded_by_name?: string;
  }[];
  records?: {
    id: number;
    date: string;
    status: string;
    remarks?: string;
    is_finalized?: boolean;
    recorded_by_name?: string;
  }[];
  summary?: {
    attendance_percentage: number;
    total_working_days: number;
    present_days: number;
    absent_days: number;
    late_days: number;
    half_days: number;
    excused_days: number;
  };
}

export interface TeacherAssignedClassData {
  class_id: number;
  class_name: string;
  section_id?: number;
  section_name?: string;
  subject_id?: number;
  subject_name?: string;
  subject_code?: string;
  is_class_teacher: boolean;
  student_count: number;
  room_number?: string;
}

export interface TeacherPortalOverviewData {
  teacher: {
    id: number;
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
    specialization?: string;
    subject_specialization?: string;
    avatar_url?: string;
    class_teacher_of?: string;
    emergency_contact?: string;
    joining_date?: string;
  };
  profile?: {
    id: number;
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
    specialization?: string;
    subject_specialization?: string;
    avatar_url?: string;
    class_teacher_of?: string;
    emergency_contact?: string;
    joining_date?: string;
  };
  assigned_classes: TeacherAssignedClassData[];
  today_timetable: {
    id: number;
    day_of_week: string;
    period_number: number;
    period_name: string;
    start_time: string;
    end_time: string;
    is_break: boolean;
    class_name: string;
    section_name: string;
    subject_name: string;
    room_number?: string;
  }[];
  today_schedule?: any[];
  weekly_timetable: {
    id: number;
    day_of_week: string;
    period_number: number;
    period_name: string;
    start_time: string;
    end_time: string;
    is_break: boolean;
    class_name: string;
    section_name: string;
    subject_name: string;
    room_number?: string;
  }[];
  weekly_schedule?: any[];
  pending_attendance_sections: {
    class_id: number;
    class_name: string;
    section_id: number;
    section_name: string;
    date: string;
    status: string;
    recorded_count: number;
  }[];
  pending_attendance_tasks?: any[];
  examination_tasks: {
    exam_subject_id: number;
    examination_name: string;
    class_name: string;
    subject_name: string;
    exam_date: string;
    total_students: number;
    entered_marks: number;
    status: string;
    deadline: string;
    [key: string]: any;
  }[];
  pending_marks_submissions?: any[];
  total_weekly_periods: number;
  recent_announcements: AnnouncementItemRecord[];
  unread_notifications_count: number;
}

export interface SchoolMessageData {
  id: number;
  school_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  recipient_id: number;
  recipient_name: string;
  student_id?: number;
  student_name?: string;
  subject: string;
  content: string;
  category: string;
  priority?: "Normal" | "High" | "Urgent" | string;
  is_read: boolean;
  read_at?: string;
  parent_message_id?: number;
  created_at: string;
}

// ==============================================================================
// PHASE 8: TRANSPORT, LIBRARY, HOSTEL & INVENTORY TYPES & APIS
// ==============================================================================

// TRANSPORT TYPES
export interface VehicleData {
  id: number;
  school_id: number;
  registration_number: string;
  vehicle_type: string;
  make_model: string;
  seating_capacity: number;
  photo_url?: string;
  insurance_expiry_date?: string;
  fitness_expiry_date?: string;
  pollution_expiry_date?: string;
  permit_expiry_date?: string;
  status: string;
  driver_id?: number;
  attendant_id?: number;
  route_id?: number;
  driver_name?: string;
  driver_phone?: string;
  attendant_name?: string;
  route_name?: string;
  allocated_count: number;
  available_seats: number;
  created_at: string;
}

export interface DriverData {
  id: number;
  school_id: number;
  name: string;
  phone: string;
  address?: string;
  license_number: string;
  license_expiry_date: string;
  emergency_contact?: string;
  status: string;
  assigned_vehicle_reg?: string;
  created_at: string;
}

export interface AttendantData {
  id: number;
  school_id: number;
  name: string;
  phone: string;
  address?: string;
  emergency_contact?: string;
  status: string;
  assigned_vehicle_reg?: string;
  created_at: string;
}

export interface TransportStopData {
  id: number;
  route_id: number;
  stop_name: string;
  address?: string;
  pickup_time?: string;
  drop_time?: string;
  stop_order: number;
  fare: number;
}

export interface TransportRouteData {
  id: number;
  school_id: number;
  route_name: string;
  route_code: string;
  start_point: string;
  destination: string;
  distance_km: number;
  status: string;
  vehicle_id?: number;
  driver_id?: number;
  attendant_id?: number;
  vehicle_reg?: string;
  driver_name?: string;
  attendant_name?: string;
  allocated_count: number;
  stops: TransportStopData[];
  created_at: string;
}

export interface TransportAllocationData {
  id: number;
  school_id: number;
  student_id: number;
  student_name?: string;
  student_admission_number?: string;
  class_name?: string;
  section_name?: string;
  route_id: number;
  route_name?: string;
  route_code?: string;
  vehicle_number?: string;
  pickup_stop_id?: number;
  pickup_stop_name?: string;
  pickup_time?: string;
  drop_stop_id?: number;
  drop_stop_name?: string;
  drop_time?: string;
  start_date: string;
  fee_amount: number;
  status: string;
  created_at: string;
}

export interface TransportAttendanceData {
  id: number;
  student_id: number;
  student_name?: string;
  route_id: number;
  route_name?: string;
  vehicle_id?: number;
  date: string;
  pickup_status: string;
  pickup_time?: string;
  drop_status: string;
  drop_time?: string;
  remarks?: string;
}

export interface VehicleLocationData {
  id: number;
  vehicle_id: number;
  vehicle_reg?: string;
  route_name?: string;
  driver_name?: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
  is_simulated: boolean;
}

export interface TransportDashboardData {
  total_vehicles: number;
  active_vehicles: number;
  in_maintenance: number;
  total_routes: number;
  total_drivers: number;
  total_attendants: number;
  total_allocated_students: number;
  total_capacity: number;
  occupancy_rate: number;
  today_attendance_present: number;
  today_attendance_absent: number;
}

// LIBRARY TYPES
export interface BookCopyData {
  id: number;
  school_id: number;
  book_id: number;
  accession_number: string;
  copy_number: number;
  status: string;
  condition: string;
  barcode?: string;
  created_at: string;
}

export interface BookData {
  id: number;
  school_id: number;
  title: string;
  isbn?: string;
  author: string;
  publisher?: string;
  edition?: string;
  category: string;
  language: string;
  publication_year?: number;
  description?: string;
  cover_image_url?: string;
  shelf_location?: string;
  total_copies: number;
  available_copies: number;
  status: string;
  copies?: BookCopyData[];
  created_at: string;
}

export interface BookIssueData {
  id: number;
  school_id: number;
  book_id: number;
  book_title?: string;
  isbn?: string;
  author?: string;
  copy_id: number;
  accession_number?: string;
  student_id?: number;
  student_name?: string;
  student_admission_number?: string;
  class_name?: string;
  issue_date: string;
  due_date: string;
  return_date?: string;
  status: string;
  renewed_count: number;
  fine_amount: number;
  fine_paid: boolean;
  is_overdue?: boolean;
  overdue_days?: number;
  condition_on_issue: string;
  condition_on_return?: string;
  created_at: string;
}

export interface BookReservationData {
  id: number;
  book_id: number;
  book_title?: string;
  student_id?: number;
  student_name?: string;
  reservation_date: string;
  expiry_date?: string;
  status: string;
  priority: number;
  created_at: string;
}

export interface LibrarySettingData {
  id?: number;
  max_books_student: number;
  max_books_staff: number;
  issue_duration_days_student: number;
  issue_duration_days_staff: number;
  fine_per_day: number;
  allow_renewal: boolean;
  max_renewals: number;
}

export interface LibraryDashboardData {
  total_books: number;
  total_copies: number;
  available_copies: number;
  issued_copies: number;
  overdue_books: number;
  active_members: number;
  total_fines_collected: number;
  pending_fines: number;
}

// HOSTEL TYPES
export interface HostelBedData {
  id: number;
  school_id: number;
  room_id: number;
  bed_number: string;
  is_occupied: boolean;
  status: string;
  created_at: string;
}

export interface HostelRoomData {
  id: number;
  school_id: number;
  hostel_id: number;
  room_number: string;
  floor: number;
  room_type: string;
  capacity: number;
  available_beds: number;
  facilities?: string;
  rent_per_term: number;
  status: string;
  beds?: HostelBedData[];
  created_at: string;
}

export interface HostelData {
  id: number;
  school_id: number;
  name: string;
  type: string;
  building_name?: string;
  address?: string;
  warden_name?: string;
  warden_phone?: string;
  status: string;
  total_rooms: number;
  total_capacity?: number;
  available_beds?: number;
  occupied_beds?: number;
  rooms?: HostelRoomData[];
  created_at: string;
}

export interface HostelAllocationData {
  id: number;
  school_id: number;
  student_id: number;
  student_name?: string;
  student_admission_number?: string;
  class_name?: string;
  section_name?: string;
  hostel_id: number;
  hostel_name?: string;
  room_id: number;
  room_number?: string;
  bed_id?: number;
  bed_number?: string;
  application_date: string;
  approval_status: string;
  check_in_date: string;
  expected_checkout_date?: string;
  actual_checkout_date?: string;
  status: string;
  emergency_contact?: string;
  medical_dietary_notes?: string;
  created_at: string;
}

export interface HostelAttendanceData {
  id: number;
  student_id: number;
  student_name?: string;
  hostel_id: number;
  hostel_name?: string;
  room_id?: number;
  room_number?: string;
  date: string;
  status: string;
  remarks?: string;
  created_at: string;
}

export interface HostelOutingData {
  id: number;
  student_id: number;
  student_name?: string;
  class_name?: string;
  hostel_id: number;
  hostel_name?: string;
  outing_type: string;
  reason: string;
  departure_date: string;
  expected_return_date: string;
  actual_return_date?: string;
  parent_approved: boolean;
  warden_approved: boolean;
  status: string;
  late_return_minutes: number;
  emergency_contact?: string;
  remarks?: string;
  created_at: string;
}

export interface HostelDashboardData {
  total_hostels: number;
  total_rooms: number;
  total_beds: number;
  occupied_beds: number;
  available_beds: number;
  occupancy_rate: number;
  total_active_residents: number;
  today_present: number;
  today_absent: number;
  today_on_leave: number;
  active_outings: number;
}

// INVENTORY TYPES
export interface SupplierData {
  id: number;
  school_id: number;
  name: string;
  code: string;
  contact_person?: string;
  phone: string;
  email?: string;
  address?: string;
  tax_id?: string;
  payment_terms?: string;
  status: string;
  created_at: string;
}

export interface InventoryItemData {
  id: number;
  school_id: number;
  name: string;
  code: string;
  category: string;
  description?: string;
  unit: string;
  current_stock: number;
  minimum_stock: number;
  purchase_price: number;
  storage_location?: string;
  status: string;
  is_low_stock?: boolean;
  created_at: string;
}

export interface StockMovementData {
  id: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  category?: string;
  unit?: string;
  transaction_type: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  date: string;
  reference_number?: string;
  user_name?: string;
  location_from?: string;
  location_to?: string;
  remarks?: string;
  created_at: string;
}

export interface PurchaseOrderItemData {
  id: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  unit?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  received_quantity: number;
}

export interface PurchaseOrderData {
  id: number;
  po_number: string;
  supplier_id: number;
  supplier_name?: string;
  order_date: string;
  expected_delivery_date?: string;
  actual_delivery_date?: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: string;
  notes?: string;
  items: PurchaseOrderItemData[];
  created_at: string;
}

export interface AssetAssignmentData {
  id: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  asset_tag: string;
  assigned_to_user_id?: number;
  assigned_to_name?: string;
  department?: string;
  room_or_location?: string;
  assignment_date: string;
  return_date?: string;
  condition_on_assignment: string;
  condition_on_return?: string;
  status: string;
  notes?: string;
  created_at: string;
}

export interface InventoryDashboardData {
  total_items: number;
  total_stock_units: number;
  total_inventory_value: number;
  low_stock_items_count: number;
  total_suppliers: number;
  open_purchase_orders: number;
  total_active_assigned_assets: number;
  categories_breakdown: Record<string, number>;
}

// ==============================================================================
// PHASE 8 API CLIENT SERVICES
// ==============================================================================

export const transportApi = {
  getDashboard: () => fetchAPI<TransportDashboardData>("/transport/dashboard"),
  getVehicles: (status?: string, type?: string) => {
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    if (type) params.append("vehicle_type", type);
    const qs = params.toString();
    return fetchAPI<VehicleData[]>(`/transport/vehicles${qs ? `?${qs}` : ""}`);
  },
  createVehicle: (data: Partial<VehicleData>) =>
    fetchAPI<VehicleData>("/transport/vehicles", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateVehicle: (id: number, data: Partial<VehicleData>) =>
    fetchAPI<VehicleData>(`/transport/vehicles/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteVehicle: (id: number) =>
    fetchAPI<{ message: string }>(`/transport/vehicles/${id}`, {
      method: "DELETE",
    }),
  getDrivers: () => fetchAPI<DriverData[]>("/transport/drivers"),
  createDriver: (data: Partial<DriverData>) =>
    fetchAPI<DriverData>("/transport/drivers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getAttendants: () => fetchAPI<AttendantData[]>("/transport/attendants"),
  createAttendant: (data: Partial<AttendantData>) =>
    fetchAPI<AttendantData>("/transport/attendants", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getRoutes: () => fetchAPI<TransportRouteData[]>("/transport/routes"),
  createRoute: (data: any) =>
    fetchAPI<TransportRouteData>("/transport/routes", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateRoute: (id: number, data: any) =>
    fetchAPI<TransportRouteData>(`/transport/routes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteRoute: (id: number) =>
    fetchAPI<{ message: string }>(`/transport/routes/${id}`, {
      method: "DELETE",
    }),
  getAllocations: (routeId?: number, studentId?: number, status?: string) => {
    const params = new URLSearchParams();
    if (routeId) params.append("route_id", routeId.toString());
    if (studentId) params.append("student_id", studentId.toString());
    if (status) params.append("status", status);
    const qs = params.toString();
    return fetchAPI<TransportAllocationData[]>(`/transport/allocations${qs ? `?${qs}` : ""}`);
  },
  allocateStudent: (data: { student_id: number; route_id: number; pickup_stop_id?: number; drop_stop_id?: number; fee_amount?: number }) =>
    fetchAPI<TransportAllocationData>("/transport/allocations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  cancelAllocation: (id: number) =>
    fetchAPI<{ message: string }>(`/transport/allocations/${id}`, {
      method: "DELETE",
    }),
  getAttendance: (routeId?: number, date?: string) => {
    const params = new URLSearchParams();
    if (routeId) params.append("route_id", routeId.toString());
    if (date) params.append("attendance_date", date);
    const qs = params.toString();
    return fetchAPI<TransportAttendanceData[]>(`/transport/attendance${qs ? `?${qs}` : ""}`);
  },
  recordBulkAttendance: (data: { route_id: number; date: string; records: any[] }) =>
    fetchAPI<{ message: string }>("/transport/attendance/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getLiveLocations: () => fetchAPI<VehicleLocationData[]>("/transport/tracking/live"),
  getVehicleLocation: (vehicleId: number) => fetchAPI<VehicleLocationData>(`/transport/vehicles/${vehicleId}/location`),
  recordLocation: (data: Partial<VehicleLocationData>) =>
    fetchAPI<VehicleLocationData>("/transport/tracking/location", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

export const libraryApi = {
  getDashboard: () => fetchAPI<LibraryDashboardData>("/library/dashboard"),
  getBooks: (category?: string, search?: string) => {
    const params = new URLSearchParams();
    if (category) params.append("category", category);
    if (search) params.append("search", search);
    const qs = params.toString();
    return fetchAPI<BookData[]>(`/library/books${qs ? `?${qs}` : ""}`);
  },
  getBook: (id: number) => fetchAPI<BookData>(`/library/books/${id}`),
  createBook: (data: Partial<BookData>) =>
    fetchAPI<BookData>("/library/books", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateBook: (id: number, data: Partial<BookData>) =>
    fetchAPI<BookData>(`/library/books/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteBook: (id: number) =>
    fetchAPI<{ message: string }>(`/library/books/${id}`, {
      method: "DELETE",
    }),
  addCopy: (bookId: number, data: Partial<BookCopyData>) =>
    fetchAPI<BookCopyData>(`/library/books/${bookId}/copies`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getIssues: (status?: string, studentId?: number) => {
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    if (studentId) params.append("student_id", studentId.toString());
    const qs = params.toString();
    return fetchAPI<BookIssueData[]>(`/library/issues${qs ? `?${qs}` : ""}`);
  },
  issueBook: (data: { book_id: number; copy_id?: number; student_id?: number; user_id?: number; issue_date?: string; due_date?: string }) =>
    fetchAPI<BookIssueData>("/library/issues", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  returnBook: (issueId: number, data?: { return_date?: string; fine_amount?: number; fine_paid?: boolean; condition_on_return?: string }) =>
    fetchAPI<BookIssueData>(`/library/issues/${issueId}/return`, {
      method: "POST",
      body: JSON.stringify(data || {}),
    }),
  renewBook: (issueId: number) =>
    fetchAPI<BookIssueData>(`/library/issues/${issueId}/renew`, {
      method: "POST",
    }),
  waiveFine: (issueId: number, reason: string) =>
    fetchAPI<BookIssueData>(`/library/issues/${issueId}/waive-fine`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  getReservations: () => fetchAPI<BookReservationData[]>("/library/reservations"),
  reserveBook: (data: { book_id: number; student_id?: number; user_id?: number }) =>
    fetchAPI<BookReservationData>("/library/reservations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getSettings: () => fetchAPI<LibrarySettingData>("/library/settings"),
  updateSettings: (data: Partial<LibrarySettingData>) =>
    fetchAPI<LibrarySettingData>("/library/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
};

export const hostelApi = {
  getDashboard: () => fetchAPI<HostelDashboardData>("/hostel/dashboard"),
  getHostels: (status?: string, type?: string) => {
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    if (type) params.append("type", type);
    const qs = params.toString();
    return fetchAPI<HostelData[]>(`/hostel${qs ? `?${qs}` : ""}`);
  },
  getHostel: (id: number) => fetchAPI<HostelData>(`/hostel/${id}`),
  createHostel: (data: Partial<HostelData>) =>
    fetchAPI<HostelData>("/hostel", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateHostel: (id: number, data: Partial<HostelData>) =>
    fetchAPI<HostelData>(`/hostel/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteHostel: (id: number) =>
    fetchAPI<{ message: string }>(`/hostel/${id}`, {
      method: "DELETE",
    }),
  getRooms: (hostelId: number) => fetchAPI<HostelRoomData[]>(`/hostel/${hostelId}/rooms`),
  createRoom: (hostelId: number, data: Partial<HostelRoomData>) =>
    fetchAPI<HostelRoomData>(`/hostel/${hostelId}/rooms`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateRoom: (roomId: number, data: Partial<HostelRoomData>) =>
    fetchAPI<HostelRoomData>(`/hostel/rooms/${roomId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  addBed: (roomId: number, data: Partial<HostelBedData>) =>
    fetchAPI<HostelBedData>(`/hostel/rooms/${roomId}/beds`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getAllocations: (hostelId?: number, studentId?: number, status?: string) => {
    const params = new URLSearchParams();
    if (hostelId) params.append("hostel_id", hostelId.toString());
    if (studentId) params.append("student_id", studentId.toString());
    if (status) params.append("status", status);
    const qs = params.toString();
    return fetchAPI<HostelAllocationData[]>(`/hostel/allocations${qs ? `?${qs}` : ""}`);
  },
  allocateBed: (data: { student_id: number; hostel_id: number; room_id: number; bed_id?: number; emergency_contact?: string; medical_dietary_notes?: string }) =>
    fetchAPI<HostelAllocationData>("/hostel/allocations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  checkoutStudent: (allocationId: number, data?: { actual_checkout_date?: string; remarks?: string }) =>
    fetchAPI<HostelAllocationData>(`/hostel/allocations/${allocationId}/checkout`, {
      method: "POST",
      body: JSON.stringify(data || {}),
    }),
  getAttendance: (hostelId?: number, date?: string) => {
    const params = new URLSearchParams();
    if (hostelId) params.append("hostel_id", hostelId.toString());
    if (date) params.append("attendance_date", date);
    const qs = params.toString();
    return fetchAPI<HostelAttendanceData[]>(`/hostel/attendance${qs ? `?${qs}` : ""}`);
  },
  recordBulkAttendance: (data: { hostel_id: number; date: string; records: any[] }) =>
    fetchAPI<{ message: string }>("/hostel/attendance/bulk", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getOutings: (hostelId?: number, studentId?: number, status?: string) => {
    const params = new URLSearchParams();
    if (hostelId) params.append("hostel_id", hostelId.toString());
    if (studentId) params.append("student_id", studentId.toString());
    if (status) params.append("status", status);
    const qs = params.toString();
    return fetchAPI<HostelOutingData[]>(`/hostel/outings${qs ? `?${qs}` : ""}`);
  },
  requestOuting: (data: Partial<HostelOutingData>) =>
    fetchAPI<HostelOutingData>("/hostel/outings", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  approveOuting: (outingId: number, action: string, actualReturnDate?: string, remarks?: string) =>
    fetchAPI<HostelOutingData>(`/hostel/outings/${outingId}/approve`, {
      method: "PUT",
      body: JSON.stringify({ action, actual_return_date: actualReturnDate, remarks }),
    }),
};

export const inventoryApi = {
  getDashboard: () => fetchAPI<InventoryDashboardData>("/inventory/dashboard"),
  getSuppliers: (status?: string) => {
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    const qs = params.toString();
    return fetchAPI<SupplierData[]>(`/inventory/suppliers${qs ? `?${qs}` : ""}`);
  },
  createSupplier: (data: Partial<SupplierData>) =>
    fetchAPI<SupplierData>("/inventory/suppliers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSupplier: (id: number, data: Partial<SupplierData>) =>
    fetchAPI<SupplierData>(`/inventory/suppliers/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteSupplier: (id: number) =>
    fetchAPI<{ message: string }>(`/inventory/suppliers/${id}`, {
      method: "DELETE",
    }),
  getItems: (category?: string, lowStockOnly?: boolean, search?: string) => {
    const params = new URLSearchParams();
    if (category) params.append("category", category);
    if (lowStockOnly) params.append("low_stock_only", "true");
    if (search) params.append("search", search);
    const qs = params.toString();
    return fetchAPI<InventoryItemData[]>(`/inventory/items${qs ? `?${qs}` : ""}`);
  },
  createItem: (data: Partial<InventoryItemData>) =>
    fetchAPI<InventoryItemData>("/inventory/items", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateItem: (id: number, data: Partial<InventoryItemData>) =>
    fetchAPI<InventoryItemData>(`/inventory/items/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteItem: (id: number) =>
    fetchAPI<{ message: string }>(`/inventory/items/${id}`, {
      method: "DELETE",
    }),
  getStockMovements: (itemId?: number, transactionType?: string) => {
    const params = new URLSearchParams();
    if (itemId) params.append("item_id", itemId.toString());
    if (transactionType) params.append("transaction_type", transactionType);
    const qs = params.toString();
    return fetchAPI<StockMovementData[]>(`/inventory/stock-movements${qs ? `?${qs}` : ""}`);
  },
  recordStockMovement: (data: { item_id: number; transaction_type: string; quantity: number; reference_number?: string; location_from?: string; location_to?: string; remarks?: string }) =>
    fetchAPI<StockMovementData>("/inventory/stock-movements", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getPurchaseOrders: (supplierId?: number, status?: string) => {
    const params = new URLSearchParams();
    if (supplierId) params.append("supplier_id", supplierId.toString());
    if (status) params.append("status", status);
    const qs = params.toString();
    return fetchAPI<PurchaseOrderData[]>(`/inventory/purchase-orders${qs ? `?${qs}` : ""}`);
  },
  createPurchaseOrder: (data: { supplier_id: number; order_date?: string; expected_delivery_date?: string; notes?: string; items: { item_id: number; quantity: number; unit_price: number }[] }) =>
    fetchAPI<PurchaseOrderData>("/inventory/purchase-orders", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  receivePurchaseOrder: (poId: number, data?: { actual_delivery_date?: string; items_received?: any[]; notes?: string }) =>
    fetchAPI<PurchaseOrderData>(`/inventory/purchase-orders/${poId}/receive`, {
      method: "POST",
      body: JSON.stringify(data || {}),
    }),
  getAssets: (itemId?: number, status?: string) => {
    const params = new URLSearchParams();
    if (itemId) params.append("item_id", itemId.toString());
    if (status) params.append("status", status);
    const qs = params.toString();
    return fetchAPI<AssetAssignmentData[]>(`/inventory/assets${qs ? `?${qs}` : ""}`);
  },
  assignAsset: (data: { item_id: number; asset_tag: string; assigned_to_user_id?: number; department?: string; room_or_location?: string; condition_on_assignment?: string; notes?: string }) =>
    fetchAPI<AssetAssignmentData>("/inventory/assets", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  returnAsset: (assignmentId: number, data?: { return_date?: string; condition_on_return?: string; notes?: string }) =>
    fetchAPI<AssetAssignmentData>(`/inventory/assets/${assignmentId}/return`, {
      method: "POST",
      body: JSON.stringify(data || {}),
    }),
};

// =============================================================================
// PHASE 9: ADVANCED ANALYTICS, REPORTS & DATA EXPORTS
// =============================================================================

export interface ChartPointData {
  name: string;
  value: number;
  secondary_value?: number;
  label?: string;
}

export interface ExecutiveAnalytics {
  school_id: number;
  school_name: string;
  academic_year: string;
  generated_at: string;
  students: {
    total_enrolled: number;
    active_students: number;
    inactive_students: number;
    newly_admitted_count: number;
    by_class: ChartPointData[];
    by_gender: ChartPointData[];
    admission_funnel: ChartPointData[];
  };
  staff: {
    total_teachers: number;
    total_staff: number;
    active_staff: number;
    teacher_to_student_ratio: string;
    staff_attendance_pct: number;
  };
  attendance: {
    today_present: number;
    today_absent: number;
    today_late: number;
    today_attendance_pct: number;
    staff_attendance_pct: number;
    class_wise_attendance: ChartPointData[];
    monthly_trend: ChartPointData[];
  };
  finance: {
    currency_symbol: string;
    total_fees_assigned: number;
    total_invoices_generated: number;
    total_amount_collected: number;
    total_outstanding_balance: number;
    overdue_invoices_count: number;
    collection_percentage: number;
    category_breakdown: ChartPointData[];
    monthly_collection_trend: ChartPointData[];
    payment_method_breakdown: ChartPointData[];
  };
  academics: {
    overall_pass_percentage: number;
    average_score_pct: number;
    total_marks_recorded: number;
    grade_distribution: ChartPointData[];
    class_wise_average: ChartPointData[];
    subject_wise_performance: ChartPointData[];
    students_requiring_attention_count: number;
  };
  modules: {
    total_vehicles: number;
    active_vehicles: number;
    total_routes: number;
    transport_allocated_students: number;
    transport_total_capacity: number;
    transport_occupancy_rate: number;
    total_books: number;
    total_copies: number;
    issued_books: number;
    overdue_books: number;
    library_fines_pending: number;
    total_hostels: number;
    total_hostel_rooms: number;
    total_beds: number;
    occupied_beds: number;
    available_beds: number;
    hostel_occupancy_rate: number;
    active_outings: number;
    total_inventory_items: number;
    total_stock_units: number;
    total_inventory_valuation: number;
    low_stock_items_count: number;
    open_purchase_orders: number;
    assigned_assets_count: number;
  };
}

export interface Student360Analytics {
  student_id: number;
  student_name: string;
  admission_number: string;
  class_name?: string;
  section_name?: string;
  gender?: string;
  emergency_contact?: string;
  attendance_percentage: number;
  total_working_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  attendance_monthly_history: ChartPointData[];
  overall_percentage: number;
  total_exams_taken: number;
  exam_gpa_trend: ChartPointData[];
  recent_grades: {
    examination: string;
    subject: string;
    score: number;
    max_marks: number;
    percentage: number;
    grade: string;
  }[];
  financial_summary?: {
    total_invoiced: number;
    total_paid: number;
    total_due: number;
    status: string;
    invoice_count: number;
  };
  homework_assigned: number;
  homework_submitted: number;
  homework_submission_rate: number;
  transport_info?: {
    has_transport: boolean;
    route_name?: string;
    status?: string;
  };
  hostel_info?: {
    has_hostel: boolean;
    hostel_name?: string;
    room_number?: string;
    bed_number?: string;
    outings_count?: number;
  };
  library_info?: {
    active_borrowed_count: number;
    overdue_count: number;
  };
}

export interface AcademicReportData {
  title: string;
  generated_at: string;
  academic_year: string;
  total_students_evaluated: number;
  pass_percentage: number;
  overall_average: number;
  grade_distribution: Record<string, number>;
  class_summaries: {
    class_id: number;
    class_name: string;
    total_students: number;
    average_percentage: number;
    pass_percentage: number;
  }[];
  subject_summaries: {
    subject_id: number;
    subject_name: string;
    subject_code: string;
    average_score: number;
    pass_percentage: number;
    highest_score: number;
  }[];
  top_performers: {
    rank: number;
    student_id: number;
    student_name: string;
    admission_number: string;
    class_name: string;
    percentage: number;
    grade: string;
  }[];
  students_requiring_attention: {
    student_id: number;
    student_name: string;
    admission_number: string;
    class_name: string;
    percentage: number;
    grade: string;
  }[];
}

export interface AttendanceReportData {
  title: string;
  generated_at: string;
  start_date: string;
  end_date: string;
  overall_attendance_pct: number;
  total_present_count: number;
  total_absent_count: number;
  total_late_count: number;
  class_attendance_summary: {
    class_id: number;
    class_name: string;
    total_records: number;
    present_count: number;
    absent_count: number;
    attendance_percentage: number;
  }[];
  chronic_absentees: {
    student_id: number;
    student_name: string;
    admission_number: string;
    class_name: string;
    total_working_days: number;
    absent_days: number;
    attendance_percentage: number;
  }[];
}

export interface FinancialReportData {
  title: string;
  generated_at: string;
  currency_symbol: string;
  total_assigned: number;
  total_collected: number;
  total_outstanding: number;
  collection_rate_pct: number;
  total_refunded: number;
  category_collections: {
    category: string;
    assigned_amount: number;
    collected_amount: number;
    outstanding_amount: number;
    collection_percentage: number;
  }[];
  payment_methods: {
    method: string;
    transaction_count: number;
    total_amount: number;
    share_percentage: number;
  }[];
  class_wise_collections: {
    class_id: number;
    class_name: string;
    total_invoiced: number;
    total_collected: number;
    outstanding: number;
    collection_percentage: number;
  }[];
  overdue_invoices_aging: {
    bucket: string;
    invoice_count: number;
    total_amount: number;
  }[];
}

export interface ReportLogItem {
  id: number;
  school_id: number;
  report_type: string;
  title: string;
  export_format: string;
  parameters?: string;
  record_count: number;
  file_name?: string;
  execution_time_ms: number;
  generated_by_id?: number;
  generated_by_name?: string;
  created_at: string;
}

export interface ScheduledReportItem {
  id: number;
  school_id: number;
  title: string;
  report_type: string;
  frequency: string;
  export_format: string;
  recipient_role?: string;
  recipient_emails?: string;
  filters?: string;
  is_active: boolean;
  last_run_at?: string;
  next_run_at?: string;
  created_at: string;
}

export const reportsApi = {
  getExecutiveAnalytics: () => fetchAPI<ExecutiveAnalytics>("/reports/executive"),
  getStudent360: (studentId: number) => fetchAPI<Student360Analytics>(`/reports/student/${studentId}`),
  getAcademicReport: (params?: { class_id?: number; exam_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    if (params?.exam_id) q.append("exam_id", params.exam_id.toString());
    const qs = q.toString();
    return fetchAPI<AcademicReportData>(`/reports/academic${qs ? `?${qs}` : ""}`);
  },
  getAttendanceReport: (params?: { start_date?: string; end_date?: string; class_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.start_date) q.append("start_date", params.start_date);
    if (params?.end_date) q.append("end_date", params.end_date);
    if (params?.class_id) q.append("class_id", params.class_id.toString());
    const qs = q.toString();
    return fetchAPI<AttendanceReportData>(`/reports/attendance${qs ? `?${qs}` : ""}`);
  },
  getFinancialReport: (params?: { start_date?: string; end_date?: string }) => {
    const q = new URLSearchParams();
    if (params?.start_date) q.append("start_date", params.start_date);
    if (params?.end_date) q.append("end_date", params.end_date);
    const qs = q.toString();
    return fetchAPI<FinancialReportData>(`/reports/finance${qs ? `?${qs}` : ""}`);
  },
  getModulesSummary: () => fetchAPI<{ school_id: number; generated_at: string; modules: ExecutiveAnalytics["modules"] }>("/reports/modules"),
  getHistory: (limit: number = 50) => fetchAPI<ReportLogItem[]>(`/reports/history?limit=${limit}`),
  getScheduledReports: () => fetchAPI<ScheduledReportItem[]>("/reports/scheduled"),
  createScheduledReport: (data: Partial<ScheduledReportItem>) =>
    fetchAPI<ScheduledReportItem>("/reports/scheduled", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  toggleScheduledReport: (id: number) =>
    fetchAPI<ScheduledReportItem>(`/reports/scheduled/${id}/toggle`, {
      method: "PATCH",
    }),
  deleteScheduledReport: (id: number) =>
    fetchAPI<void>(`/reports/scheduled/${id}`, {
      method: "DELETE",
    }),
  triggerDownload: async (reportType: string, format: string = "xlsx", filters?: { class_id?: number; start_date?: string; end_date?: string }) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const q = new URLSearchParams();
    q.append("report_type", reportType);
    q.append("format", format);
    if (filters?.class_id) q.append("class_id", filters.class_id.toString());
    if (filters?.start_date) q.append("start_date", filters.start_date);
    if (filters?.end_date) q.append("end_date", filters.end_date);

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    const res = await fetch(`${baseUrl}/reports/export?${q.toString()}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error("Export download failed");
    
    // Extract filename from Content-Disposition header if available
    let filename = `${reportType}_report.${format === "excel" ? "xlsx" : format}`;
    const disposition = res.headers.get("content-disposition");
    if (disposition && disposition.includes("filename=")) {
      const match = disposition.match(/filename="?([^"]+)"?/);
      if (match && match[1]) filename = match[1];
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const monitoringApi = {
  getStatus: () => fetchAPI<SystemObservabilityData>("/monitoring/system-status"),
  runIntegrityCheck: () =>
    fetchAPI<{ engine: string; integrity: string; is_healthy: boolean }>("/monitoring/db-integrity-check", {
      method: "POST",
    }),
};

export interface SystemObservabilityData {
  service: string;
  version: string;
  environment: string;
  uptime: string;
  uptime_seconds: number;
  api_metrics: {
    total_requests: number;
    successful_requests: number;
    client_errors_4xx: number;
    server_errors_5xx: number;
    error_rate_percentage: number;
    server_error_rate_percentage: number;
    latency_ms: {
      average: number;
      min: number;
      max: number;
      p95: number;
    };
    slow_requests_count: number;
    top_endpoints: Record<string, number>;
    requests_by_status: Record<string, number>;
    recent_slow_requests: Array<{
      timestamp: string;
      request_id: string;
      method: string;
      path: string;
      status_code: number;
      duration_ms: number;
      client_ip: string;
    }>;
    recent_errors: Array<{
      timestamp: string;
      request_id: string;
      method: string;
      path: string;
      status_code: number;
      duration_ms: number;
      client_ip: string;
      error_detail?: string;
    }>;
    recent_warnings: Array<{
      timestamp: string;
      message: string;
      context?: Record<string, any>;
    }>;
  };
  database: {
    status: string;
    engine: string;
    ping_latency_ms: number;
    pool?: Record<string, any>;
  };
  storage: {
    total_files: number;
    size_mb: number;
  };
  latest_backup?: {
    filename: string;
    created_at: string;
    file_size_mb: number;
    sha256: string;
    status: string;
  };
  active_alerts: Array<{
    alert_key: string;
    severity: string;
    title: string;
    message: string;
    triggered_at: string;
    status: string;
  }>;
  alerts_count: number;
}







