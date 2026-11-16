'use client';

import React from 'react';
import { ParentProvider, useParent } from '../../../core/context/ParentContext';
import { Badge } from '../../../components/ui/Badge';
import { Users, GraduationCap, ChevronDown } from 'lucide-react';

function ChildSwitcherHeader() {
  const { children, selectedChildId, setSelectedChildId, isLoading } = useParent();

  if (isLoading || children.length <= 1) return null;

  return (
    <div className="bg-surface-white p-3.5 px-5 rounded-2xl border border-sandstone shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-walnut" />
        <span className="text-xs font-semibold text-espresso">Linked Children:</span>
        <Badge variant="walnut" size="sm">{children.length} Wards</Badge>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {children.map(child => {
          const isSelected = child.id === selectedChildId;
          return (
            <button
              key={child.id}
              onClick={() => setSelectedChildId(child.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-walnut text-surface-white shadow-sm font-semibold'
                  : 'bg-surface-ground text-espresso hover:bg-sandstone/20 border border-sandstone'
              }`}
            >
              <GraduationCap className={`w-3.5 h-3.5 ${isSelected ? 'text-surface-white' : 'text-taupe'}`} />
              <span>{child.full_name}</span>
              <span className={`text-[10px] font-mono ${isSelected ? 'text-sandstoneLight' : 'text-taupeMuted'}`}>
                ({child.class_name}-{child.section_name})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function GuardianLayout({ children }: { children: React.ReactNode }) {
  return (
    <ParentProvider>
      <div>
        <ChildSwitcherHeader />
        {children}
      </div>
    </ParentProvider>
  );
}

