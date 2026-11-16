'use client';

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { teacherApi, TeacherClass, TeacherStudent } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { ClipboardCheck, CheckCircle2, XCircle, Clock, Check, AlertCircle, RefreshCw, Save } from 'lucide-react';

type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

interface StudentRowState {
  student_id: number;
  roll_number?: number | null;
  admission_number: string;
  name: string;
  status: AttendanceStatus;
  remarks: string;
}

export default function EducatorAttendancePage() {
  const searchParams = useSearchParams();
  const initialClassId = searchParams.get('class_id');
  const initialSectionId = searchParams.get('section_id');

  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(initialClassId ? parseInt(initialClassId) : null);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(initialSectionId ? parseInt(initialSectionId) : null);
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const [students, setStudents] = useState<StudentRowState[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Load teacher assigned classes
  useEffect(() => {
    const fetchClasses = async () => {
      setIsLoadingClasses(true);
      try {
        const clsList = await teacherApi.getClasses();
        setClasses(clsList);
        if (clsList.length > 0 && !selectedClassId) {
          setSelectedClassId(clsList[0].class_id);
          setSelectedSectionId(clsList[0].section_id);
        }
      } catch (err) {
        console.error('Failed to load classes:', err);
      } finally {
        setIsLoadingClasses(false);
      }
    };
    fetchClasses();
  }, []);

  // When class or section changes, fetch students
  useEffect(() => {
    if (!selectedClassId || !selectedSectionId) return;

    const fetchStudents = async () => {
      setIsLoadingStudents(true);
      setFeedback(null);
      try {
        const list = await teacherApi.getClassStudents(selectedClassId, selectedSectionId);
        setStudents(
          list.map(s => ({
            student_id: s.id,
            roll_number: s.roll_number ? Number(s.roll_number) : null,
            admission_number: s.admission_number,
            name: `${s.first_name} ${s.last_name}`,
            status: 'Present', // default to Present for convenience
            remarks: '',
          }))
        );
      } catch (err) {
        console.error('Failed to load students:', err);
        setStudents([]);
      } finally {
        setIsLoadingStudents(false);
      }
    };
    fetchStudents();
  }, [selectedClassId, selectedSectionId]);

  const stats = useMemo(() => {
    const total = students.length;
    const present = students.filter(s => s.status === 'Present').length;
    const absent = students.filter(s => s.status === 'Absent').length;
    const late = students.filter(s => s.status === 'Late').length;
    const excused = students.filter(s => s.status === 'Excused').length;
    return { total, present, absent, late, excused };
  }, [students]);

  const setStatusAll = (status: AttendanceStatus) => {
    setStudents(prev => prev.map(s => ({ ...s, status })));
  };

  const updateStudentStatus = (studentId: number, status: AttendanceStatus) => {
    setStudents(prev =>
      prev.map(s => (s.student_id === studentId ? { ...s, status } : s))
    );
  };

  const updateStudentRemarks = (studentId: number, remarks: string) => {
    setStudents(prev =>
      prev.map(s => (s.student_id === studentId ? { ...s, remarks } : s))
    );
  };

  const handleSubmit = async () => {
    if (!selectedClassId || !selectedSectionId) return;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const records = students.map(s => ({
        student_id: s.student_id,
        status: s.status,
        remarks: s.remarks || undefined,
      }));

      await teacherApi.submitAttendance({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        date: attendanceDate,
        records,
      });

      setFeedback({
        type: 'success',
        message: `Attendance for ${records.length} students recorded successfully for ${attendanceDate}!`,
      });
    } catch (err: unknown) {
      console.error('Failed to submit attendance:', err);
      const errMsg = err instanceof Error ? err.message : 'Failed to submit attendance. Please try again.';
      setFeedback({
        type: 'error',
        message: errMsg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedClassObj = classes.find(
    c => c.class_id === selectedClassId && c.section_id === selectedSectionId
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Daily Classroom Roll-Call</span>
            <Badge variant="walnut" size="sm" dot>Live Record</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Mark Student Attendance</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Take official daily roll call for your assigned sections and submit records directly to the school registry.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={handleSubmit}
            disabled={isSubmitting || students.length === 0}
            leftIcon={<Save className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />}
          >
            {isSubmitting ? 'Submitting...' : 'Save & Submit Roll'}
          </Button>
        </div>
      </div>

      {/* Class & Date Selector Card */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <label className="text-xs font-semibold text-espresso block mb-1">Class & Section</label>
              <select
                aria-label="Select class and section"
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2.5 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={`${selectedClassId}-${selectedSectionId}`}
                onChange={e => {
                  const [cid, sid] = e.target.value.split('-').map(Number);
                  setSelectedClassId(cid);
                  setSelectedSectionId(sid);
                }}
              >
                {classes.map(c => (
                  <option key={`${c.class_id}-${c.section_id}`} value={`${c.class_id}-${c.section_id}`}>
                    {c.class_name} — Section {c.section_name} ({c.subject_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-espresso block mb-1">Attendance Date</label>
              <input
                aria-label="Attendance date"
                type="date"
                value={attendanceDate}
                onChange={e => setAttendanceDate(e.target.value)}
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-mono"
              />
            </div>

            <div className="flex items-center gap-2 pt-5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStatusAll('Present')}
                className="flex-1 text-xs"
              >
                All Present
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStatusAll('Absent')}
                className="flex-1 text-xs"
              >
                All Absent
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Stats Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-sandstone shadow-sm">
          <div className="flex items-center justify-between text-xs text-taupeMuted uppercase font-semibold">
            <span>Enrolled</span>
            <ClipboardCheck className="w-4 h-4 text-walnut" />
          </div>
          <div className="text-2xl font-bold text-espresso tabular-nums mt-1">{stats.total}</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-sandstone shadow-sm">
          <div className="flex items-center justify-between text-xs text-taupeMuted uppercase font-semibold">
            <span>Present</span>
            <CheckCircle2 className="w-4 h-4 text-[#225939]" />
          </div>
          <div className="text-2xl font-bold text-[#225939] tabular-nums mt-1">{stats.present}</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-sandstone shadow-sm">
          <div className="flex items-center justify-between text-xs text-taupeMuted uppercase font-semibold">
            <span>Absent</span>
            <XCircle className="w-4 h-4 text-[#7F231C]" />
          </div>
          <div className="text-2xl font-bold text-[#7F231C] tabular-nums mt-1">{stats.absent}</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-sandstone shadow-sm">
          <div className="flex items-center justify-between text-xs text-taupeMuted uppercase font-semibold">
            <span>Tardy / Late</span>
            <Clock className="w-4 h-4 text-[#7A4D12]" />
          </div>
          <div className="text-2xl font-bold text-[#7A4D12] tabular-nums mt-1">{stats.late}</div>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-xs ${
            feedback.type === 'success'
              ? 'bg-[#EBF7EE] border-[#8CD69D] text-[#1B4D2B]'
              : 'bg-[#FDF2F2] border-[#F0A9A9] text-[#7F231C]'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0 text-[#225939]" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-[#7F231C]" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Students Roll Call Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>
                Roll Call — {selectedClassObj?.class_name} Section {selectedClassObj?.section_name}
              </CardTitle>
              <CardDescription>
                Toggling individual student status updates records in real-time
              </CardDescription>
            </div>
            <span className="text-xs font-mono text-taupeMuted">{attendanceDate}</span>
          </div>
        </CardHeader>
        <CardContent>
          {isLoadingStudents ? (
            <div className="py-12 text-center text-xs text-taupe">Loading student roster...</div>
          ) : students.length === 0 ? (
            <div className="py-12 text-center text-xs text-taupe">No students found in this section.</div>
          ) : (
            <div className="divide-y divide-hairline">
              {students.map((student, idx) => (
                <div
                  key={student.student_id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-sandstone/10 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-walnut w-8 tabular-nums">
                      {student.roll_number ?? idx + 1}
                    </span>
                    <div>
                      <div className="font-semibold text-espresso">{student.name}</div>
                      <div className="text-[11px] text-taupeMuted font-mono">
                        Adm: {student.admission_number}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => updateStudentStatus(student.student_id, 'Present')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        student.status === 'Present'
                          ? 'bg-[#225939] text-surface-white shadow-sm'
                          : 'bg-surface-ground text-taupe hover:text-espresso border border-sandstone'
                      }`}
                    >
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStudentStatus(student.student_id, 'Absent')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        student.status === 'Absent'
                          ? 'bg-[#7F231C] text-surface-white shadow-sm'
                          : 'bg-surface-ground text-taupe hover:text-espresso border border-sandstone'
                      }`}
                    >
                      Absent
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStudentStatus(student.student_id, 'Late')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        student.status === 'Late'
                          ? 'bg-[#7A4D12] text-surface-white shadow-sm'
                          : 'bg-surface-ground text-taupe hover:text-espresso border border-sandstone'
                      }`}
                    >
                      Late
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStudentStatus(student.student_id, 'Excused')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        student.status === 'Excused'
                          ? 'bg-walnut text-surface-white shadow-sm'
                          : 'bg-surface-ground text-taupe hover:text-espresso border border-sandstone'
                      }`}
                    >
                      Excused
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

