'use client';

import React, { useState, useEffect } from 'react';
import { attendanceApi, DailyAttendanceResponse, DailyAttendanceRecordItem } from '../../../../lib/api/attendance.api';
import { academicsApi, SchoolClass, ClassSection } from '../../../../lib/api/academics.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { useToast } from '../../../../components/ui/Toast';
import { formatPercent } from '../../../../lib/utils';
import { ClipboardCheck, Calendar, CheckCircle2, RefreshCw, Users, AlertCircle } from 'lucide-react';

export default function AttendanceManagementPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(1);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const [attendance, setAttendance] = useState<DailyAttendanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFinalizing, setIsFinalizing] = useState(false);

  const { success, error: toastError } = useToast();

  const loadClassesAndSections = async () => {
    try {
      const [cls, sec] = await Promise.all([
        academicsApi.getClasses(),
        academicsApi.getSections(),
      ]);
      setClasses(cls);
      setSections(sec);
      if (cls.length > 0) setSelectedClassId(cls[0].id);
      if (sec.length > 0) setSelectedSectionId(sec[0].id);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  const loadAttendance = async (cId: number, sId: number, dt: string) => {
    setIsLoading(true);
    try {
      const res = await attendanceApi.getDailyAttendance(cId, sId, dt);
      setAttendance(res);
    } catch (err) {
      console.error('Failed to load attendance:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClassesAndSections();
  }, []);

  useEffect(() => {
    if (selectedClassId && selectedSectionId) {
      loadAttendance(selectedClassId, selectedSectionId, selectedDate);
    }
  }, [selectedClassId, selectedSectionId, selectedDate]);

  const handleFinalize = async () => {
    setIsFinalizing(true);
    try {
      await attendanceApi.finalizeAttendance({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        date: selectedDate,
      });
      success('Attendance Finalized', 'Daily attendance roster locked and finalized.');
      loadAttendance(selectedClassId, selectedSectionId, selectedDate);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Finalization failed.';
      toastError('Finalization Error', msg);
    } finally {
      setIsFinalizing(false);
    }
  };

  const columns: Column<DailyAttendanceRecordItem>[] = [
    {
      key: 'admission_number',
      header: 'Admission No',
      render: row => <span className="font-mono text-xs text-walnut font-medium">{row.admission_number}</span>,
    },
    {
      key: 'name',
      header: 'Student Name',
      render: row => (
        <span className="font-semibold text-espresso">
          {row.first_name} {row.last_name}
        </span>
      ),
    },
    {
      key: 'roll_number',
      header: 'Roll Number',
      render: row => <span className="font-mono text-xs text-taupe">{row.roll_number || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Attendance Status',
      render: row => (
        <Badge
          variant={
            row.status === 'Present'
              ? 'success'
              : row.status === 'Absent'
              ? 'error'
              : row.status === 'Late'
              ? 'warning'
              : 'neutral'
          }
          size="sm"
          dot
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'remarks',
      header: 'Remarks',
      align: 'right',
      render: row => <span className="text-xs text-taupeMuted">{row.remarks || 'Regular check-in'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Daily Attendance Operations</span>
            <Badge variant="walnut" size="sm">
              {attendance?.class_name || 'Class 1'} - Section {attendance?.section_name || 'A'}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Class Attendance Roll-Call</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Record, audit, and finalize daily section roll-call with automated absence alerts for parents.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={() => loadAttendance(selectedClassId, selectedSectionId, selectedDate)}
          >
            Refresh
          </Button>
          {!attendance?.is_finalized && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
              isLoading={isFinalizing}
              onClick={handleFinalize}
            >
              Finalize Roster
            </Button>
          )}
        </div>
      </div>

      {/* Filter and Date Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="space-y-1">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="w-full bg-white text-espresso text-xs rounded-lg border border-hairline px-3 py-2 focus:outline-none focus:border-walnut"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Standard / Class</label>
          <select
            value={selectedClassId}
            onChange={e => setSelectedClassId(Number(e.target.value))}
            className="w-full bg-white text-espresso text-xs rounded-lg border border-hairline px-3 py-2 focus:outline-none focus:border-walnut"
          >
            {classes.slice(0, 15).map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Section</label>
          <select
            value={selectedSectionId}
            onChange={e => setSelectedSectionId(Number(e.target.value))}
            className="w-full bg-white text-espresso text-xs rounded-lg border border-hairline px-3 py-2 focus:outline-none focus:border-walnut"
          >
            {sections
              .filter(s => !selectedClassId || s.class_id === selectedClassId)
              .map(s => (
                <option key={s.id} value={s.id}>Section {s.name}</option>
              ))}
          </select>
        </div>
      </div>

      {/* KPI Cards for Selected Section */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Students</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{attendance?.total_students ?? 0}</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Present</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{attendance?.present_count ?? 0}</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7F231C]">Absent</span>
          <div className="mt-1 text-2xl font-bold text-[#7F231C] tabular-nums">{attendance?.absent_count ?? 0}</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Attendance Rate</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {formatPercent(attendance?.attendance_percentage ?? 100)}
          </div>
        </div>
      </div>

      {/* Student Attendance Table */}
      <DataTable
        columns={columns}
        data={attendance?.records || []}
        keyExtractor={row => row.student_id}
        isLoading={isLoading}
      />
    </div>
  );
}

