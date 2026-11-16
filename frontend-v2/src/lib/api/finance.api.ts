import { http } from '../../core/http/client';

export interface FinanceDashboardData {
  total_fees_assessed: number;
  total_fees_collected: number;
  total_outstanding_balance: number;
  total_overdue_balance: number;
  payments_today: number;
  payments_this_month: number;
  fully_paid_students_count: number;
  outstanding_students_count: number;
  overdue_invoices_count: number;
  recent_payments: Array<{
    id: number;
    receipt_number: string;
    student_name: string;
    class_name: string;
    amount: number;
    payment_method: string;
    payment_date: string;
    status: string;
  }>;
  upcoming_due_invoices: Array<{
    id: number;
    invoice_number: string;
    student_name: string;
    class_name: string;
    total_amount: number;
    balance_amount: number;
    due_date: string;
    status: string;
  }>;
  class_wise_collection: Array<{
    class_name: string;
    total_assessed: number;
    total_collected: number;
    collection_percentage: number;
  }>;
  class_wise_outstanding: Array<{
    class_name: string;
    total_outstanding: number;
    students_count: number;
  }>;
  payment_method_breakdown: Array<{
    method: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
}

export interface CollectionReportData {
  start_date: string;
  end_date: string;
  total_collections: number;
  transaction_count: number;
  payment_method_summary: Array<{
    method: string;
    amount: number;
    count: number;
  }>;
  daily_breakdown: Array<{
    date: string;
    amount: number;
    count: number;
  }>;
}

export interface OutstandingReportData {
  total_outstanding: number;
  total_overdue: number;
  invoices_count: number;
  class_breakdown: Array<{
    class_name: string;
    outstanding_amount: number;
    invoices_count: number;
  }>;
  overdue_invoices: Array<{
    id: number;
    invoice_number: string;
    student_name: string;
    class_name: string;
    due_date: string;
    balance_amount: number;
    days_overdue: number;
  }>;
}

export const financeApi = {
  getDashboard: async (academicYearId?: number): Promise<FinanceDashboardData> => {
    return http.get<FinanceDashboardData>('/api/v1/finance/dashboard', academicYearId ? { academic_year_id: academicYearId } : undefined);
  },

  getInvoices: async (params?: { status?: string; student_id?: number; class_id?: number; search?: string }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/invoices', params);
  },

  getInvoiceById: async (invoiceId: number) => {
    return http.get<Record<string, unknown>>(`/api/v1/invoices/${invoiceId}`);
  },

  getPayments: async (params?: { invoice_id?: number; payment_method?: string }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/payments', params);
  },

  recordPayment: async (payload: {
    invoice_id: number;
    amount: number;
    payment_method: string;
    payment_date?: string;
    transaction_reference?: string;
    notes?: string;
  }) => {
    return http.post<Record<string, unknown>>('/api/v1/payments', payload);
  },

  getFeeStructures: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/fee-structures');
  },

  getFeeCategories: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/fee-categories');
  },

  getFeeAssignments: async (params?: { student_id?: number; class_id?: number }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/fee-assignments', params);
  },

  getExpenses: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/fees/expenses');
  },

  recordExpense: async (payload: {
    title: string;
    amount: number;
    category: string;
    expense_date: string;
    payment_mode: string;
    vendor_name?: string;
    description?: string;
  }) => {
    return http.post('/api/v1/fees/expenses', payload);
  },

  getCollectionReport: async (params?: { start_date?: string; end_date?: string }): Promise<CollectionReportData> => {
    return http.get<CollectionReportData>('/api/v1/finance/reports/collections', params);
  },

  getOutstandingReport: async (): Promise<OutstandingReportData> => {
    return http.get<OutstandingReportData>('/api/v1/finance/reports/outstanding');
  },
};
