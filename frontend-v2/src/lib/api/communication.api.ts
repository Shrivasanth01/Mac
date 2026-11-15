import { http } from '../../core/http/client';

export interface Announcement {
  id: number;
  title: string;
  content: string;
  target_audience: string;
  priority: string;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  school_id: number;
  created_at: string;
}

export const communicationApi = {
  getAnnouncements: async () => {
    return http.get<Announcement[]>('/api/v1/announcements');
  },

  createAnnouncement: async (payload: Partial<Announcement>) => {
    return http.post<Announcement>('/api/v1/announcements', payload);
  },

  deleteAnnouncement: async (id: number) => {
    return http.delete(`/api/v1/announcements/${id}`);
  },
};

