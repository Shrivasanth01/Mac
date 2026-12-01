'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../../lib/utils';
import * as LucideIcons from 'lucide-react';

export interface NavItemProps {
  title: string;
  href: string;
  iconName: string;
  badge?: string;
  isCollapsed?: boolean;
  onClick?: () => void;
}

export function NavItem({
  title,
  href,
  iconName,
  badge,
  isCollapsed = false,
  onClick,
}: NavItemProps) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== '/' && href !== '/admin' && pathname.startsWith(href));

  // Dynamically resolve icon from Lucide
  const IconComponent =
    (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[iconName] ||
    LucideIcons.Circle;

  return (
    <Link
      href={href}
      onClick={onClick}
      title={isCollapsed ? title : undefined}
      className={cn(
        'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 select-none pressable',
        isActive
          ? 'bg-[#0A192F] text-white shadow-md shadow-[#0A192F]/20 ring-1 ring-white/10'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 hover:shadow-2xs',
        isCollapsed && 'justify-center px-2'
      )}
    >
      {isActive && (
        <span className="absolute left-1 top-2.5 bottom-2.5 w-1 rounded-full bg-[#C5A059]" />
      )}

      <IconComponent
        className={cn(
          'w-4 h-4 shrink-0 transition-colors',
          isActive ? 'text-[#C5A059]' : 'text-slate-400 group-hover:text-slate-700'
        )}
      />

      {!isCollapsed && (
        <span className="truncate flex-1 tracking-tight">{title}</span>
      )}

      {!isCollapsed && badge && (
        <span
          className={cn(
            'text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums',
            isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-700'
          )}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}
