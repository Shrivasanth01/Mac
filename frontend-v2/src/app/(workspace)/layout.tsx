'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '../../core/auth/AuthContext';
import { AppShell } from '../../components/navigation/AppShell';
import { isRouteAllowedForRoles, getDefaultWorkspace, WORKSPACES, WorkspaceId } from '../../core/rbac/roles';

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading, activeWorkspace, setActiveWorkspace } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (!isLoading && isAuthenticated && user) {
      const userRoles = user.roles ? user.roles.map(r => r.slug) : [];

      // Check route authorization
      if (!isRouteAllowedForRoles(pathname, userRoles)) {
        const defaultWs = getDefaultWorkspace(userRoles);
        router.replace(WORKSPACES[defaultWs].defaultRoute);
        return;
      }

      // Synchronize active workspace with route
      let detectedWs: WorkspaceId | null = null;
      if (pathname.startsWith('/admin')) detectedWs = 'admin';
      else if (pathname.startsWith('/principal')) detectedWs = 'principal';
      else if (pathname.startsWith('/educator')) detectedWs = 'educator';
      else if (pathname.startsWith('/student')) detectedWs = 'student';
      else if (pathname.startsWith('/guardian')) detectedWs = 'guardian';
      else if (pathname.startsWith('/finance')) detectedWs = 'finance';

      if (detectedWs && detectedWs !== activeWorkspace) {
        setActiveWorkspace(detectedWs);
      }
    }
  }, [isAuthenticated, isLoading, user, pathname, router, activeWorkspace, setActiveWorkspace]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-warmIvory flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-taupe">
          <div className="w-8 h-8 rounded-full border-2 border-walnut border-t-transparent animate-spin" />
          <span className="text-xs font-medium">Verifying institutional credentials…</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <AppShell>{children}</AppShell>;
}
