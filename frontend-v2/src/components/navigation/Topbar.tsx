'use client';

import React, { useState } from 'react';
import { useAuth } from '../../core/auth/AuthContext';
import { WORKSPACES, WorkspaceId, getAllowedWorkspaces } from '../../core/rbac/roles';
import { Search, Bell, ChevronDown, LogOut, User as UserIcon, Shield, Sparkles } from 'lucide-react';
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
    <header className="sticky top-0 z-30 h-14 bg-surface-white/95 backdrop-blur-md border-b border-hairline px-4 sm:px-6 flex items-center justify-between transition-all">
      {/* Left: Mobile Toggle + Brand & Workspace Title */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg text-taupe hover:text-espresso hover:bg-sandstoneLight/40 transition-colors"
            aria-label="Toggle navigation menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-espresso text-warmIvory flex items-center justify-center font-bold text-xs tracking-wider shadow-subtle select-none">
            MM
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-espresso text-sm tracking-tight">MM Education Suite</span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-sandstoneLight/40 text-taupe border border-hairline">
                2026–2027
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Command Palette Trigger Button */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <button
          type="button"
          onClick={onOpenCommand}
          className="w-full flex items-center justify-between px-3.5 py-1.5 bg-sandstoneLight/25 hover:bg-sandstoneLight/40 border border-hairline rounded-lg text-xs text-taupe transition-all duration-140 pressable"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-taupe" />
            <span>Search modules, screens, and actions…</span>
          </div>
          <kbd className="inline-flex items-center gap-0.5 text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-white text-taupe border border-hairline shadow-subtle">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Workspace Indicator, Notification, and User Profile */}
      <div className="flex items-center gap-2.5">
        {/* Active Workspace Tag */}
        <div className="hidden lg:flex items-center">
          <Badge variant="walnut" size="sm" dot>
            {currentWorkspace?.name || 'Workspace'}
          </Badge>
        </div>

        {/* Search button on small screens */}
        <button
          onClick={onOpenCommand}
          className="md:hidden p-2 rounded-lg text-taupe hover:text-espresso hover:bg-sandstoneLight/40 transition-colors"
          aria-label="Open command palette"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Notifications */}
        <button
          type="button"
          className="relative p-2 rounded-lg text-taupe hover:text-espresso hover:bg-sandstoneLight/40 transition-colors pressable"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-walnut" />
        </button>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(prev => !prev)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-sandstoneLight/40 transition-all duration-140 pressable select-none"
          >
            <div className="w-7 h-7 rounded-full bg-[#EAE2DA] text-walnut flex items-center justify-center font-semibold text-xs border border-sandstone">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden xl:block text-left text-xs leading-tight">
              <div className="font-semibold text-espresso truncate max-w-[120px]">{displayName}</div>
              <div className="text-[10px] text-taupe truncate max-w-[120px]">{roleLabel}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-taupe" />
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-64 bg-surface-white rounded-xl border border-sandstone shadow-command p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-2 border-b border-hairline mb-1">
                  <div className="font-semibold text-espresso text-xs">{displayName}</div>
                  <div className="text-[11px] text-taupe truncate">{user?.email || user?.username}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {user?.roles?.map(r => (
                      <span
                        key={r.id}
                        className="text-[9px] px-1.5 py-0.2 rounded bg-sandstoneLight/40 text-taupe border border-hairline font-mono"
                      >
                        {r.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Workspace Switcher in Dropdown (restricted to user's authorized roles) */}
                {(() => {
                  const userRoles = user?.roles ? user.roles.map(r => r.slug) : [];
                  const availableWorkspaces = getAllowedWorkspaces(userRoles);
                  if (availableWorkspaces.length <= 1) return null;
                  return (
                    <div className="py-1">
                      <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">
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
                              'w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors',
                              isCurrent
                                ? 'bg-walnutLight text-walnut font-semibold'
                                : 'text-espresso hover:bg-sandstoneLight/30'
                            )}
                          >
                            <span>{ws.name}</span>
                            {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-walnut" />}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                <div className="border-t border-hairline mt-1 pt-1">
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#7F231C] hover:bg-[#FDF0EE] flex items-center gap-2 font-medium transition-colors"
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

