'use client';

import React from 'react';
import { useAuth } from '../../core/auth/AuthContext';
import { WORKSPACES } from '../../core/rbac/roles';
import { NavItem } from '../ui/NavItem';
import { cn } from '../../lib/utils';
import { ChevronLeft, ChevronRight, X, ShieldCheck } from 'lucide-react';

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
    <div className="flex flex-col h-full bg-white/90 backdrop-blur-xl border-r border-slate-200/80 shadow-[4px_0_24px_rgba(15,23,42,0.02)] transition-all duration-200">
      {/* Workspace Header in Sidebar */}
      <div className="p-4 border-b border-slate-200/70 flex items-center justify-between">
        {!isCollapsed && (
          <div className="truncate">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <h2 className="text-xs font-bold text-slate-900 tracking-tight truncate">{currentConfig.name}</h2>
            </div>
            <p className="text-[10px] text-slate-500 font-medium truncate">{currentConfig.roleDescription}</p>
          </div>
        )}
        <div className="flex items-center gap-1 ml-auto">
          {/* Mobile close button */}
          <button
            onClick={onMobileClose}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Desktop collapse toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors pressable"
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
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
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
      <div className="p-3 border-t border-slate-200/70 bg-slate-50/70">
        {!isCollapsed ? (
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <div>
              <div className="font-bold text-slate-800">M M Public School</div>
              <div className="text-[9px] text-slate-400">CBSE Affiliated • v2.0</div>
            </div>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
        ) : (
          <div className="text-center text-[10px] font-bold text-slate-800">MM</div>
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
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={onMobileClose}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
