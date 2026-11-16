'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../core/auth/AuthContext';
import { WORKSPACES, WorkspaceId } from '../../core/rbac/roles';
import { Search, ArrowRight, CornerDownLeft, Sparkles, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import * as LucideIcons from 'lucide-react';

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: 'Navigation' | 'Workspaces' | 'Quick Actions';
  icon: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const { user, roles, activeWorkspace, setActiveWorkspace, logout } = useAuth();

  // Listen for Cmd+K / Ctrl+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Build command actions based on active roles
  const commands = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];

    // 1. Navigation items from the active workspace
    const currentConfig = WORKSPACES[activeWorkspace];
    if (currentConfig) {
      for (const link of currentConfig.navLinks) {
        list.push({
          id: `nav-${link.href}`,
          title: link.title,
          subtitle: `${currentConfig.name} • ${link.category}`,
          category: 'Navigation',
          icon: link.icon,
          action: () => {
            router.push(link.href);
            onClose();
          },
        });
      }
    }

    // 2. Workspace switchers for authorized roles
    const availableWorkspaces: WorkspaceId[] = [];
    if (roles.includes('super_admin') || roles.includes('school_admin') || roles.includes('principal')) {
      availableWorkspaces.push('admin', 'principal', 'educator', 'student', 'guardian', 'finance');
    } else {
      if (roles.includes('teacher') || roles.includes('class_teacher')) availableWorkspaces.push('educator');
      if (roles.includes('student')) availableWorkspaces.push('student');
      if (roles.includes('parent')) availableWorkspaces.push('guardian');
      if (roles.includes('accountant')) availableWorkspaces.push('finance');
    }

    for (const wsId of availableWorkspaces) {
      if (wsId !== activeWorkspace) {
        const ws = WORKSPACES[wsId];
        list.push({
          id: `ws-${wsId}`,
          title: `Switch to ${ws.name}`,
          subtitle: ws.roleDescription,
          category: 'Workspaces',
          icon: 'ArrowRightLeft',
          action: () => {
            setActiveWorkspace(wsId);
            router.push(ws.defaultRoute);
            onClose();
          },
        });
      }
    }

    // 3. Quick Actions
    list.push({
      id: 'action-logout',
      title: 'Sign Out of MM Education Suite',
      subtitle: `Active user: ${user?.username || 'Current session'}`,
      category: 'Quick Actions',
      icon: 'LogOut',
      action: () => {
        logout();
        onClose();
      },
    });

    return list;
  }, [activeWorkspace, roles, router, user, setActiveWorkspace, logout, onClose]);

  // Filter commands by search query
  const filteredCommands = useMemo(() => {
    if (!query.trim()) return commands;
    const q = query.toLowerCase();
    return commands.filter(
      c => c.title.toLowerCase().includes(q) || (c.subtitle && c.subtitle.toLowerCase().includes(q))
    );
  }, [commands, query]);

  // Reset selected index on query change
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keyboard navigation within the command list
  useEffect(() => {
    if (!isOpen) return;

    const handleArrowNav = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev < filteredCommands.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : filteredCommands.length - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
        }
      }
    };

    window.addEventListener('keydown', handleArrowNav);
    return () => window.removeEventListener('keydown', handleArrowNav);
  }, [isOpen, filteredCommands, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-espresso/40 backdrop-blur-xs transition-opacity duration-200"
      />

      {/* Palette Container */}
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-2xl bg-surface-white rounded-2xl border border-sandstone shadow-command overflow-hidden z-10 flex flex-col"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-hairline bg-surface-white">
          <Search className="w-5 h-5 text-taupe shrink-0 mr-3" />
          <input
            autoFocus
            type="text"
            placeholder="Type a command, page name, or action… (Esc to exit)"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="flex-1 text-sm text-espresso placeholder:text-taupeLight/80 focus:outline-none bg-transparent"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-taupe hover:text-espresso rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono px-2 py-0.5 rounded bg-sandstoneLight/40 text-taupe border border-hairline">
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto p-2 divide-y divide-hairline">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-xs text-taupe">
              No matching pages or actions found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              const IconComp =
                (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[cmd.icon] ||
                LucideIcons.ArrowRight;

              return (
                <div
                  key={cmd.id}
                  onClick={() => cmd.action()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={cn(
                    'flex items-center justify-between px-3 py-2.5 rounded-lg text-xs cursor-pointer transition-colors duration-100',
                    isSelected ? 'bg-walnutLight text-espresso' : 'hover:bg-sandstoneLight/20 text-taupe'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors',
                        isSelected ? 'bg-walnut text-white' : 'bg-sandstoneLight/40 text-taupe'
                      )}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-espresso text-xs">{cmd.title}</div>
                      {cmd.subtitle && (
                        <div className="text-[11px] text-taupe mt-0.5">{cmd.subtitle}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-taupeMuted font-mono">
                      {cmd.category}
                    </span>
                    {isSelected && (
                      <CornerDownLeft className="w-3.5 h-3.5 text-walnut" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Palette Footer */}
        <div className="px-4 py-2.5 bg-sandstoneLight/20 border-t border-hairline flex items-center justify-between text-[11px] text-taupe select-none">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-hairline text-[10px]">↑</kbd>
              <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-hairline text-[10px]">↓</kbd> Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-hairline text-[10px]">↵</kbd> Select
            </span>
          </div>
          <div className="flex items-center gap-1 text-walnut font-medium">
            <Sparkles className="w-3.5 h-3.5" /> MM Education Suite Spotlight
          </div>
        </div>
      </div>
    </div>
  );
}
