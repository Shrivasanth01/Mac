'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../core/auth/AuthContext';
import { useParent } from '../../../core/context/ParentContext';
import { parentApi, ChildDashboardData } from '../../../lib/api/parent.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import {
  Users,
  CalendarCheck,
  CreditCard,
  TrendingUp,
  FileText,
  Award,
  Clock,
  RefreshCw,
  ChevronRight,
  GraduationCap,
  Calendar,
  MapPin,
  Megaphone,
} from 'lucide-react';
import { formatCurrency, formatPercent, formatDate } from '../../../lib/utils';

export default function GuardianDashboardPage() {
  const { user } = useAuth();
  const { children, selectedChildId, selectedChild, setSelectedChildId, isLoading: isContextLoading } = useParent();
  const [data, setData] = useState<ChildDashboardData | null>(null);
  const [announcements, setAnnouncements] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadChildData = async (childId: number) => {
    setIsLoading(true);
    try {
      const [dash, ann] = await Promise.all([
        parentApi.getChildDashboard(childId),
        parentApi.getAnnouncements().catch(() => []),
      ]);
      setData(dash);
      setAnnouncements(ann);
    } catch (err) {
      console.error('Failed to load child dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChildId) {
      loadChildData(selectedChildId);
    }
  }, [selectedChildId]);

  const student = data?.student || selectedChild;
  const attendancePct = data?.attendance_percentage ?? 0;
  const homework = data?.recent_homework ?? [];
  const exams = data?.upcoming_exams ?? [];
  const reportCards = data?.published_report_cards ?? [];

  return (
    <div className="space-y-6">
      {/* Top Banner with Family Profile */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Family Connect</span>
            <Badge variant="walnut" size="sm" dot>Parent Portal</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Welcome, {user?.first_name || 'Guardian'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Viewing comprehensive academic progress, attendance compliance, and fee statements for{' '}
            <strong className="text-espresso">{student?.full_name || 'your ward'}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => selectedChildId && loadChildData(selectedChildId)}
            disabled={isLoading || !selectedChildId}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Link href="/guardian/attendance">
            <Button variant="secondary" size="sm" leftIcon={<CalendarCheck className="w-3.5 h-3.5" />}>
              Attendance
            </Button>
          </Link>
          <Link href="/guardian/fees">
            <Button variant="primary" size="sm" leftIcon={<CreditCard className="w-3.5 h-3.5" />}>
              Fee Ledger
            </Button>
          </Link>
        </div>
      </div>

      {/* Multi-Child Quick Selector Bar */}
      {children.length > 1 && (
        <div className="bg-surface-white p-3 rounded-xl border border-sandstone flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-2 text-xs font-semibold text-espresso px-2">
            <Users className="w-4 h-4 text-walnut shrink-0" />
            <span>Select Ward:</span>
          </div>
          <div className="flex items-center gap-2">
            {children.map(c => {
              const active = c.id === selectedChildId;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedChildId(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    active
                      ? 'bg-walnut text-surface-white shadow-sm font-semibold'
                      : 'bg-surface-ground text-espresso hover:bg-sandstone/20 border border-sandstone'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>{c.full_name}</span>
                  <span className={`text-[10px] ${active ? 'text-surface-white/80' : 'text-taupeMuted'}`}>
                    ({c.class_name}-{c.section_name})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Snapshot KPIs for Active Ward */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Ward Attendance</span>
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
              {homework.length}
            </div>
            <div className="text-xs text-taupe mt-1">Active assignments</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Upcoming Exams</span>
              <Clock className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">
              {exams.length}
            </div>
            <div className="text-xs text-taupe mt-1">Scheduled assessments</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Fee Balance</span>
              <CreditCard className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-xl font-bold text-espresso tabular-nums">
              {formatCurrency(data?.pending_fee_balance ?? 0)}
            </div>
            <div className="text-xs text-taupe mt-1">Payable balance</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Left side Coursework & Schedule; Right side Results & Bulletins */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Homework */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Assigned Coursework for {student?.full_name}</CardTitle>
                  <CardDescription>Homework and problem sets given by classroom faculty</CardDescription>
                </div>
                <Link href="/guardian/homework">
                  <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                    View All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {homework.length === 0 ? (
                <div className="py-8 text-center text-xs text-taupe">No pending homework assignments!</div>
              ) : (
                <div className="divide-y divide-hairline">
                  {homework.slice(0, 4).map(hw => (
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
                  <CardTitle>Upcoming Assessments & Hall Allocations</CardTitle>
                  <CardDescription>Official exam timetable for Standard {student?.class_name}</CardDescription>
                </div>
                <Link href="/guardian/academics">
                  <Button variant="ghost" size="sm" rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                    Performance
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {exams.length === 0 ? (
                <div className="py-8 text-center text-xs text-taupe">No examinations scheduled currently.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {exams.slice(0, 4).map((ex, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-surface-ground rounded-xl border border-sandstone space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-espresso">{ex.subject_name}</span>
                        <Badge variant="neutral" size="sm">{ex.max_marks} pts</Badge>
                      </div>
                      <div className="text-taupe text-[11px] line-clamp-1">{ex.exam_name}</div>
                      <div className="flex items-center justify-between pt-1 border-t border-hairline text-taupeMuted text-[11px] font-mono">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(ex.exam_date)}
                        </span>
                        {ex.room_number && (
                          <span className="flex items-center gap-1 font-sans text-taupe">
                            <MapPin className="w-3 h-3 text-walnut" />
                            {ex.room_number}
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
                  <CardTitle>Published Report Cards</CardTitle>
                  <CardDescription>Academic evaluations for {student?.full_name}</CardDescription>
                </div>
                <Link href="/guardian/results">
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
                          Outcome: {rc.promotion_status}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* School Bulletins for Parents */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Parent Circulars</CardTitle>
                  <CardDescription>School-wide bulletins and notices</CardDescription>
                </div>
                <Link href="/guardian/communication">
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
                    <div key={String(a.id)} className="py-2.5 text-xs">
                      <div className="font-semibold text-espresso">{String(a.title || 'Untitled')}</div>
                      <p className="text-taupe line-clamp-2 mt-0.5 text-[11px] leading-relaxed">
                        {String(a.content || '')}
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
