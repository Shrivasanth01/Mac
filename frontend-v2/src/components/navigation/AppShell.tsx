'use client';

import React, { useState } from 'react';
import { Topbar } from './Topbar';
import { Sidebar } from './Sidebar';
import { Breadcrumbs } from './Breadcrumbs';
import { CommandPalette } from './CommandPalette';
import { ErrorBoundary } from '../ui/ErrorBoundary';

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-900 antialiased selection:bg-[#0A192F] selection:text-white">
      {/* Top Application Bar */}
      <Topbar
        onOpenCommand={() => setIsCommandOpen(true)}
        onToggleSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
      />

      <div className="flex-1 flex w-full">
        {/* Navigation Sidebar / Rail */}
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
          mobileOpen={isMobileSidebarOpen}
          onMobileClose={() => setIsMobileSidebarOpen(false)}
        />

        {/* Main Content Workspace */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Breadcrumb / Contextual Bar */}
          <div className="px-6 py-2.5 border-b border-slate-200/70 bg-white/70 backdrop-blur-md flex items-center justify-between">
            <Breadcrumbs />
          </div>

          {/* Page Workspace View */}
          <div className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
          </div>
        </main>
      </div>

      {/* Global ⌘K Command Palette */}
      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
      />
    </div>
  );
}
