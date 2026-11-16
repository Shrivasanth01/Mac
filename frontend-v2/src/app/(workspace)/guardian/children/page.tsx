'use client';

import React from 'react';
import Link from 'next/link';
import { useParent } from '../../../../core/context/ParentContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Users, GraduationCap, CalendarCheck, Award, CreditCard, CheckCircle2, ChevronRight } from 'lucide-react';

export default function GuardianChildrenPage() {
  const { children, selectedChildId, setSelectedChildId, isLoading, refreshChildren } = useParent();

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Family Roster</span>
            <Badge variant="walnut" size="sm" dot>Linked Wards</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">My Children</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Manage your registered wards, switch between children workspaces, and inspect cohort profiles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refreshChildren}
            disabled={isLoading}
          >
            Refresh Wards
          </Button>
        </div>
      </div>

      {/* Children Cards Grid */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-taupe">Loading linked children...</div>
      ) : children.length === 0 ? (
        <div className="p-12 text-center text-xs text-taupe bg-surface-white rounded-2xl border border-sandstone">
          No children currently linked to your parent account. Please contact the school admissions office.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {children.map(child => {
            const isSelected = child.id === selectedChildId;

            return (
              <Card
                key={child.id}
                className={`transition-all ${
                  isSelected
                    ? 'border-walnut ring-2 ring-walnut/20 shadow-md bg-surface-white'
                    : 'border-sandstone bg-surface-white hover:border-walnut/40'
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-walnut text-surface-white flex items-center justify-center font-bold text-lg shadow-sm">
                        {child.full_name?.charAt(0) || 'W'}
                      </div>
                      <div>
                        <CardTitle>{child.full_name}</CardTitle>
                        <CardDescription>
                          {child.class_name} — Section {child.section_name} • Roll #{child.roll_number ?? '1'}
                        </CardDescription>
                      </div>
                    </div>
                    {isSelected ? (
                      <Badge variant="success" size="sm" dot>Active View</Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedChildId(child.id)}
                      >
                        Select Ward
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 p-3 bg-surface-ground rounded-xl border border-sandstone text-xs">
                    <div>
                      <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Admission #</span>
                      <span className="font-mono text-espresso font-semibold">{child.admission_number}</span>
                    </div>
                    <div>
                      <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Student Code</span>
                      <span className="font-mono text-espresso">{child.student_id}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-hairline flex-wrap">
                    <Link
                      href="/guardian/attendance"
                      onClick={() => setSelectedChildId(child.id)}
                    >
                      <Button variant="ghost" size="sm" leftIcon={<CalendarCheck className="w-3.5 h-3.5" />}>
                        Attendance
                      </Button>
                    </Link>
                    <Link
                      href="/guardian/academics"
                      onClick={() => setSelectedChildId(child.id)}
                    >
                      <Button variant="ghost" size="sm" leftIcon={<Award className="w-3.5 h-3.5" />}>
                        Academics
                      </Button>
                    </Link>
                    <Link
                      href="/guardian/fees"
                      onClick={() => setSelectedChildId(child.id)}
                    >
                      <Button variant="ghost" size="sm" leftIcon={<CreditCard className="w-3.5 h-3.5" />}>
                        Fees
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

