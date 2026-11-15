import { http } from '../../core/http/client';

export interface FeeCategory {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface FeeStructure {
  id: number;
  fee_category_id: number;
  class_id?: number | null;
  academic_year_id?: number | null;
  amount: number;
  frequency: string;
  due_day?: number | null;
  is_active: boolean;
}

export interface CollectionsReport {
  start_date?: string | null;
  end_date?: string | null;
  total_collections: number;
  transaction_count: number;
  payment_method_summary: Record<string, number>;
  daily_breakdown: Array<{ date: string; amount: number; count: number }>;
}

export const financeApi = {
  getCategories: async () => {
    return http.get<FeeCategory[]>('/api/v1/fee-categories');
  },

  getStructures: async () => {
    return http.get<FeeStructure[]>('/api/v1/fee-structures');
  },

  getCollectionsReport: async (params?: { start_date?: string; end_date?: string }) => {
    return http.get<CollectionsReport>('/api/v1/finance/reports/collections', params);
  },

  getOutstandingReport: async () => {
    return http.get<Record<string, unknown>>('/api/v1/finance/reports/outstanding');
  },
};

