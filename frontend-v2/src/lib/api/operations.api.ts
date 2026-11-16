import { http } from '../../core/http/client';

export interface TransportDashboard {
  total_vehicles: number;
  active_vehicles: number;
  in_maintenance: number;
  total_routes: number;
  total_drivers: number;
  total_attendants: number;
  total_allocated_students: number;
  total_capacity: number;
  occupancy_rate: number;
  today_attendance_present: number;
  today_attendance_absent: number;
}

export interface LibraryDashboard {
  total_books: number;
  total_copies: number;
  available_copies: number;
  issued_copies: number;
  overdue_issues: number;
  lost_or_damaged: number;
  total_reservations: number;
  total_fines_accrued: number;
  total_fines_collected: number;
}

export interface HostelDashboard {
  total_hostels: number;
  total_rooms: number;
  total_beds: number;
  occupied_beds: number;
  available_beds: number;
  occupancy_rate: number;
  total_active_residents: number;
  today_present: number;
  today_absent: number;
  today_on_leave: number;
  active_outings: number;
}

export interface InventoryDashboard {
  total_items: number;
  total_stock_units: number;
  total_inventory_value: number;
  low_stock_items_count: number;
  total_suppliers: number;
  open_purchase_orders: number;
  total_active_assigned_assets: number;
}

export interface PurchaseOrderItem {
  id?: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  unit?: string;
  quantity: number;
  unit_price: number;
  total_price?: number;
  received_quantity?: number;
}

export interface PurchaseOrder {
  id: number;
  school_id: number;
  po_number: string;
  supplier_id: number;
  supplier_name?: string;
  order_date: string;
  expected_delivery_date?: string;
  actual_delivery_date?: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED' | string;
  notes?: string;
  items: PurchaseOrderItem[];
  created_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  address?: string;
  category?: string;
  is_active: boolean;
}

export interface StockMovement {
  id: number;
  item_id: number;
  item_name?: string;
  movement_type: 'PURCHASE' | 'USAGE' | 'DAMAGE' | 'ADJUSTMENT' | string;
  quantity: number;
  reference_id?: string;
  reason?: string;
  created_at: string;
}

export const operationsApi = {
  // Transport
  getTransportDashboard: async () => {
    return http.get<TransportDashboard>('/api/v1/transport/dashboard');
  },
  getTransportVehicles: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/vehicles');
  },
  getTransportRoutes: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/routes');
  },
  getTransportDrivers: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/drivers');
  },
  getTransportAttendants: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/attendants');
  },
  getTransportAllocations: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/allocations');
  },
  getTransportAttendance: async (dateStr?: string) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/attendance', dateStr ? { date: dateStr } : undefined);
  },
  getLiveTracking: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/tracking/live');
  },

  // Library
  getLibraryDashboard: async () => {
    return http.get<LibraryDashboard>('/api/v1/library/dashboard');
  },
  getLibraryBooks: async (params?: { category?: string; search?: string }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/library/books', params);
  },
  getLibraryIssues: async (params?: { status?: string }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/library/issues', params);
  },
  returnBook: async (issueId: number, notes?: string) => {
    return http.post<Record<string, unknown>>(`/api/v1/library/issues/${issueId}/return`, { notes });
  },
  getReservations: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/library/reservations');
  },

  // Hostel
  getHostelDashboard: async () => {
    return http.get<HostelDashboard>('/api/v1/hostel/dashboard');
  },
  getHostels: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/hostel');
  },
  getHostelRooms: async (hostelId: number) => {
    return http.get<Array<Record<string, unknown>>>(`/api/v1/hostel/${hostelId}/rooms`);
  },
  getHostelAllocations: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/hostel/allocations');
  },
  getHostelOutings: async (params?: { status?: string }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/hostel/outings', params);
  },
  approveOuting: async (outingId: number, remarks?: string) => {
    return http.put<Record<string, unknown>>(`/api/v1/hostel/outings/${outingId}/approve`, { remarks });
  },

  // Inventory & Procurement
  getInventoryDashboard: async () => {
    return http.get<InventoryDashboard>('/api/v1/inventory/dashboard');
  },
  getInventoryItems: async (params?: { category?: string; search?: string; low_stock_only?: boolean }) => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/inventory/items', params);
  },
  createInventoryItem: async (payload: {
    name: string;
    item_code: string;
    category: string;
    unit: string;
    current_stock: number;
    minimum_stock: number;
    purchase_price: number;
    location?: string;
  }) => {
    return http.post<Record<string, unknown>>('/api/v1/inventory/items', payload);
  },
  getSuppliers: async () => {
    return http.get<Supplier[]>('/api/v1/inventory/suppliers');
  },
  createSupplier: async (payload: {
    name: string;
    contact_person?: string;
    email?: string;
    phone?: string;
    address?: string;
    category?: string;
  }) => {
    return http.post<Supplier>('/api/v1/inventory/suppliers', payload);
  },
  getPurchaseOrders: async (params?: { status?: string; supplier_id?: number }) => {
    return http.get<PurchaseOrder[]>('/api/v1/inventory/purchase-orders', params);
  },
  createPurchaseOrder: async (payload: {
    supplier_id: number;
    order_date?: string;
    expected_delivery_date?: string;
    notes?: string;
    items: Array<{ item_id: number; quantity: number; unit_price: number }>;
  }) => {
    return http.post<PurchaseOrder>('/api/v1/inventory/purchase-orders', payload);
  },
  receivePurchaseOrder: async (poId: number, payload?: { actual_delivery_date?: string; notes?: string }) => {
    return http.post<PurchaseOrder>(`/api/v1/inventory/purchase-orders/${poId}/receive`, payload || {});
  },
  getStockMovements: async (params?: { item_id?: number; movement_type?: string }) => {
    return http.get<StockMovement[]>('/api/v1/inventory/stock-movements', params);
  },
  recordStockMovement: async (payload: {
    item_id: number;
    movement_type: string;
    quantity: number;
    reference_id?: string;
    reason?: string;
  }) => {
    return http.post<StockMovement>('/api/v1/inventory/stock-movements', payload);
  },
};
