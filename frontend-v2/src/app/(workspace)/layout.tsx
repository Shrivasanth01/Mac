'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../core/auth/AuthContext';
import { AppShell } from '../../components/navigation/AppShell';

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoading, router]);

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

