'use client';

import React, { useState, useEffect } from 'react';
import { useParent } from '../../../../core/context/ParentContext';
import { parentApi } from '../../../../lib/api/parent.api';
import { StudentAttendanceData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { CalendarCheck, CheckCircle2, XCircle, Clock, RefreshCw, AlertCircle, Calendar } from 'lucide-react';
import { formatPercent, formatDate } from '../../../../lib/utils';

export default function GuardianAttendancePage() {
  const { selectedChildId, selectedChild } = useParent();
  const [data, setData] = useState<StudentAttendanceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadAttendance = async (childId: number) => {
    setIsLoading(true);
    try {
      const res = await parentApi.getChildAttendance(childId);
      setData(res);
    } catch (err) {
      console.error('Failed to load child attendance:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChildId) {
      loadAttendance(selectedChildId);
    }
  }, [selectedChildId]);

  const pct = data?.attendance_percentage ?? 0;
  const records = data?.daily_records ?? [];

  const columns: Column<StudentAttendanceData['daily_records'][0]>[] = [
    {
      key: 'date',
      header: 'Date',
      render: row => (
        <span className="font-mono text-xs font-semibold text-espresso">
          {formatDate(row.date)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Attendance Status',
      render: row => {
        const s = String(row.status || '').toUpperCase();
        if (s === 'PRESENT') return <Badge variant="success" size="sm">Present</Badge>;
        if (s === 'ABSENT') return <Badge variant="error" size="sm">Absent</Badge>;
        if (s === 'LATE') return <Badge variant="warning" size="sm">Late</Badge>;
        if (s === 'EXCUSED') return <Badge variant="walnut" size="sm">Excused</Badge>;
        return <Badge variant="neutral" size="sm">{row.status}</Badge>;
      },
    },
    {
      key: 'remarks',
      header: 'Teacher Remarks',
      render: row => (
        <span className="text-xs text-taupe">
          {row.remarks || 'Regular classroom presence recorded'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Attendance Vigilance</span>
            <Badge variant="walnut" size="sm" dot>Current Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Ward Attendance Record — {selectedChild?.full_name || 'Ward'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Monitor daily roll-call compliance, leaves, and board statutory attendance thresholds for {selectedChild?.class_name}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => selectedChildId && loadAttendance(selectedChildId)}
            disabled={isLoading || !selectedChildId}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Presence Rate</span>
              <CalendarCheck className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">
              {formatPercent(pct)}
            </div>
            <div className="text-xs text-taupe mt-1">Target: 75% min</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Working Days</span>
              <Calendar className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">
              {data?.total_working_days ?? 0}
            </div>
            <div className="text-xs text-taupe mt-1">Academic cycle</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Present Days</span>
              <CheckCircle2 className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">
              {data?.present_days ?? 0}
            </div>
            <div className="text-xs text-taupe mt-1">Classroom sessions</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Absences</span>
              <XCircle className="w-4 h-4 text-[#7F231C]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7F231C] tabular-nums">
              {data?.absent_days ?? 0}
            </div>
            <div className="text-xs text-taupe mt-1">Unexcused leaves</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Late / Excused</span>
              <Clock className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">
              {(data?.late_days ?? 0) + (data?.excused_days ?? 0)}
            </div>
            <div className="text-xs text-taupe mt-1">Documented leaves</div>
          </CardContent>
        </Card>
      </div>

      {/* Compliance Callout */}
      <div className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs ${
        pct >= 85
          ? 'bg-[#EBF7EE] border-[#8CD69D] text-[#1B4D2B]'
          : pct >= 75
          ? 'bg-[#FFF8E7] border-[#E0C688] text-[#5B390B]'
          : 'bg-[#FDF2F2] border-[#F0A9A9] text-[#7F231C]'
      }`}>
        <div className="flex items-center gap-2">
          {pct >= 75 ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#225939]" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-[#7F231C]" />
          )}
          <span>
            {pct >= 85
              ? `Exemplary presence for ${selectedChild?.full_name}. Meets all CBSE and State Board requirements.`
              : pct >= 75
              ? `Attendance is above the minimum 75% requirement. Regular attendance is recommended.`
              : `Warning: Attendance has dropped below 75%. Please contact the class teacher.`}
          </span>
        </div>
        <Badge variant={pct >= 85 ? 'success' : pct >= 75 ? 'warning' : 'error'} size="sm">
          {pct >= 85 ? 'Exemplary' : pct >= 75 ? 'Satisfactory' : 'Critical Alert'}
        </Badge>
      </div>

      {/* Daily Records Log Table */}
      <Card>
        <CardHeader>
          <CardTitle>Official Daily Roll Log</CardTitle>
          <CardDescription>Records submitted by standard faculty for {selectedChild?.full_name}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            data={records}
            columns={columns}
            keyExtractor={r => String(r.id)}
            isLoading={isLoading}
            emptyMessage="No attendance records available for this period."
          />
        </CardContent>
      </Card>
    </div>
  );
}

