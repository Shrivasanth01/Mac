'use client';

import React from 'react';
import { useAuth } from '../auth/AuthContext';
import { RoleSlug } from './roles';
import { ShieldAlert } from 'lucide-react';

interface RoleGuardProps {
  children: React.ReactNode;
  roles?: RoleSlug[];
  permission?: string;
  fallback?: React.ReactNode;
}

export function RoleGuard({ children, roles, permission, fallback }: RoleGuardProps) {
  const { hasRole, hasPermission, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px] text-taupe text-sm">
        <div className="animate-spin h-5 w-5 border-2 border-walnut border-t-transparent rounded-full mr-2" />
        Verifying permissions…
      </div>
    );
  }

  const roleAllowed = !roles || roles.some(r => hasRole(r));
  const permAllowed = !permission || hasPermission(permission);

  if (!roleAllowed || !permAllowed) {
    if (fallback) return <>{fallback}</>;

    return (
      <div className="p-8 max-w-md mx-auto my-12 text-center bg-surface-white rounded-xl border border-sandstone shadow-card">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-sandstoneLight flex items-center justify-center text-espresso">
          <ShieldAlert className="w-6 h-6 text-walnut" />
        </div>
        <h3 className="text-base font-semibold text-espresso mb-1">Restricted Access</h3>
        <p className="text-xs text-taupe leading-relaxed mb-4">
          You do not have the required institutional role or permission to view this section.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

