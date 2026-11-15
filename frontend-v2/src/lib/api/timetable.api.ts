import { http } from '../../core/http/client';

export interface TimetablePeriod {
  id: number;
  period_number: number;
  name: string;
  start_time: string;
  end_time: string;
  is_break: boolean;
}

export interface TimetableSlot {
  id: number;
  day_of_week: number;
  period_id: number;
  class_id: number;
  section_id: number;
  subject_id: number;
  teacher_id?: number | null;
  room_number?: string | null;
  subject_name?: string;
  teacher_name?: string;
}

export interface TimetableGridResponse {
  periods: TimetablePeriod[];
  days: string[];
  schedule: Record<string, Record<string, TimetableSlot>>;
  is_published: boolean;
}

export const timetableApi = {
  getPeriods: async () => {
    return http.get<TimetablePeriod[]>('/api/v1/timetable/periods');
  },

  getGrid: async (sectionId: number, academicYearId?: number) => {
    return http.get<TimetableGridResponse>('/api/v1/timetable/grid', {
      section_id: sectionId,
      academic_year_id: academicYearId,
    });
  },

  publish: async (academicYearId: number) => {
    return http.post('/api/v1/timetable/publish', { academic_year_id: academicYearId });
  },
};

