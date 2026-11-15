'use client';

import React from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Compass, ClipboardCheck, CheckSquare, Clock, BookOpen, AlertCircle } from 'lucide-react';

export default function EducatorWorkspacePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Faculty & Educator Workspace</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Hello, {user?.first_name || user?.username || 'Teacher'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Welcome to your classroom command center. Submit attendance, record CCE exam marks, and inspect assigned section timetables.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            size="md"
            leftIcon={<ClipboardCheck className="w-4 h-4" />}
          >
            Mark Daily Attendance
          </Button>
        </div>
      </div>

      {/* Classroom Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Assigned Batches</span>
              <BookOpen className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">4 Sections</div>
            <div className="mt-1 text-xs text-taupe">Class 9-A, 9-B, 10-A, 10-B (Mathematics)</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Today&apos;s Periods</span>
              <Clock className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">5 Classes</div>
            <div className="mt-1 text-xs text-[#225939] font-medium">Next: Period 3 (10:45 AM - Room 204)</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Pending Marks Entry</span>
              <CheckSquare className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">1 Assessment</div>
            <div className="mt-1 text-xs text-[#7A4D12] font-medium">Term 1 Formative Assessment Draft</div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Schedule Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s Teaching Schedule</CardTitle>
          <CardDescription>Timetable slots scheduled for your faculty profile</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-hairline">
            {[
              { period: 'Period 1', time: '08:30 – 09:15 AM', class: 'Class 10-A', subject: 'Advanced Algebra', room: 'Room 302', status: 'Completed' },
              { period: 'Period 2', time: '09:20 – 10:05 AM', class: 'Class 9-B', subject: 'Geometry Basics', room: 'Room 201', status: 'Completed' },
              { period: 'Period 3', time: '10:45 – 11:30 AM', class: 'Class 10-B', subject: 'Calculus Intro', room: 'Room 304', status: 'Upcoming' },
              { period: 'Period 4', time: '11:35 – 12:20 PM', class: 'Class 9-A', subject: 'Statistics & Probability', room: 'Room 202', status: 'Upcoming' },
            ].map(slot => (
              <div key={slot.period} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-espresso">{slot.period}</span>
                  <span className="text-taupeMuted font-mono">{slot.time}</span>
                  <Badge variant="walnut" size="sm">{slot.class}</Badge>
                  <span className="text-taupe font-medium">{slot.subject}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-taupeMuted">{slot.room}</span>
                  <Badge variant={slot.status === 'Completed' ? 'success' : 'neutral'} size="sm">
                    {slot.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

