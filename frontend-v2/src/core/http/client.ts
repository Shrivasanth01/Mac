import { getStoredToken } from '../auth/session';
import { ApiError, normalizeApiError } from './errors';

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, skipAuth, headers, ...customConfig } = options;

  let url = `${BASE_URL}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null) {
        searchParams.append(key, String(val));
      }
    }
    const query = searchParams.toString();
    if (query) {
      url += (url.includes('?') ? '&' : '?') + query;
    }
  }

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const mergedHeaders = {
    ...defaultHeaders,
    ...(headers as Record<string, string>),
  };

  try {
    const response = await fetch(url, {
      headers: mergedHeaders,
      ...customConfig,
    });

    if (response.status === 401 && !skipAuth) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mmes:unauthorized'));
      }
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }

    if (response.status === 204) {
      return {} as T;
    }

    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      throw normalizeApiError({
        status: response.status,
        data: isJson ? data : { detail: data },
      });
    }

    return data as T;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export const http = {
  get: <T>(url: string, params?: RequestOptions['params'], options?: RequestOptions) =>
    apiClient<T>(url, { method: 'GET', params, ...options }),

  post: <T>(url: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(url, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      ...options,
    }),

  put: <T>(url: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(url, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
      ...options,
    }),

  patch: <T>(url: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(url, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
      ...options,
    }),

  delete: <T>(url: string, options?: RequestOptions) =>
    apiClient<T>(url, { method: 'DELETE', ...options }),
};

