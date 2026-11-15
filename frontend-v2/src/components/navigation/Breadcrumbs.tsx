'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';
import { WORKSPACES } from '../../core/rbac/roles';

export function Breadcrumbs() {
  const pathname = usePathname();
  const { activeWorkspace } = useAuth();
  const currentWorkspace = WORKSPACES[activeWorkspace];

  const segments = pathname.split('/').filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-taupe select-none">
      <span className="flex items-center gap-1 text-espresso font-medium">
        <Home className="w-3.5 h-3.5 text-walnut" />
        <span>{currentWorkspace?.name || 'Workspace'}</span>
      </span>

      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        const formatted = seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');

        return (
          <React.Fragment key={seg + idx}>
            <ChevronRight className="w-3 h-3 text-taupeMuted" />
            <span className={isLast ? 'font-semibold text-espresso' : 'text-taupe'}>
              {formatted}
            </span>
          </React.Fragment>
        );
      })}
    </nav>
  );
}

