import { http } from '../../core/http/client';

export interface AdmissionApplication {
  id: number;
  first_name: string;
  applicant_middle_name?: string | null;
  last_name: string;
  application_number: string;
  applying_for_class?: string | null;
  applying_for_class_id?: number | null;
  status: string;
  current_stage: string;
  gender: string;
  date_of_birth: string;
  parent_name: string;
  primary_phone: string;
  email?: string | null;
  address?: string | null;
  school_id: number;
  created_at: string;
}

export const admissionsApi = {
  getApplications: async (params?: { search?: string; status?: string; stage?: string }) => {
    return http.get<AdmissionApplication[]>('/api/v1/admissions', params);
  },

  getApplication: async (id: number) => {
    return http.get<AdmissionApplication>(`/api/v1/admissions/${id}`);
  },

  createApplication: async (payload: Partial<AdmissionApplication>) => {
    return http.post<AdmissionApplication>('/api/v1/admissions', payload);
  },

  updateStage: async (id: number, stage: string, notes?: string) => {
    return http.put<AdmissionApplication>(`/api/v1/admissions/${id}/stage`, { stage, notes });
  },

  updateStatus: async (id: number, status: string, notes?: string) => {
    return http.patch<AdmissionApplication>(`/api/v1/admissions/${id}/status`, { status, notes });
  },
};

