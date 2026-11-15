'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authApi, CurrentUserProfile } from '../../lib/api/auth.api';
import { getStoredToken, setStoredToken, clearStoredToken, hasActiveSession } from './session';
import { WorkspaceId, getDefaultWorkspace, WORKSPACES } from '../rbac/roles';

interface AuthContextType {
  user: CurrentUserProfile | null;
  roles: string[];
  permissions: string[];
  activeWorkspace: WorkspaceId;
  setActiveWorkspace: (workspace: WorkspaceId) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (role: string) => boolean;
  hasPermission: (permission: string) => boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('admin');
  const router = useRouter();
  const pathname = usePathname();

  const roleSlugs = user?.roles ? user.roles.map(r => r.slug) : [];
  const permissionSlugs = user?.permissions || [];

  const refreshUser = useCallback(async () => {
    if (!hasActiveSession()) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const profile = await authApi.getMe();
      setUser(profile);
      const userRoles = profile.roles.map(r => r.slug);
      const defaultWs = getDefaultWorkspace(userRoles);
      setActiveWorkspace(defaultWs);
    } catch (err) {
      console.warn('[MMES AuthProvider] Session verification failed:', err);
      clearStoredToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();

    const handleUnauthorized = () => {
      clearStoredToken();
      setUser(null);
      if (pathname !== '/login') {
        router.push('/login');
      }
    };

    window.addEventListener('mmes:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('mmes:unauthorized', handleUnauthorized);
  }, [refreshUser, router, pathname]);

  const login = async (usernameOrEmail: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await authApi.login({
        username_or_email: usernameOrEmail,
        password: password,
      });

      setStoredToken(response.access_token);
      const profile = await authApi.getMe();
      setUser(profile);

      const userRoles = profile.roles.map(r => r.slug);
      const targetWorkspace = getDefaultWorkspace(userRoles);
      setActiveWorkspace(targetWorkspace);

      const redirectPath = WORKSPACES[targetWorkspace].defaultRoute;
      router.push(redirectPath);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
    router.push('/login');
  };

  const hasRole = (role: string) => roleSlugs.includes(role) || Boolean(user?.is_superuser);
  const hasPermission = (permission: string) =>
    permissionSlugs.includes(permission) || Boolean(user?.is_superuser);

  return (
    <AuthContext.Provider
      value={{
        user,
        roles: roleSlugs,
        permissions: permissionSlugs,
        activeWorkspace,
        setActiveWorkspace,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        hasRole,
        hasPermission,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

