import { http } from '../../core/http/client';

export interface SchoolClass {
  id: number;
  name: string;
  code?: string | null;
  display_order?: number;
  is_active: boolean;
}

export interface ClassSection {
  id: number;
  name: string;
  class_id: number;
  room_number?: string | null;
  capacity?: number;
  is_active: boolean;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
  subject_type?: string;
  is_elective?: boolean;
}

export interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export const academicsApi = {
  getClasses: async () => {
    return http.get<SchoolClass[]>('/api/v1/classes');
  },

  getSections: async (classId?: number) => {
    return http.get<ClassSection[]>('/api/v1/sections', classId ? { class_id: classId } : undefined);
  },

  getSubjects: async () => {
    return http.get<Subject[]>('/api/v1/subjects');
  },

  getAcademicYears: async () => {
    return http.get<AcademicYear[]>('/api/v1/academic-years');
  },
};

