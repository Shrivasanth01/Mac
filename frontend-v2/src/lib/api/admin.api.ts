import { http } from '../../core/http/client';

export interface ExecutiveReportData {
  school_id: number;
  school_name: string;
  academic_year: string;
  generated_at: string;
  students: {
    total_enrolled: number;
    active_students: number;
    inactive_students: number;
    newly_admitted_count: number;
    by_class: Array<{ name: string; value: number; secondary_value?: number | null }>;
  };
  staff: {
    total_staff: number;
    teaching_faculty: number;
    administrative_staff: number;
    support_staff: number;
    by_department: Array<{ name: string; value: number }>;
  };
  attendance: {
    overall_percentage: number;
    today_present: number;
    today_absent: number;
    today_late: number;
    trend: Array<{ date: string; rate: number }>;
  };
  finance: {
    total_billed: number;
    total_collected: number;
    total_outstanding: number;
    collection_percentage: number;
    recent_transactions_count: number;
  };
  academics: {
    active_classes_count: number;
    active_sections_count: number;
    upcoming_exams_count: number;
    published_results_count: number;
  };
  modules: Record<string, { status: string; record_count: number }>;
}

export const adminApi = {
  getExecutiveReport: async (): Promise<ExecutiveReportData> => {
    return http.get<ExecutiveReportData>('/api/v1/reports/executive');
  },

  getAuditLogs: async (limit = 20) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/audit/logs', { limit });
  },

  getSystemHealth: async () => {
    return http.get<Record<string, unknown>>('/api/v1/monitoring/health');
  },
};

