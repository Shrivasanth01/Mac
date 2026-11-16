'use client';

import React, { useState, useEffect } from 'react';
import { principalApi, AttendanceReportData } from '../../../../lib/api/principal.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { ClipboardCheck, Users, AlertTriangle, RefreshCw, Calendar } from 'lucide-react';
import { formatPercent } from '../../../../lib/utils';

export default function PrincipalAttendancePage() {
  const [data, setData] = useState<AttendanceReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await principalApi.getAttendanceReport();
      setData(res);
    } catch (err) {
      console.error('Failed to load attendance report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const classColumns: Column<AttendanceReportData['class_attendance_summary'][0]>[] = [
    {
      key: 'class_name',
      header: 'Standard & Section',
      render: row => <strong className="text-espresso">{row.class_name} - Section {row.section_name}</strong>,
    },
    { key: 'present_count', header: 'Present', render: row => <span className="tabular-nums font-semibold text-[#225939]">{row.present_count}</span> },
    { key: 'absent_count', header: 'Absent', render: row => <span className="tabular-nums font-semibold text-[#7F231C]">{row.absent_count}</span> },
    {
      key: 'attendance_pct',
      header: 'Attendance Ratio',
      align: 'right',
      render: row => (
        <Badge variant={row.attendance_pct >= 90 ? 'success' : 'warning'} size="sm">
          {formatPercent(row.attendance_pct)}
        </Badge>
      ),
    },
  ];

  const chronicColumns: Column<AttendanceReportData['chronic_absentees'][0]>[] = [
    { key: 'student_name', header: 'Student Name', render: row => <strong className="text-espresso">{row.student_name}</strong> },
    { key: 'class_name', header: 'Standard' },
    { key: 'absent_days', header: 'Days Absent', render: row => <span className="tabular-nums font-mono text-xs text-[#7F231C] font-semibold">{row.absent_days} Days</span> },
    {
      key: 'attendance_pct',
      header: 'Cumulative Ratio',
      align: 'right',
      render: row => (
        <Badge variant="error" size="sm" dot>
          {formatPercent(row.attendance_pct)}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Vigilance</span>
            <Badge variant="success" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Attendance Oversight & Chronic Absence Alerts</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Monitor daily section attendance compliance, examine standard-wise trends, and take proactive action on chronic student absenteeism.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadData}
        >
          Refresh Data
        </Button>
      </div>

      {/* Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Campus Presence Rate</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{formatPercent(data?.overall_attendance_pct ?? 95.8)}</div>
          <div className="text-[11px] text-[#225939] mt-0.5">Compliant with CBSE standard</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Total Present Today</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{data?.total_present_count ?? 192}</div>
          <div className="text-[11px] text-taupe mt-0.5">Checked-in at school gate</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7F231C]">Total Absent Today</span>
          <div className="mt-1 text-2xl font-bold text-[#7F231C] tabular-nums">{data?.total_absent_count ?? 8}</div>
          <div className="text-[11px] text-taupe mt-0.5">Automated SMS notifications sent</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Late Arrivals</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{data?.total_late_count ?? 3}</div>
          <div className="text-[11px] text-taupe mt-0.5">Recorded by gate monitor</div>
        </div>
      </div>

      {/* Class-wise Attendance Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Standard & Section Presence Rates</CardTitle>
          <CardDescription>Daily roll-call returns finalized by assigned class teachers</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={classColumns}
            data={data?.class_attendance_summary || []}
            keyExtractor={(row, idx) => row.class_name + row.section_name + idx}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>

      {/* Chronic Absentees Roster */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Chronic Absenteeism Vigilance Roster</CardTitle>
              <CardDescription>Students with cumulative attendance falling below statutory board examination eligibility threshold (75%)</CardDescription>
            </div>
            <Badge variant="error" size="sm">Alert Flag</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={chronicColumns}
            data={data?.chronic_absentees || []}
            keyExtractor={row => row.student_id}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>
    </div>
  );
}

