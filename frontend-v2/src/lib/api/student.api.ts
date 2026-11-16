import { http } from '../../core/http/client';

export interface StudentProfileSummary {
  id: number;
  student_id: string;
  admission_number: string;
  full_name: string;
  roll_number?: number | null;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  avatar_url?: string | null;
}

export interface StudentOverviewData {
  student: StudentProfileSummary;
  attendance_percentage: number;
  total_present: number;
  total_working_days: number;
  pending_fee_balance: number;
  recent_homework: Array<{
    id: number;
    title: string;
    description: string;
    subject_name: string;
    class_name: string;
    assigned_date?: string;
    due_date: string;
    max_marks?: number;
  }>;
  upcoming_exams: Array<{
    exam_name: string;
    subject_name: string;
    subject_code?: string;
    exam_date: string;
    start_time?: string;
    end_time?: string;
    max_marks: number;
    room_number?: string;
  }>;
  published_report_cards: Array<{
    id: number;
    exam_name: string;
    percentage: number;
    overall_grade: string;
    total_marks_obtained: number;
    total_max_marks: number;
    promotion_status?: string | null;
    published_at?: string | null;
  }>;
  recent_announcements: Array<{
    id: number;
    title: string;
    content: string;
    category: string;
    priority: string;
    published_date?: string;
    created_at?: string;
  }>;
}

export interface StudentTimetableData {
  student_id: number;
  class_name: string;
  section_name: string;
  today_day: string;
  today_classes: Array<{
    id?: number;
    period_number: number;
    period_name?: string;
    start_time: string;
    end_time: string;
    subject_name: string;
    teacher_name?: string;
    room_number?: string;
  }>;
  weekly_schedule: Record<
    string,
    Array<{
      id?: number;
      period_number: number;
      period_name?: string;
      start_time: string;
      end_time: string;
      subject_name: string;
      teacher_name?: string;
      room_number?: string;
    }>
  >;
}

export interface StudentAttendanceData {
  student_id: number;
  student_name: string;
  attendance_percentage: number;
  total_working_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  half_days: number;
  excused_days: number;
  daily_records: Array<{
    id: number;
    date: string;
    status: string;
    remarks?: string | null;
  }>;
}

export interface StudentResultsData {
  student_id: number;
  student_name: string;
  published_report_cards: Array<{
    id: number;
    exam_name: string;
    percentage: number;
    overall_grade: string;
    total_marks_obtained: number;
    total_max_marks: number;
    promotion_status?: string | null;
    published_at?: string | null;
  }>;
  subject_marks: Array<{
    examination_name: string;
    subject_name: string;
    marks_obtained: number;
    max_marks: number;
    grade: string;
    remarks?: string | null;
  }>;
}

export interface StudentFeesData {
  student_id: number;
  total_invoiced: number;
  total_paid: number;
  pending_due: number;
  invoices: Array<{
    id: number;
    invoice_number: string;
    fee_structure_name: string;
    total_amount: number;
    paid_amount: number;
    balance_amount: number;
    status: string;
    due_date: string;
  }>;
  payments: Array<{
    id: number;
    receipt_number: string;
    payment_date: string;
    amount: number;
    payment_mode: string;
    transaction_reference?: string | null;
  }>;
}

export interface StudentFullProfile {
  id: number;
  student_id: string;
  admission_number: string;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  gender: string;
  blood_group?: string;
  category?: string;
  nationality?: string;
  primary_phone?: string;
  emergency_contact?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  class_id?: number;
  class_name: string;
  section_id?: number;
  section_name: string;
  roll_number?: number;
  admission_date?: string;
  academic_year?: string;
  avatar_url?: string | null;
  medical_notes?: string | null;
  guardians: Array<{
    id: number;
    full_name: string;
    relationship_type: string;
    phone: string;
    email: string;
    is_primary: boolean;
  }>;
}

export const studentApi = {
  getOverview: async (): Promise<StudentOverviewData> => {
    return http.get<StudentOverviewData>('/api/v1/portal/student/overview');
  },

  getTimetable: async (): Promise<StudentTimetableData> => {
    return http.get<StudentTimetableData>('/api/v1/portal/student/timetable');
  },

  getAttendance: async (): Promise<StudentAttendanceData> => {
    return http.get<StudentAttendanceData>('/api/v1/portal/student/attendance');
  },

  getResults: async (): Promise<StudentResultsData> => {
    return http.get<StudentResultsData>('/api/v1/portal/student/results');
  },

  getFees: async (): Promise<StudentFeesData> => {
    return http.get<StudentFeesData>('/api/v1/portal/student/fees');
  },

  getProfile: async (): Promise<StudentFullProfile> => {
    return http.get<StudentFullProfile>('/api/v1/portal/student/profile');
  },

  getHomework: async (params?: { class_id?: number; section_id?: number }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/homework', params);
  },

  submitHomework: async (payload: { homework_id: number; student_id: number; submission_text?: string; attachment_url?: string }) => {
    return http.post('/api/v1/homework/submit', payload);
  },

  getAnnouncements: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/announcements');
  },
};
