import { http } from '../../core/http/client';

export interface LoginPayload {
  username_or_email: string;
  password: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface RoleSummary {
  id: number;
  name: string;
  slug: string;
}

export interface CurrentUserProfile {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  school_id: number;
  is_superuser: boolean;
  is_staff: boolean;
  is_verified: boolean;
  mfa_enabled: boolean;
  created_at: string;
  roles: RoleSummary[];
  permissions: string[];
}

export const authApi = {
  login: async (payload: LoginPayload): Promise<AuthTokenResponse> => {
    return http.post<AuthTokenResponse>('/api/v1/auth/login', payload, { skipAuth: true });
  },

  getMe: async (): Promise<CurrentUserProfile> => {
    return http.get<CurrentUserProfile>('/api/v1/auth/me');
  },

  changePassword: async (oldPassword: string, newPassword: string) => {
    return http.post('/api/v1/auth/change-password', {
      old_password: oldPassword,
      new_password: newPassword,
    });
  },
};

