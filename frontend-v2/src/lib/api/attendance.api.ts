import { http } from '../../core/http/client';

export interface DailyAttendanceRecordItem {
  student_id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  roll_number?: string | null;
  status: 'Present' | 'Absent' | 'Late' | 'Excused' | 'Half Day';
  remarks?: string | null;
}

export interface DailyAttendanceResponse {
  date: string;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_percentage: number;
  is_finalized: boolean;
  records: DailyAttendanceRecordItem[];
}

export const attendanceApi = {
  getDailyAttendance: async (classId: number, sectionId: number, date?: string) => {
    return http.get<DailyAttendanceResponse>('/api/v1/attendance/daily', {
      class_id: classId,
      section_id: sectionId,
      date,
    });
  },

  submitBulkAttendance: async (payload: {
    class_id: number;
    section_id: number;
    date: string;
    records: Array<{ student_id: number; status: string; remarks?: string }>;
  }) => {
    return http.post('/api/v1/attendance/students/bulk', payload);
  },

  finalizeAttendance: async (payload: { class_id: number; section_id: number; date: string }) => {
    return http.post('/api/v1/attendance/finalize', payload);
  },
};

