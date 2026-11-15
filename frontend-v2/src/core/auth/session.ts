/**
 * MM Education Suite (MMES)
 * Centralized Token & Session Manager
 */

const TOKEN_KEY = 'mmes_access_token';
const LEGACY_TOKEN_KEY = 'school_erp_token';

let inMemoryToken: string | null = null;

export function getStoredToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  if (typeof window === 'undefined') return null;

  try {
    const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
    if (token) {
      inMemoryToken = token;
      return token;
    }
  } catch (e) {
    console.warn('[MMES Auth] Unable to read token from localStorage:', e);
  }
  return null;
}

export function setStoredToken(token: string): void {
  inMemoryToken = token;
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(LEGACY_TOKEN_KEY, token); // Keep backwards compatibility with legacy frontend
  } catch (e) {
    console.warn('[MMES Auth] Unable to persist token to localStorage:', e);
  }
}

export function clearStoredToken(): void {
  inMemoryToken = null;
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem('token');
  } catch (e) {
    console.warn('[MMES Auth] Unable to clear token from localStorage:', e);
  }
}

export function hasActiveSession(): boolean {
  return Boolean(getStoredToken());
}

