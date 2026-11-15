import { http } from '../../core/http/client';

export interface Examination {
  id: number;
  name: string;
  exam_type: string;
  start_date: string;
  end_date: string;
  is_published: boolean;
  is_locked: boolean;
  school_id: number;
  academic_year_id?: number | null;
  description?: string | null;
}

export const examinationsApi = {
  getExaminations: async (params?: { exam_type?: string; is_published?: boolean }) => {
    return http.get<Examination[]>('/api/v1/examinations', params);
  },

  getExamination: async (id: number) => {
    return http.get<Examination>(`/api/v1/examinations/${id}`);
  },

  createExamination: async (payload: Partial<Examination>) => {
    return http.post<Examination>('/api/v1/examinations', payload);
  },

  publishExamination: async (id: number) => {
    return http.put(`/api/v1/examinations/${id}/publish`);
  },
};

