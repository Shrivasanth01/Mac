'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { principalApi, AcademicReportData, AttendanceReportData } from '../../../lib/api/principal.api';
import { ExecutiveReportData } from '../../../lib/api/admin.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { DataTable, Column } from '../../../components/ui/DataTable';
import {
  Compass,
  GraduationCap,
  Users,
  Award,
  CalendarCheck,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
  UserPlus,
  BookOpen,
  AlertCircle
} from 'lucide-react';
import { formatPercent, formatDate } from '../../../lib/utils';
import { useRouter } from 'next/navigation';

export default function PrincipalDashboardPage() {
  const { user } = useAuth();
  const [exec, setExec] = useState<ExecutiveReportData | null>(null);
  const [academic, setAcademic] = useState<AcademicReportData | null>(null);
  const [attendance, setAttendance] = useState<AttendanceReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [ex, ac, att] = await Promise.all([
        principalApi.getExecutiveReport(),
        principalApi.getAcademicReport(),
        principalApi.getAttendanceReport(),
      ]);
      setExec(ex);
      setAcademic(ac);
      setAttendance(att);
    } catch (err) {
      console.error('Failed to load principal dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const topPerformerColumns: Column<AcademicReportData['top_performers'][0]>[] = [
    {
      key: 'rank',
      header: 'Rank',
      render: row => (
        <span className="w-6 h-6 rounded-full bg-walnut text-white flex items-center justify-center font-bold text-xs tabular-nums">
          #{row.rank}
        </span>
      ),
    },
    {
      key: 'student_name',
      header: 'Student Name',
      render: row => <strong className="text-espresso font-semibold">{row.student_name}</strong>,
    },
    { key: 'class_name', header: 'Standard' },
    {
      key: 'percentage',
      header: 'Score',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-bold text-[#225939] tabular-nums">
          {formatPercent(row.percentage)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Principal Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Principal & Academic Direction</span>
            <Badge variant="success" size="sm" dot>
              {exec?.academic_year || 'Academic Year 2026–2027'}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Academic Oversight Desk • {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username || 'Principal'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Institutional quality oversight, pedagogical performance telemetry, daily attendance trends, and board examination preparedness.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadData}
          >
            Synchronize
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Award className="w-4 h-4" />}
            onClick={() => router.push('/principal/academics')}
          >
            Academic Review
          </Button>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card hoverable onClick={() => router.push('/principal/academics')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Overall Pass Rate</span>
              <div className="w-8 h-8 rounded-lg bg-[#EAF4EE] text-[#225939] flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : formatPercent(academic?.pass_percentage ?? 94.2)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#225939]">
              <span className="font-semibold">{academic?.total_students_evaluated ?? 145} evaluated</span>
              <span className="text-taupeMuted">• Avg: {formatPercent(academic?.overall_average ?? 78.4)}</span>
            </div>
          </CardContent>
        </Card>

        <Card hoverable onClick={() => router.push('/principal/attendance')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Campus Attendance</span>
              <div className="w-8 h-8 rounded-lg bg-walnutLight text-walnut flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : formatPercent(attendance?.overall_attendance_pct ?? 95.8)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-taupe">
              <span className="font-semibold text-espresso">{attendance?.total_present_count ?? 192} Present</span>
              <span className="text-taupeMuted">• {attendance?.total_absent_count ?? 8} Absent</span>
            </div>
          </CardContent>
        </Card>

        <Card hoverable onClick={() => router.push('/principal/staff')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Teaching Faculty</span>
              <div className="w-8 h-8 rounded-lg bg-sandstoneLight/40 text-espresso flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : exec?.staff?.teaching_faculty ?? 84}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-taupe">
              <span className="font-semibold text-[#225939]">100% Allocated</span>
              <span className="text-taupeMuted">across all standards</span>
            </div>
          </CardContent>
        </Card>

        <Card hoverable onClick={() => router.push('/principal/admissions')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Student Population</span>
              <div className="w-8 h-8 rounded-lg bg-[#EDF5FB] text-[#1E4968] flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : exec?.students?.total_enrolled ?? 202}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-taupe">
              <span className="font-semibold text-espresso">{exec?.students?.newly_admitted_count ?? 7} New Admissions</span>
              <span className="text-taupeMuted">this term</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Grade Distribution & Top Academic Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grade Distribution */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>CBSE / CCE Grade Distribution</CardTitle>
              <Badge variant="walnut" size="sm">Term 1 Assessment</Badge>
            </div>
            <CardDescription>Aggregate performance across all examined standards</CardDescription>
          </CardHeader>
          <CardContent>
            {academic?.grade_distribution ? (
              <div className="space-y-3">
                {Object.entries(academic.grade_distribution).map(([grade, count]) => {
                  const maxCount = Math.max(...Object.values(academic.grade_distribution), 1);
                  const pct = Math.round((count / maxCount) * 100);
                  return (
                    <div key={grade} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-espresso">Grade {grade}</span>
                        <span className="tabular-nums font-semibold text-taupe">{count} students</span>
                      </div>
                      <div className="h-2 w-full bg-sandstoneLight/40 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-walnut rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-taupe p-8 text-center">Loading grade distributions…</div>
            )}
          </CardContent>
        </Card>

        {/* Top Performers Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Scholastic Honor Roll</CardTitle>
              <Badge variant="success" size="sm" dot>Top Ranked</Badge>
            </div>
            <CardDescription>Highest aggregate scores across all class examinations</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={topPerformerColumns}
              data={academic?.top_performers || []}
              keyExtractor={row => row.student_id}
              isLoading={isLoading}
            />
          </CardContent>
        </Card>
      </div>

      {/* Class Attendance Summary Stream */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Class Attendance Overview</CardTitle>
              <CardDescription>Daily section presence rates monitored by faculty</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
              onClick={() => router.push('/principal/attendance')}
            >
              Full Roster
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {(attendance?.class_attendance_summary || []).slice(0, 8).map(c => (
              <div key={c.class_name + c.section_name} className="p-3 bg-warmIvory/60 rounded-xl border border-hairline">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-espresso font-semibold">{c.class_name} - {c.section_name}</span>
                  <Badge variant={c.attendance_pct >= 90 ? 'success' : 'warning'} size="sm">
                    {formatPercent(c.attendance_pct)}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-taupe">
                  <span>{c.present_count} Present</span>
                  <span className="text-[#7F231C]">{c.absent_count} Absent</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

