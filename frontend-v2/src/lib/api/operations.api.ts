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

export const operationsApi = {
  getTransportDashboard: async () => {
    return http.get<TransportDashboard>('/api/v1/transport/dashboard');
  },
  getTransportVehicles: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/vehicles');
  },
  getTransportRoutes: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/transport/routes');
  },

  getLibraryDashboard: async () => {
    return http.get<LibraryDashboard>('/api/v1/library/dashboard');
  },
  getLibraryBooks: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/library/books');
  },
  getLibraryIssues: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/library/issues');
  },

  getHostelDashboard: async () => {
    return http.get<HostelDashboard>('/api/v1/hostel/dashboard');
  },
  getHostels: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/hostel');
  },
  getHostelOutings: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/hostel/outings');
  },

  getInventoryDashboard: async () => {
    return http.get<InventoryDashboard>('/api/v1/inventory/dashboard');
  },
  getInventoryItems: async () => {
    return http.get<Array<Record<string, unknown>>>('/api/v1/inventory/items');
  },
};

