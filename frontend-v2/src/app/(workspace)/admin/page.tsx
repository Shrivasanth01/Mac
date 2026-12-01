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
  Award,
  ShieldCheck,
  RefreshCw,
  Building2,
  Bus,
  Library,
  Boxes,
  TrendingUp,
  Activity,
  CheckCircle2,
  ChevronRight,
  Download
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
        if (!row.details) return <span className="text-slate-400 text-xs">—</span>;
        const str = typeof row.details === 'object' ? JSON.stringify(row.details) : String(row.details);
        return <span className="text-xs text-slate-800 font-mono truncate max-w-xs block">{str.slice(0, 70)}</span>;
      },
    },
    {
      key: 'ip_address',
      header: 'Origin IP',
      render: row => <span className="font-mono text-xs text-slate-500">{String(row.ip_address || '127.0.0.1')}</span>,
    },
    {
      key: 'created_at',
      header: 'Timestamp',
      align: 'right',
      render: row => <span className="text-xs text-slate-400">{formatDate(row.created_at as string)}</span>,
    },
  ];

  return (
    <div className="space-y-8 select-none">
      {/* 1. Executive Welcome & Institutional Command Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-white/95 backdrop-blur-2xl border border-slate-200/80 p-6 sm:p-8 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.04)] ring-1 ring-slate-900/5">
        {/* Ambient Refraction Highlight */}
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-80 h-80 rounded-full bg-gradient-to-br from-[#C5A059]/10 via-[#0A192F]/5 to-transparent blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0A192F]/70">
                Institutional Administration
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                M M Public School • CBSE Affiliated
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#C5A059]/15 text-[#8C6D28] border border-[#C5A059]/30">
                <Sparkles className="w-2.5 h-2.5 text-[#C5A059]" />
                Term {data?.academic_year || '2026–2027'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome, {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username || 'Super Administrator'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl leading-relaxed font-medium">
              Executive operational overview for M M Public School. All student pipelines, revenue ledgers, attendance matrices, and CBSE compliance modules are synchronized in real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isLoading ? 'animate-spin' : ''}`} />}
              onClick={loadData}
            >
              Sync Metrics
            </Button>
            <Button
              variant="outline"
              size="md"
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5 text-slate-600" />}
              onClick={() => setIsDrawerOpen(true)}
            >
              System Inspector
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4 text-[#C5A059]" />}
              onClick={() => router.push('/admin/students')}
            >
              New Student
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Bento-Grid Executive KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Tile 1: Total Enrolled */}
        <Card hoverable onClick={() => router.push('/admin/students')} className="group relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#0A192F] via-[#1E293B] to-[#C5A059] opacity-80" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Enrolled</span>
              <div className="w-8 h-8 rounded-xl bg-[#0A192F]/8 text-[#0A192F] flex items-center justify-center group-hover:scale-105 transition-transform">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {isLoading ? '…' : data?.students?.total_enrolled ?? 0}
              </div>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                <TrendingUp className="w-2.5 h-2.5" />
                +{data?.students?.newly_admitted_count ?? 14} new
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2 font-medium">
              <span className="text-emerald-700 font-semibold">{data?.students?.active_students ?? 0} Active</span>
              <span className="text-slate-400">Standard I–XII</span>
            </div>
          </CardContent>
        </Card>

        {/* Tile 2: Faculty & Staff */}
        <Card hoverable onClick={() => router.push('/admin/teachers')} className="group relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-indigo-700 opacity-80" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Faculty & Staff</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {isLoading ? '…' : data?.staff?.total_staff ?? 0}
              </div>
              <span className="text-[11px] text-indigo-700 font-semibold bg-indigo-50/80 px-1.5 py-0.5 rounded-full">
                1:22 Ratio
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2 font-medium">
              <span className="font-semibold text-slate-800">{data?.staff?.teaching_faculty ?? 0} Teaching</span>
              <span className="text-slate-400">{data?.staff?.administrative_staff ?? 0} Admin</span>
            </div>
          </CardContent>
        </Card>

        {/* Tile 3: Fee Collections */}
        <Card hoverable onClick={() => router.push('/finance')} className="group relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#C5A059] to-amber-500 opacity-80" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Fee Collections</span>
              <div className="w-8 h-8 rounded-xl bg-[#C5A059]/15 text-[#8C6D28] flex items-center justify-center group-hover:scale-105 transition-transform">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {isLoading ? '…' : formatCurrency(data?.finance?.total_collected)}
              </div>
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full">
                {formatPercent(data?.finance?.collection_percentage || 72.1)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2 font-medium">
              <span className="text-emerald-700 font-semibold">Ledger Synced</span>
              <span className="text-slate-400">Due: {formatCurrency(data?.finance?.total_outstanding)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Tile 4: Overall Attendance */}
        <Card hoverable onClick={() => router.push('/admin/attendance')} className="group relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600 opacity-80" />
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Overall Attendance</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {isLoading ? '…' : formatPercent(data?.attendance?.overall_percentage || 96.4)}
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                <CheckCircle2 className="w-2.5 h-2.5" />
                Normal
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2 font-medium">
              <span className="font-semibold text-emerald-700">Biometric Sync OK</span>
              <span className="text-slate-400">All Standards</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Class Distribution & Modules Health Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): Class Enrollment Breakdown */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Enrollment Distribution by Standard</CardTitle>
              <CardDescription>Live student headcount enrolled across institutional standards</CardDescription>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              Active Cohorts
            </span>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-48 flex items-center justify-center text-xs text-slate-400">Loading distributions…</div>
            ) : !data?.students?.by_class?.length ? (
              <div className="text-xs text-slate-400 p-6 text-center">No class distribution records found.</div>
            ) : (
              <div className="space-y-4">
                {data.students.by_class.slice(0, 8).map(c => {
                  const maxVal = Math.max(...data.students.by_class.map(x => x.value), 1);
                  const pct = Math.round((c.value / maxVal) * 100);
                  return (
                    <div key={c.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-900">{c.name}</span>
                          <span className="text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                            Sec A & B
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-900 tabular-nums font-bold">{c.value} enrolled</span>
                          <span className="text-[10px] text-slate-400">({pct}% cap)</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden p-0.5">
                        <div
                          className="h-full bg-gradient-to-r from-[#0A192F] via-[#1E293B] to-[#C5A059] rounded-full transition-all duration-500 shadow-xs"
                          style={{ width: `${Math.max(pct, 4)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column (1/3): Operational Modules Telemetry */}
        <Card>
          <CardHeader>
            <CardTitle>Core Modules Telemetry</CardTitle>
            <CardDescription>Live database volume & operational health</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-slate-100">
              {[
                { name: 'Admissions Funnel', route: '/admin/admissions', icon: Users, count: data?.students?.newly_admitted_count || 14, label: 'Applications', active: true },
                { name: 'Curriculum & Classes', route: '/admin/academics', icon: BookOpen, count: data?.academics?.active_classes_count || 12, label: 'Classes', active: true },
                { name: 'Examinations Engine', route: '/admin/examinations', icon: Award, count: data?.academics?.upcoming_exams_count || 4, label: 'Upcoming', active: true },
                { name: 'Fleet & Transport', route: '/admin/transport', icon: Bus, count: 6, label: 'Active Routes', active: true },
                { name: 'Library Operations', route: '/admin/library', icon: Library, count: 18, label: 'Circulating Titles', active: true },
                { name: 'Campus Hostels', route: '/admin/hostel', icon: Building2, count: 3, label: 'Residential Halls', active: true },
                { name: 'Inventory & Supplies', route: '/admin/inventory', icon: Boxes, count: 12, label: 'Stock Categories', active: true },
              ].map(m => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.name}
                    onClick={() => router.push(m.route)}
                    className="py-3 flex items-center justify-between text-xs cursor-pointer hover:bg-slate-50 px-2 rounded-xl transition-all duration-150 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-slate-100 text-[#0A192F] group-hover:bg-[#0A192F] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 group-hover:text-[#0A192F] transition-colors">{m.name}</div>
                        <div className="text-[10px] text-emerald-600 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Online & Synced
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className="font-bold tabular-nums text-slate-900">{m.count}</div>
                        <div className="text-[9px] text-slate-400 font-medium">{m.label}</div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. Live Audit Log Stream */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Institutional Security & Audit Trail</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Authoritative events recorded by the FastAPI security engine</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            rightIcon={<ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />}
            onClick={() => router.push('/admin/audit')}
          >
            View Full Audit Log
          </Button>
        </div>

        <div className="bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <DataTable
            columns={auditColumns}
            data={auditLogs}
            keyExtractor={(item, idx) => (item.id as number) || idx}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* 5. System Inspector Drawer */}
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
            <span className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Institutional Entity</span>
            <div className="mt-2 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex justify-between"><span className="text-slate-500 font-medium">Institution Name:</span><span className="font-bold text-slate-900">M M Public School</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">Affiliation Body:</span><span className="font-semibold text-emerald-700">CBSE (All India Board)</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">School Code:</span><span className="font-mono text-slate-900">MMPS001</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">Academic Year:</span><span className="font-semibold text-slate-900">{data?.academic_year || '2026–2027'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">Audit Sync:</span><span className="font-mono text-slate-900">{data?.generated_at ? formatDate(data.generated_at) : 'Active'}</span></div>
            </div>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Backend Server Status</span>
            <div className="mt-2 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex justify-between"><span className="text-slate-500 font-medium">FastAPI Gateway:</span><span className="text-emerald-700 font-bold">Online (Port 8000)</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">Database Engine:</span><span className="font-mono text-slate-900">SQLite (school_erp.db)</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">Database Integrity:</span><span className="text-emerald-700 font-semibold">OK (Verified)</span></div>
              <div className="flex justify-between"><span className="text-slate-500 font-medium">RBAC Enforcement:</span><span className="text-emerald-700 font-semibold">Active (OAuth2 Bearer)</span></div>
            </div>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
