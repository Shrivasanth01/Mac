'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { teacherApi, TeacherDashboardData } from '../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import {
  Compass,
  ClipboardCheck,
  CheckSquare,
  Clock,
  BookOpen,
  AlertCircle,
  RefreshCw,
  Award,
  FileText,
  Calendar,
  ChevronRight,
  MapPin,
  Megaphone,
} from 'lucide-react';
import { formatDate } from '../../../lib/utils';

export default function EducatorDashboardPage() {
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const res = await teacherApi.getDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load teacher dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const teacher = data?.teacher;
  const assignedCount = data?.assigned_classes?.length ?? 0;
  const todayPeriods = data?.today_timetable ?? [];
  const pendingAttendance = data?.pending_attendance_sections ?? [];
  const examTasks = data?.examination_tasks ?? [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Faculty Command Desk</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Welcome, {teacher?.name || 'Educator'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            {teacher?.department ? `Department of ${teacher.department} • ` : ''}
            {teacher?.employee_id ? `ID: ${teacher.employee_id} • ` : ''}
            {teacher?.is_class_teacher && teacher.class_teacher_for
              ? `Class Teacher: ${teacher.class_teacher_for}`
              : 'Classroom Faculty'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadDashboard}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Link href="/educator/attendance">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
            >
              Mark Attendance
            </Button>
          </Link>
          <Link href="/educator/homework">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FileText className="w-3.5 h-3.5" />}
            >
              Assign Homework
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Assigned Classes</span>
              <BookOpen className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">{assignedCount}</div>
            <div className="text-xs text-taupe mt-1">Sections & subject batches</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Today&apos;s Periods</span>
              <Clock className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">{todayPeriods.length}</div>
            <div className="text-xs text-taupe mt-1">Scheduled teaching slots</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Pending Attendance</span>
              <ClipboardCheck className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">{pendingAttendance.length}</div>
            <div className="text-xs text-taupe mt-1">Sections awaiting roll call</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Grading Tasks</span>
              <Award className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">{examTasks.length}</div>
            <div className="text-xs text-taupe mt-1">Pending exam evaluations</div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Attendance Alert Callout (if any) */}
      {pendingAttendance.length > 0 && (
        <div className="bg-[#FFF8E7] border border-[#E0C688] p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-[#7A4D12] shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#5B390B]">Daily Roll Call Pending</div>
              <div className="text-xs text-[#7A4D12]">
                Attendance has not been submitted today for{' '}
                <span className="font-semibold">
                  {pendingAttendance.map(p => `${p.class_name}-${p.section_name}`).join(', ')}
                </span>
                .
              </div>
            </div>
          </div>
          <Link href="/educator/attendance">
            <Button variant="primary" size="sm">
              Mark Now
            </Button>
          </Link>
        </div>
      )}

      {/* Main Grid: Today's Timetable + Exam Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Today's Schedule */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Today&apos;s Teaching Schedule</CardTitle>
                  <CardDescription>Daily period breakdown and classroom assignments</CardDescription>
                </div>
                <Link href="/educator/schedule">
                  <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                    Full Timetable
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {todayPeriods.length === 0 ? (
                <div className="py-8 text-center text-xs text-taupe">
                  No scheduled periods assigned for today. Enjoy your preparation time!
                </div>
              ) : (
                <div className="divide-y divide-hairline">
                  {todayPeriods.map((slot, idx) => (
                    <div key={idx} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-surface-ground border border-sandstone flex items-center justify-center font-bold text-walnut tabular-nums">
                          {slot.period_number}
                        </div>
                        <div>
                          <div className="font-semibold text-espresso flex items-center gap-2">
                            <span>{slot.subject_name}</span>
                            <Badge variant="walnut" size="sm">{slot.class_name} - {slot.section_name}</Badge>
                          </div>
                          <div className="text-taupeMuted flex items-center gap-2 mt-0.5 font-mono">
                            <Clock className="w-3 h-3" />
                            <span>{slot.start_time} – {slot.end_time}</span>
                            {slot.room_number && (
                              <span className="flex items-center gap-1 font-sans text-taupe">
                                • <MapPin className="w-3 h-3" /> {slot.room_number}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge variant="neutral" size="sm">
                        {slot.period_name || `Period ${slot.period_number}`}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assigned Classes Quick Glance */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>My Teaching Sections</CardTitle>
                  <CardDescription>Batches assigned to your instructional timetable</CardDescription>
                </div>
                <Link href="/educator/classes">
                  <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                    View All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data?.assigned_classes?.slice(0, 6).map((cls, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-surface-ground rounded-xl border border-sandstone flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-espresso">{cls.class_name} — Sec {cls.section_name}</div>
                      <div className="text-taupe text-[11px] mt-0.5">{cls.subject_name}</div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-walnut tabular-nums">{cls.students_count}</span>
                      <span className="text-[10px] text-taupeMuted block">Students</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Pending Marks & School Announcements */}
        <div className="space-y-6">
          {/* Examination Tasks */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Grading Tasks</CardTitle>
                  <CardDescription>Evaluations requiring marks submission</CardDescription>
                </div>
                <Link href="/educator/marks">
                  <Button variant="ghost" size="sm">
                    Open
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {examTasks.length === 0 ? (
                <div className="py-6 text-center text-xs text-taupe">
                  All examination marks are up to date!
                </div>
              ) : (
                <div className="space-y-3">
                  {examTasks.slice(0, 4).map((task, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-surface-ground rounded-xl border border-sandstone space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-espresso">{task.class_name} • {task.subject_name}</span>
                        <Badge variant={task.is_submitted ? 'success' : 'warning'} size="sm">
                          {task.is_submitted ? 'Submitted' : 'Pending'}
                        </Badge>
                      </div>
                      <div className="text-taupe text-[11px] line-clamp-1">{task.exam_name}</div>
                      {task.submission_deadline && (
                        <div className="text-[11px] text-taupeMuted font-mono">
                          Due: {formatDate(task.submission_deadline)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent School Bulletins */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Staff Notices</CardTitle>
                  <CardDescription>Institutional announcements</CardDescription>
                </div>
                <Link href="/educator/communication">
                  <Button variant="ghost" size="sm">
                    All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {(!data?.recent_announcements || data.recent_announcements.length === 0) ? (
                <div className="py-6 text-center text-xs text-taupe">No recent bulletins.</div>
              ) : (
                <div className="divide-y divide-hairline">
                  {data.recent_announcements.slice(0, 3).map((notice) => (
                    <div key={notice.id} className="py-2.5 text-xs">
                      <div className="font-semibold text-espresso">{notice.title}</div>
                      <p className="text-taupe line-clamp-2 mt-0.5 text-[11px] leading-relaxed">
                        {notice.content}
                      </p>
                      <div className="text-taupeMuted text-[10px] font-mono mt-1">
                        {formatDate(notice.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
