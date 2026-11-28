'use client';

import React from 'react';
import { useAuth } from '../../core/auth/AuthContext';
import { WORKSPACES } from '../../core/rbac/roles';
import { NavItem } from '../ui/NavItem';
import { cn } from '../../lib/utils';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const { activeWorkspace } = useAuth();
  const currentConfig = WORKSPACES[activeWorkspace];

  // Group nav links by category
  const categories = React.useMemo(() => {
    if (!currentConfig) return {};
    const map: Record<string, typeof currentConfig.navLinks> = {};
    for (const link of currentConfig.navLinks) {
      if (!map[link.category]) map[link.category] = [];
      map[link.category].push(link);
    }
    return map;
  }, [currentConfig]);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface-white border-r border-hairline transition-all duration-200">
      {/* Workspace Header in Sidebar */}
      <div className="p-4 border-b border-hairline flex items-center justify-between">
        {!isCollapsed && (
          <div className="truncate">
            <h2 className="text-xs font-semibold text-espresso truncate">{currentConfig.name}</h2>
            <p className="text-[10px] text-taupe truncate mt-0.5">{currentConfig.roleDescription}</p>
          </div>
        )}
        <div className="flex items-center gap-1 ml-auto">
          {/* Mobile close button */}
          <button
            onClick={onMobileClose}
            className="md:hidden p-1.5 rounded-lg text-taupe hover:text-espresso hover:bg-sandstoneLight/40"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Desktop collapse toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden md:flex p-1.5 rounded-lg text-taupe hover:text-espresso hover:bg-sandstoneLight/40 transition-colors pressable"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Nav Items List */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {Object.entries(categories).map(([cat, links]) => (
          <div key={cat} className="space-y-1">
            {!isCollapsed && (
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">
                {cat}
              </div>
            )}
            {links.map(link => (
              <NavItem
                key={link.href}
                title={link.title}
                href={link.href}
                iconName={link.icon}
                badge={link.badge}
                isCollapsed={isCollapsed}
                onClick={onMobileClose}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Footer Branding & Version */}
      <div className="p-3 border-t border-hairline bg-warmIvory/20">
        {!isCollapsed ? (
          <div className="text-[10px] text-taupe leading-relaxed">
            <div className="font-semibold text-espresso">MM Education Suite</div>
            <div className="text-taupeMuted">Everything your school needs.</div>
          </div>
        ) : (
          <div className="text-center text-[10px] font-bold text-espresso">MM</div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Rail / Sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] transition-all duration-200 z-20',
          isCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-espresso/40 backdrop-blur-xs transition-opacity"
            onClick={onMobileClose}
          />
          <div className="relative w-64 max-w-[80vw] h-full shadow-drawer z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

