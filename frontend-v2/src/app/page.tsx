'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../core/auth/AuthContext';
import { WORKSPACES } from '../core/rbac/roles';

export default function RootPage() {
  const { isAuthenticated, isLoading, activeWorkspace } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        const route = WORKSPACES[activeWorkspace]?.defaultRoute || '/admin';
        router.replace(route);
      } else {
        router.replace('/login');
      }
    }
  }, [isAuthenticated, isLoading, activeWorkspace, router]);

  return (
    <div className="min-h-screen bg-warmIvory flex items-center justify-center p-4">
      <div className="flex items-center gap-3 text-taupe text-sm">
        <div className="w-5 h-5 rounded-full border-2 border-walnut border-t-transparent animate-spin" />
        <span>Loading MM Education Suite…</span>
      </div>
    </div>
  );
}

