import { http } from '../../core/http/client';
import {
  StudentProfileSummary,
  StudentAttendanceData,
  StudentTimetableData,
  StudentResultsData,
  StudentFeesData,
} from './student.api';

export interface ChildSummaryItem extends StudentProfileSummary {}

export interface ParentProfileData {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  relationship_type: string;
  phone: string;
  alternate_phone?: string | null;
  email: string;
  occupation?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  emergency_contact?: string | null;
  linked_children: ChildSummaryItem[];
}

export interface ChildDashboardData {
  student: StudentProfileSummary;
  attendance_percentage: number;
  total_present: number;
  total_working_days: number;
  pending_fee_balance: number;
  total_invoiced: number;
  total_paid: number;
  recent_homework: Array<{
    id: number;
    title: string;
    description: string;
    subject_name: string;
    class_name: string;
    due_date: string;
    assigned_date?: string;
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
}

export const parentApi = {
  getChildren: async (): Promise<ChildSummaryItem[]> => {
    return http.get<ChildSummaryItem[]>('/api/v1/portal/parent/children');
  },

  getProfile: async (): Promise<ParentProfileData> => {
    return http.get<ParentProfileData>('/api/v1/portal/parent/profile');
  },

  getChildDashboard: async (studentId: number): Promise<ChildDashboardData> => {
    return http.get<ChildDashboardData>(`/api/v1/portal/parent/children/${studentId}/dashboard`);
  },

  getChildAttendance: async (studentId: number): Promise<StudentAttendanceData> => {
    return http.get<StudentAttendanceData>(`/api/v1/portal/parent/children/${studentId}/attendance`);
  },

  getChildTimetable: async (studentId: number): Promise<StudentTimetableData> => {
    return http.get<StudentTimetableData>(`/api/v1/portal/parent/children/${studentId}/timetable`);
  },

  getChildResults: async (studentId: number): Promise<StudentResultsData> => {
    return http.get<StudentResultsData>(`/api/v1/portal/parent/children/${studentId}/results`);
  },

  getChildFees: async (studentId: number): Promise<StudentFeesData> => {
    return http.get<StudentFeesData>(`/api/v1/portal/parent/children/${studentId}/fees`);
  },

  getChildHomework: async (classId?: number, sectionId?: number) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/homework', {
      class_id: classId,
      section_id: sectionId,
    });
  },

  getAnnouncements: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/announcements');
  },
};

