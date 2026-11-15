'use client';

import React from 'react';
import Link from 'next/navigation';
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
    <a
      href={href}
      onClick={onClick}
      title={isCollapsed ? title : undefined}
      className={cn(
        'group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-140 select-none pressable',
        isActive
          ? 'bg-walnut text-white shadow-subtle'
          : 'text-taupe hover:text-espresso hover:bg-sandstoneLight/40',
        isCollapsed && 'justify-center px-2'
      )}
    >
      <IconComponent
        className={cn(
          'w-4 h-4 shrink-0 transition-colors',
          isActive ? 'text-white' : 'text-taupe group-hover:text-espresso'
        )}
      />

      {!isCollapsed && (
        <span className="truncate flex-1 tracking-tight text-xs font-semibold">{title}</span>
      )}

      {!isCollapsed && badge && (
        <span
          className={cn(
            'text-[10px] font-medium px-1.5 py-0.2 rounded-full tabular-nums',
            isActive ? 'bg-white/20 text-white' : 'bg-sandstoneLight/50 text-taupe'
          )}
        >
          {badge}
        </span>
      )}
    </a>
  );
}
