import { http } from '../../core/http/client';

export interface StudentRecord {
  id: number;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  admission_number: string;
  roll_number?: string | null;
  date_of_birth?: string | null;
  gender: string;
  blood_group?: string | null;
  primary_phone: string;
  emergency_contact?: string | null;
  email?: string | null;
  current_address?: string | null;
  status: string;
  school_id: number;
  created_at: string;
}

export const studentsApi = {
  getStudents: async (params?: { search?: string; status?: string; class_id?: number }) => {
    return http.get<StudentRecord[]>('/api/v1/students', params);
  },

  getStudent: async (id: number) => {
    return http.get<StudentRecord>(`/api/v1/students/${id}`);
  },

  createStudent: async (payload: Partial<StudentRecord>) => {
    return http.post<StudentRecord>('/api/v1/students', payload);
  },

  updateStudent: async (id: number, payload: Partial<StudentRecord>) => {
    return http.put<StudentRecord>(`/api/v1/students/${id}`, payload);
  },

  updateStatus: async (id: number, status: string, remarks?: string) => {
    return http.patch<StudentRecord>(`/api/v1/students/${id}/status`, { status, remarks });
  },

  getEnrollments: async (id: number) => {
    return http.get<Array<Record<string, unknown>>>(`/api/v1/students/${id}/enrollments`);
  },

  getFeeStatement: async (id: number) => {
    return http.get<Record<string, unknown>>(`/api/v1/students/${id}/fee-statement`);
  },
};

