'use client';

import React from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Sparkles, Calendar, CalendarCheck, Award, Receipt, ArrowRight } from 'lucide-react';
import { formatPercent, formatCurrency } from '../../../lib/utils';

export default function StudentWorkspacePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      {/* Student Profile Card */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-walnutLight text-walnut flex items-center justify-center font-bold text-xl border border-sandstone">
            {user?.first_name?.charAt(0) || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Student Portal</span>
              <Badge variant="success" size="sm" dot>Enrolled</Badge>
            </div>
            <h1 className="text-xl font-semibold text-espresso">
              {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username || 'Student'}
            </h1>
            <div className="flex items-center gap-3 text-xs text-taupe mt-1">
              <span>Class: <strong className="text-espresso">10-A</strong></span>
              <span>•</span>
              <span>Roll No: <strong className="text-espresso">#1024</strong></span>
              <span>•</span>
              <span>Admission: <strong className="text-espresso">ADM-2024-0092</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Award className="w-4 h-4" />}>
            Download Report Card
          </Button>
        </div>
      </div>

      {/* Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Cumulative Attendance</span>
              <CalendarCheck className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatPercent(94.2)}</div>
            <div className="mt-1 text-xs text-[#225939] font-medium">Eligible for Board Examinations (Min: 75%)</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Latest CCE Grade</span>
              <Award className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">A1 (92.4%)</div>
            <div className="mt-1 text-xs text-taupe">Rank #3 in Section 10-A</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Outstanding Dues</span>
              <Receipt className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(0)}</div>
            <div className="mt-1 text-xs text-[#225939] font-medium">All fee invoices settled for Q3</div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Timetable Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s Class Schedule</CardTitle>
          <CardDescription>Wednesday, Academic Term 2026–2027</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-hairline">
            {[
              { period: 'Period 1', time: '08:30 – 09:15 AM', subject: 'Mathematics (Algebra)', teacher: 'Priya Sharma', room: 'Room 302' },
              { period: 'Period 2', time: '09:20 – 10:05 AM', subject: 'Physics (Electromagnetism)', teacher: 'Vikram Joshi', room: 'Physics Lab' },
              { period: 'Period 3', time: '10:45 – 11:30 AM', subject: 'English Literature', teacher: 'Ananya Verma', room: 'Room 302' },
              { period: 'Period 4', time: '11:35 – 12:20 PM', subject: 'Computer Science (Python)', teacher: 'Rajesh Nair', room: 'Computer Lab 2' },
            ].map(p => (
              <div key={p.period} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-espresso">{p.period}</span>
                  <span className="text-taupeMuted font-mono">{p.time}</span>
                  <span className="text-espresso font-medium">{p.subject}</span>
                </div>
                <div className="flex items-center gap-3 text-taupe">
                  <span>{p.teacher}</span>
                  <span className="text-taupeMuted font-mono">{p.room}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

