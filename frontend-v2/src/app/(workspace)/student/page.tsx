'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { studentApi, StudentOverviewData } from '../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import {
  Sparkles,
  CalendarCheck,
  Clock,
  FileText,
  Award,
  Receipt,
  BookOpen,
  RefreshCw,
  ChevronRight,
  Megaphone,
  MapPin,
  Calendar,
} from 'lucide-react';
import { formatCurrency, formatPercent, formatDate } from '../../../lib/utils';

export default function StudentDashboardPage() {
  const [data, setData] = useState<StudentOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await studentApi.getOverview();
      setData(res);
    } catch (err) {
      console.error('Failed to load student overview:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const student = data?.student;
  const attendancePct = data?.attendance_percentage ?? 0;
  const homeworkList = data?.recent_homework ?? [];
  const upcomingExams = data?.upcoming_exams ?? [];
  const reportCards = data?.published_report_cards ?? [];
  const announcements = data?.recent_announcements ?? [];

  return (
    <div className="space-y-6">
      {/* Student Profile Card */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-walnut text-surface-white flex items-center justify-center font-bold text-xl border border-sandstone shadow-sm">
            {student?.full_name?.charAt(0) || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-walnut">My Learning Hub</span>
              <Badge variant="walnut" size="sm" dot>Enrolled</Badge>
            </div>
            <h1 className="text-2xl font-semibold text-espresso tracking-tight">
              {student?.full_name || 'Student Portal'}
            </h1>
            <div className="flex items-center gap-3 text-xs text-taupe mt-1 flex-wrap">
              <span>Standard: <strong className="text-espresso">{student?.class_name} — Section {student?.section_name}</strong></span>
              <span>•</span>
              <span>Roll No: <strong className="text-espresso font-mono">#{student?.roll_number ?? '1'}</strong></span>
              <span>•</span>
              <span>Admission: <strong className="text-espresso font-mono">{student?.admission_number}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Link href="/student/timetable">
            <Button variant="secondary" size="sm" leftIcon={<Clock className="w-3.5 h-3.5" />}>
              Schedule
            </Button>
          </Link>
          <Link href="/student/results">
            <Button variant="primary" size="sm" leftIcon={<Award className="w-3.5 h-3.5" />}>
              My Results
            </Button>
          </Link>
        </div>
      </div>

      {/* Snapshot KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Attendance</span>
              <CalendarCheck className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">
              {formatPercent(attendancePct)}
            </div>
            <div className="text-xs text-taupe mt-1">
              {data?.total_present ?? 0} of {data?.total_working_days ?? 0} days present
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Pending Homework</span>
              <FileText className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">
              {homeworkList.length}
            </div>
            <div className="text-xs text-taupe mt-1">Coursework assignments</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Upcoming Exams</span>
              <Clock className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">
              {upcomingExams.length}
            </div>
            <div className="text-xs text-taupe mt-1">Scheduled board assessments</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Fee Balance</span>
              <Receipt className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-xl font-bold text-espresso tabular-nums">
              {formatCurrency(data?.pending_fee_balance ?? 0)}
            </div>
            <div className="text-xs text-taupe mt-1">Current term ledger</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Left Side Homework + Exams; Right Side Results + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Homework */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Assigned Coursework & Homework</CardTitle>
                  <CardDescription>Problem sets and tasks due for submission</CardDescription>
                </div>
                <Link href="/student/homework">
                  <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                    View All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {homeworkList.length === 0 ? (
                <div className="py-8 text-center text-xs text-taupe">No pending homework assignments!</div>
              ) : (
                <div className="divide-y divide-hairline">
                  {homeworkList.slice(0, 4).map(hw => (
                    <div key={hw.id} className="py-3.5 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-espresso text-sm">{hw.title}</span>
                          <Badge variant="walnut" size="sm">{hw.subject_name}</Badge>
                        </div>
                        <p className="text-taupe line-clamp-1 mt-1 text-[11px] leading-relaxed">
                          {hw.description}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[#7A4D12] font-mono font-semibold block text-xs">
                          Due: {formatDate(hw.due_date)}
                        </span>
                        {hw.max_marks && (
                          <span className="text-taupeMuted text-[10px] font-mono">
                            {hw.max_marks} pts
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Examinations */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Upcoming Board Assessments</CardTitle>
                  <CardDescription>Scheduled examination dates and classroom halls</CardDescription>
                </div>
                <Link href="/student/results">
                  <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                    Results & Dates
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {upcomingExams.length === 0 ? (
                <div className="py-8 text-center text-xs text-taupe">No examinations currently scheduled.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {upcomingExams.slice(0, 4).map((exam, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-surface-ground rounded-xl border border-sandstone space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-espresso">{exam.subject_name}</span>
                        <Badge variant="neutral" size="sm">{exam.max_marks} pts</Badge>
                      </div>
                      <div className="text-taupe text-[11px] line-clamp-1">{exam.exam_name}</div>
                      <div className="flex items-center justify-between pt-1 border-t border-hairline text-taupeMuted text-[11px] font-mono">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(exam.exam_date)}
                        </span>
                        {exam.room_number && (
                          <span className="flex items-center gap-1 font-sans text-taupe">
                            <MapPin className="w-3 h-3 text-walnut" />
                            {exam.room_number}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Published Results + Notices */}
        <div className="space-y-6">
          {/* Report Cards */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Academic Results</CardTitle>
                  <CardDescription>Official published report cards</CardDescription>
                </div>
                <Link href="/student/results">
                  <Button variant="ghost" size="sm">
                    All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {reportCards.length === 0 ? (
                <div className="py-6 text-center text-xs text-taupe">No published report cards yet.</div>
              ) : (
                <div className="space-y-3">
                  {reportCards.map(rc => (
                    <div
                      key={rc.id}
                      className="p-4 bg-surface-ground rounded-xl border border-sandstone space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-espresso">{rc.exam_name}</span>
                        <Badge variant="success" size="sm">Grade {rc.overall_grade}</Badge>
                      </div>
                      <div className="flex items-center justify-between text-taupe text-[11px]">
                        <span>Score: <strong className="text-espresso font-mono">{rc.total_marks_obtained}/{rc.total_max_marks}</strong></span>
                        <span className="font-bold text-walnut font-mono">{formatPercent(rc.percentage)}</span>
                      </div>
                      {rc.promotion_status && (
                        <div className="text-[10px] text-[#225939] font-semibold">
                          Status: {rc.promotion_status}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* School Bulletins */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>School Notices</CardTitle>
                  <CardDescription>Announcements for student community</CardDescription>
                </div>
                <Link href="/student/announcements">
                  <Button variant="ghost" size="sm">
                    View
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {announcements.length === 0 ? (
                <div className="py-6 text-center text-xs text-taupe">No active notices.</div>
              ) : (
                <div className="divide-y divide-hairline">
                  {announcements.slice(0, 3).map(a => (
                    <div key={a.id} className="py-2.5 text-xs">
                      <div className="font-semibold text-espresso">{a.title}</div>
                      <p className="text-taupe line-clamp-2 mt-0.5 text-[11px] leading-relaxed">
                        {a.content}
                      </p>
                      <div className="text-taupeMuted text-[10px] font-mono mt-1">
                        {a.published_date || a.created_at ? formatDate(String(a.published_date || a.created_at)) : 'Recent'}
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
