import { http } from '../../core/http/client';
import { ExecutiveReportData } from './admin.api';

export interface AcademicReportData {
  title: string;
  generated_at: string;
  academic_year: string;
  total_students_evaluated: number;
  pass_percentage: number;
  overall_average: number;
  grade_distribution: Record<string, number>;
  class_summaries: Array<{
    class_id: number;
    class_name: string;
    students_count: number;
    average_score: number;
    pass_percentage: number;
  }>;
  subject_summaries: Array<{
    subject_id: number;
    subject_name: string;
    average_score: number;
    highest_score: number;
  }>;
  top_performers: Array<{
    student_id: number;
    student_name: string;
    class_name: string;
    percentage: number;
    rank: number;
  }>;
  students_requiring_attention: Array<{
    student_id: number;
    student_name: string;
    class_name: string;
    percentage: number;
    weak_subjects: string[];
  }>;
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
  class_attendance_summary: Array<{
    class_name: string;
    section_name: string;
    attendance_pct: number;
    present_count: number;
    absent_count: number;
  }>;
  chronic_absentees: Array<{
    student_id: number;
    student_name: string;
    class_name: string;
    attendance_pct: number;
    absent_days: number;
  }>;
}

export const principalApi = {
  getExecutiveReport: async (): Promise<ExecutiveReportData> => {
    return http.get<ExecutiveReportData>('/api/v1/reports/executive');
  },

  getAcademicReport: async (): Promise<AcademicReportData> => {
    return http.get<AcademicReportData>('/api/v1/reports/academic');
  },

  getAttendanceReport: async (): Promise<AttendanceReportData> => {
    return http.get<AttendanceReportData>('/api/v1/reports/attendance');
  },

  getStaff: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/users');
  },

  getAdmissions: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/admissions');
  },

  getAnnouncements: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/announcements');
  },
};

