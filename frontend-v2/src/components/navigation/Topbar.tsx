'use client';

import React, { useState } from 'react';
import { useAuth } from '../../core/auth/AuthContext';
import { WORKSPACES, WorkspaceId, getAllowedWorkspaces } from '../../core/rbac/roles';
import { Search, Bell, ChevronDown, LogOut, User as UserIcon, Shield, Sparkles, ShieldCheck } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';
import { useRouter } from 'next/navigation';

export interface TopbarProps {
  onOpenCommand: () => void;
  onToggleSidebar?: () => void;
}

export function Topbar({ onOpenCommand, onToggleSidebar }: TopbarProps) {
  const { user, roles, activeWorkspace, setActiveWorkspace, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const router = useRouter();

  const currentWorkspace = WORKSPACES[activeWorkspace];

  const handleWorkspaceSwitch = (wsId: WorkspaceId) => {
    setActiveWorkspace(wsId);
    setProfileOpen(false);
    router.push(WORKSPACES[wsId].defaultRoute);
  };

  const displayName = user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username || 'Administrator';
  const roleLabel = user?.roles?.[0]?.name || (roles.includes('super_admin') ? 'Super Admin' : 'Staff');

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between transition-all shadow-xs">
      {/* Left: Mobile Toggle + Brand & Institutional Badge */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0A192F] text-white flex items-center justify-center font-bold text-xs tracking-wider shadow-sm ring-1 ring-white/20 select-none border border-[#C5A059]/40">
            MM
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm tracking-tight">M M Public School</span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#C5A059]/10 text-[#8C6D28] border border-[#C5A059]/25">
                <Sparkles className="w-2.5 h-2.5 text-[#C5A059]" />
                2026–2027
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Command Palette Trigger Button (Apple Spotlight Style) */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <button
          type="button"
          onClick={onOpenCommand}
          className="w-full flex items-center justify-between px-3.5 py-1.5 bg-slate-100/70 hover:bg-white hover:border-slate-300 border border-slate-200/90 rounded-xl text-xs text-slate-500 transition-all duration-150 shadow-2xs pressable"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Search modules, screens, and actions…</span>
          </div>
          <kbd className="inline-flex items-center gap-0.5 text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-white text-slate-600 border border-slate-200 shadow-2xs">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Workspace Indicator, Notification, and User Profile */}
      <div className="flex items-center gap-2.5">
        {/* Active Workspace Tag */}
        <div className="hidden lg:flex items-center">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0A192F] text-white shadow-xs border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {currentWorkspace?.name || 'Executive'}
          </span>
        </div>

        {/* Search button on small screens */}
        <button
          onClick={onOpenCommand}
          className="md:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open command palette"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Notifications */}
        <button
          type="button"
          className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors pressable"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C5A059] ring-2 ring-white" />
        </button>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(prev => !prev)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100/80 transition-all duration-140 pressable select-none border border-transparent hover:border-slate-200"
          >
            <div className="w-7 h-7 rounded-full bg-[#0A192F] text-[#C5A059] flex items-center justify-center font-bold text-xs ring-2 ring-[#C5A059]/30 shadow-2xs">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden xl:block text-left text-xs leading-tight">
              <div className="font-semibold text-slate-900 truncate max-w-[120px]">{displayName}</div>
              <div className="text-[10px] text-slate-500 font-medium truncate max-w-[120px]">{roleLabel}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-2xl rounded-2xl border border-slate-200 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                  <div className="font-bold text-slate-900 text-xs">{displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user?.email || user?.username}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {user?.roles?.map(r => (
                      <span
                        key={r.id}
                        className="text-[9px] px-1.5 py-0.2 rounded-md bg-[#0A192F] text-white font-mono font-medium"
                      >
                        {r.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Workspace Switcher in Dropdown */}
                {(() => {
                  const userRoles = user?.roles ? user.roles.map(r => r.slug) : [];
                  const availableWorkspaces = getAllowedWorkspaces(userRoles);
                  if (availableWorkspaces.length <= 1) return null;
                  return (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Switch Workspace
                      </div>
                      {availableWorkspaces.map(wsId => {
                        const ws = WORKSPACES[wsId];
                        const isCurrent = activeWorkspace === wsId;
                        return (
                          <button
                            key={wsId}
                            onClick={() => handleWorkspaceSwitch(wsId)}
                            className={cn(
                              'w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-lg transition-colors text-left',
                              isCurrent
                                ? 'bg-[#0A192F] text-white font-semibold'
                                : 'text-slate-700 hover:bg-slate-100'
                            )}
                          >
                            <span>{ws.name}</span>
                            {isCurrent && <span className="text-[10px] text-[#C5A059] font-medium">Active</span>}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                <div className="border-t border-slate-100 pt-1 mt-1">
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      router.push('/login');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg transition-colors font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
