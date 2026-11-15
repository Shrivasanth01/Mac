import { http } from '../../core/http/client';

export interface SystemUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_superuser: boolean;
  roles: Array<{ id: number; name: string; slug: string }>;
  created_at: string;
}

export interface RolePermission {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
  role_permissions?: Array<{ permission: { id: number; name: string; slug: string } }>;
}

export interface AuditLogItem {
  id: number;
  action: string;
  details?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_id?: number | null;
  created_at: string;
}

export const systemApi = {
  getUsers: async () => {
    return http.get<SystemUser[]>('/api/v1/users');
  },

  getRoles: async () => {
    return http.get<RolePermission[]>('/api/v1/rbac/roles');
  },

  getAuditLogs: async (limit = 50) => {
    return http.get<AuditLogItem[]>('/api/v1/audit/logs', { limit });
  },

  getHealth: async () => {
    return http.get<Record<string, unknown>>('/api/v1/monitoring/health');
  },
};

