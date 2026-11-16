import { http } from '../../core/http/client';

export interface TeacherDashboardData {
  teacher: {
    id: number;
    name: string;
    email: string;
    employee_id?: string | null;
    department?: string | null;
    is_class_teacher: boolean;
    class_teacher_for?: string | null;
  };
  assigned_classes: Array<{
    class_id: number;
    class_name: string;
    section_id: number;
    section_name: string;
    subject_id: number;
    subject_name: string;
    students_count: number;
  }>;
  today_timetable: Array<{
    period_number: number;
    period_name: string;
    start_time: string;
    end_time: string;
    class_name: string;
    section_name: string;
    subject_name: string;
    room_number: string;
  }>;
  weekly_timetable: Record<
    string,
    Array<{
      period_number: number;
      class_name: string;
      section_name: string;
      subject_name: string;
      room_number: string;
      start_time: string;
      end_time: string;
    }>
  >;
  pending_attendance_sections: Array<{
    class_id: number;
    class_name: string;
    section_id: number;
    section_name: string;
  }>;
  examination_tasks: Array<{
    exam_id: number;
    exam_name: string;
    class_name: string;
    section_name: string;
    subject_name: string;
    submission_deadline?: string | null;
    is_submitted: boolean;
  }>;
  total_weekly_periods: number;
  recent_announcements: Array<{
    id: number;
    title: string;
    content: string;
    created_at: string;
  }>;
  unread_notifications_count: number;
}

export interface TeacherClass {
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  subject_id: number;
  subject_name: string;
  students_count: number;
}

export interface TeacherStudent {
  id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  roll_number?: string | null;
  gender: string;
  primary_phone?: string | null;
  attendance_percentage?: number | null;
}

export interface TeacherExamTask {
  exam_subject_id: number;
  examination_name: string;
  class_name: string;
  subject_name: string;
  exam_date: string;
  total_students: number;
  entered_marks: number;
  status: string;
  deadline?: string | null;
}

export interface HomeworkItem {
  id: number;
  class_id: number;
  section_id?: number | null;
  subject_id: number;
  title: string;
  description: string;
  due_date: string;
  assigned_date?: string;
  max_marks?: number | null;
  class_name?: string;
  subject_name?: string;
  created_at?: string;
}

export const teacherApi = {
  getDashboard: async (): Promise<TeacherDashboardData> => {
    return http.get<TeacherDashboardData>('/api/v1/portal/teacher/dashboard');
  },

  getClasses: async (): Promise<TeacherClass[]> => {
    return http.get<TeacherClass[]>('/api/v1/portal/teacher/classes');
  },

  getClassStudents: async (classId: number, sectionId: number): Promise<TeacherStudent[]> => {
    return http.get<TeacherStudent[]>(
      `/api/v1/portal/teacher/classes/${classId}/sections/${sectionId}/students`
    );
  },

  getTimetable: async () => {
    return http.get<Record<string, unknown>>('/api/v1/portal/teacher/timetable');
  },

  getAttendanceTasks: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/portal/teacher/attendance-tasks');
  },

  getExaminationTasks: async (): Promise<TeacherExamTask[]> => {
    return http.get<TeacherExamTask[]>('/api/v1/portal/teacher/examination-tasks');
  },

  getMarksSheet: async (examSubjectId: number) => {
    return http.get<Record<string, unknown>>(
      `/api/v1/examinations/subjects/${examSubjectId}/marks-sheet`
    );
  },

  saveMarks: async (
    examSubjectId: number,
    records: Array<{
      student_id: number;
      marks_obtained?: number | null;
      theory_marks?: number | null;
      practical_marks?: number | null;
      internal_marks?: number | null;
      is_absent?: boolean;
      is_exempt?: boolean;
      remarks?: string;
    }>,
    submitForReview = false
  ) => {
    return http.post(`/api/v1/examinations/subjects/${examSubjectId}/marks`, {
      records,
      submit_for_review: submitForReview,
    });
  },

  getHomework: async (params?: { class_id?: number; section_id?: number; subject_id?: number }) => {
    return http.get<HomeworkItem[]>('/api/v1/homework', params);
  },

  createHomework: async (payload: {
    class_id: number;
    section_id?: number | null;
    subject_id: number;
    title: string;
    description: string;
    due_date: string;
    assigned_date?: string;
    max_marks?: number;
  }) => {
    return http.post<HomeworkItem>('/api/v1/homework', payload);
  },

  submitAttendance: async (payload: {
    class_id: number;
    section_id: number;
    date: string;
    records: Array<{ student_id: number; status: string; remarks?: string }>;
  }) => {
    return http.post('/api/v1/attendance/students/bulk', payload);
  },

  getAnnouncements: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/announcements');
  },
};
