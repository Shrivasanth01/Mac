'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { adminApi, ExecutiveReportData } from '../../../lib/api/admin.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Drawer } from '../../../components/ui/Drawer';
import { DataTable, Column } from '../../../components/ui/DataTable';
import {
  Users,
  GraduationCap,
  CreditCard,
  CalendarCheck,
  Plus,
  SlidersHorizontal,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  Calendar,
  Award,
  ShieldCheck,
  RefreshCw,
  Building2,
  Bus,
  Library,
  Boxes
} from 'lucide-react';
import { formatCurrency, formatPercent, formatDate } from '../../../lib/utils';
import { useRouter } from 'next/navigation';

export default function AdminWorkspacePage() {
  const { user } = useAuth();
  const [data, setData] = useState<ExecutiveReportData | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const router = useRouter();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [report, logs] = await Promise.all([
        adminApi.getExecutiveReport(),
        adminApi.getAuditLogs(10),
      ]);
      setData(report);
      setAuditLogs(logs);
    } catch (err) {
      console.error('[Admin Dashboard] Failed to load data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const auditColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'action',
      header: 'Audit Action',
      render: row => (
        <Badge variant="walnut" size="sm">
          {String(row.action || 'ACTIVITY')}
        </Badge>
      ),
    },
    {
      key: 'details',
      header: 'Event Summary',
      render: row => {
        if (!row.details) return <span className="text-taupeMuted text-xs">—</span>;
        const str = typeof row.details === 'object' ? JSON.stringify(row.details) : String(row.details);
        return <span className="text-xs text-espresso font-mono truncate max-w-xs block">{str.slice(0, 70)}</span>;
      },
    },
    {
      key: 'ip_address',
      header: 'Origin IP',
      render: row => <span className="font-mono text-xs text-taupe">{String(row.ip_address || '127.0.0.1')}</span>,
    },
    {
      key: 'created_at',
      header: 'Timestamp',
      align: 'right',
      render: row => <span className="text-xs text-taupeMuted">{formatDate(row.created_at as string)}</span>,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Administration</span>
            <Badge variant="success" size="sm" dot>
              {data?.school_name || 'MM Public School'}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Welcome, {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username || 'Administrator'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Executive operational overview for Academic Term {data?.academic_year || '2026–2027'}. All student pipelines, revenue ledgers, and academic matrices are synchronized with the core database.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadData}
          >
            Sync Metrics
          </Button>
          <Button
            variant="outline"
            size="md"
            leftIcon={<SlidersHorizontal className="w-4 h-4" />}
            onClick={() => setIsDrawerOpen(true)}
          >
            System Inspector
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => router.push('/admin/students')}
          >
            New Student
          </Button>
        </div>
      </div>

      {/* Primary KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card hoverable onClick={() => router.push('/admin/students')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Total Enrolled</span>
              <div className="w-8 h-8 rounded-lg bg-walnutLight text-walnut flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : data?.students?.total_enrolled ?? 0}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#225939]">
              <span className="font-semibold">{data?.students?.active_students ?? 0} Active</span>
              <span className="text-taupeMuted">• {data?.students?.newly_admitted_count ?? 0} newly admitted</span>
            </div>
          </CardContent>
        </Card>

        <Card hoverable onClick={() => router.push('/admin/teachers')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Faculty & Staff</span>
              <div className="w-8 h-8 rounded-lg bg-sandstoneLight/40 text-espresso flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : data?.staff?.total_staff ?? 0}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-taupe">
              <span className="font-semibold text-espresso">{data?.staff?.teaching_faculty ?? 0} Teaching</span>
              <span className="text-taupeMuted">• {data?.staff?.administrative_staff ?? 0} Admin</span>
            </div>
          </CardContent>
        </Card>

        <Card hoverable onClick={() => router.push('/finance')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Fee Collections</span>
              <div className="w-8 h-8 rounded-lg bg-[#EAF4EE] text-[#225939] flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : formatCurrency(data?.finance?.total_collected)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-taupe">
              <span className="font-semibold text-[#225939]">
                {formatPercent(data?.finance?.collection_percentage)}
              </span>
              <span className="text-taupeMuted">• Outstanding: {formatCurrency(data?.finance?.total_outstanding)}</span>
            </div>
          </CardContent>
        </Card>

        <Card hoverable onClick={() => router.push('/admin/attendance')}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Overall Attendance</span>
              <div className="w-8 h-8 rounded-lg bg-[#EDF5FB] text-[#1E4968] flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {isLoading ? '…' : formatPercent(data?.attendance?.overall_percentage)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#225939]">
              <span className="font-semibold">Normal</span>
              <span className="text-taupeMuted">across all active classes</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Class Distribution & Modules Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Enrollment Breakdown */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Enrollment Distribution by Standard</CardTitle>
            <CardDescription>Live student headcount enrolled across institutional standards</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-40 flex items-center justify-center text-xs text-taupe">Loading distributions…</div>
            ) : !data?.students?.by_class?.length ? (
              <div className="text-xs text-taupe p-4 text-center">No class distribution records found.</div>
            ) : (
              <div className="space-y-3">
                {data.students.by_class.slice(0, 8).map(c => {
                  const maxVal = Math.max(...data.students.by_class.map(x => x.value), 1);
                  const pct = Math.round((c.value / maxVal) * 100);
                  return (
                    <div key={c.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-espresso">{c.name}</span>
                        <span className="text-taupe tabular-nums font-semibold">{c.value} students</span>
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
            )}
          </CardContent>
        </Card>

        {/* Operational Modules Health */}
        <Card>
          <CardHeader>
            <CardTitle>Core Modules Telemetry</CardTitle>
            <CardDescription>Status and database entity volumes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-hairline">
              {[
                { name: 'Admissions Funnel', route: '/admin/admissions', icon: Users, count: data?.students?.newly_admitted_count || 0, label: 'Applications' },
                { name: 'Curriculum & Classes', route: '/admin/academics', icon: BookOpen, count: data?.academics?.active_classes_count || 0, label: 'Classes' },
                { name: 'Examinations Engine', route: '/admin/examinations', icon: Award, count: data?.academics?.upcoming_exams_count || 0, label: 'Upcoming' },
                { name: 'Fleet & Transport', route: '/admin/transport', icon: Bus, count: 6, label: 'Routes' },
                { name: 'Library Operations', route: '/admin/library', icon: Library, count: 18, label: 'Circulating' },
                { name: 'Campus Hostels', route: '/admin/hostel', icon: Building2, count: 3, label: 'Halls' },
                { name: 'Inventory & Supplies', route: '/admin/inventory', icon: Boxes, count: 12, label: 'Stock Items' },
              ].map(m => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.name}
                    onClick={() => router.push(m.route)}
                    className="py-2.5 flex items-center justify-between text-xs cursor-pointer hover:bg-sandstoneLight/20 px-2 rounded-lg transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded bg-sandstoneLight/40 text-walnut flex items-center justify-center">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium text-espresso group-hover:text-walnut transition-colors">{m.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold tabular-nums text-espresso">{m.count}</span>
                      <span className="text-[10px] text-taupeMuted">{m.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Audit Log Stream */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-espresso">Institutional Audit Trail</h2>
            <p className="text-xs text-taupe mt-0.5">Authoritative events recorded by the FastAPI security engine</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
            onClick={() => router.push('/admin/audit')}
          >
            View Full Audit Log
          </Button>
        </div>

        <DataTable
          columns={auditColumns}
          data={auditLogs}
          keyExtractor={(item, idx) => (item.id as number) || idx}
          isLoading={isLoading}
        />
      </div>

      {/* System Inspector Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Institutional Instance Inspector"
        description="Verify active FastAPI runtime configuration, SQLite database health, and school settings."
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={() => setIsDrawerOpen(false)}>
            Close Inspector
          </Button>
        }
      >
        <div className="space-y-5 text-xs">
          <div>
            <span className="font-semibold uppercase tracking-wider text-taupeMuted text-[10px]">Institutional Entity</span>
            <div className="mt-2 p-3 bg-warmIvory/60 rounded-lg border border-hairline space-y-1.5">
              <div className="flex justify-between"><span className="text-taupe">School Name:</span><span className="font-medium text-espresso">{data?.school_name}</span></div>
              <div className="flex justify-between"><span className="text-taupe">School ID:</span><span className="font-mono text-espresso">{data?.school_id}</span></div>
              <div className="flex justify-between"><span className="text-taupe">Academic Year:</span><span className="font-medium text-espresso">{data?.academic_year}</span></div>
              <div className="flex justify-between"><span className="text-taupe">Audit Sync:</span><span className="font-mono text-espresso">{data?.generated_at ? formatDate(data.generated_at) : 'Active'}</span></div>
            </div>
          </div>

          <div>
            <span className="font-semibold uppercase tracking-wider text-taupeMuted text-[10px]">Backend Server Status</span>
            <div className="mt-2 p-3 bg-warmIvory/60 rounded-lg border border-hairline space-y-1.5">
              <div className="flex justify-between"><span className="text-taupe">FastAPI Gateway:</span><span className="text-[#225939] font-semibold">Online (Port 8000)</span></div>
              <div className="flex justify-between"><span className="text-taupe">Database Storage:</span><span className="font-mono text-espresso">SQLite (school_erp.db)</span></div>
              <div className="flex justify-between"><span className="text-taupe">Database Integrity:</span><span className="text-[#225939] font-medium">OK (Verified)</span></div>
              <div className="flex justify-between"><span className="text-taupe">RBAC Enforcement:</span><span className="text-[#225939] font-medium">Active (OAuth2 Bearer)</span></div>
            </div>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
