'use client';

import React, { useState, useEffect } from 'react';
import { teacherApi, TeacherExamTask } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import {
  Award,
  RefreshCw,
  Save,
  CheckCircle2,
  Clock,
  ArrowLeft,
  AlertCircle,
  FileText,
  Send,
} from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

interface MarksSheetData {
  exam_subject_id: number;
  exam_name: string;
  class_name: string;
  subject_name: string;
  max_marks: number;
  pass_marks: number;
  submission_status: string;
  records: Array<{
    id?: number;
    student_id: number;
    student_code: string;
    full_name: string;
    roll_number?: number | null;
    marks_obtained?: number | null;
    is_absent?: boolean;
    is_exempt?: boolean;
    grade?: string | null;
    remarks?: string | null;
  }>;
}

export default function EducatorMarksPage() {
  const [tasks, setTasks] = useState<TeacherExamTask[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [selectedTask, setSelectedTask] = useState<TeacherExamTask | null>(null);

  // Active marks sheet state
  const [marksSheet, setMarksSheet] = useState<MarksSheetData | null>(null);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadTasks = async () => {
    setIsLoadingTasks(true);
    try {
      const res = await teacherApi.getExaminationTasks();
      setTasks(res);
    } catch (err) {
      console.error('Failed to load exam tasks:', err);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleOpenMarksSheet = async (task: TeacherExamTask) => {
    setSelectedTask(task);
    setIsLoadingSheet(true);
    setFeedback(null);
    try {
      const sheet = (await teacherApi.getMarksSheet(task.exam_subject_id)) as unknown as MarksSheetData;
      setMarksSheet(sheet);
    } catch (err) {
      console.error('Failed to load marks sheet:', err);
      setFeedback({ type: 'error', message: 'Failed to load examination marks sheet.' });
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleRecordChange = (
    studentId: number,
    field: 'marks_obtained' | 'is_absent' | 'remarks',
    value: unknown
  ) => {
    if (!marksSheet) return;
    setMarksSheet({
      ...marksSheet,
      records: marksSheet.records.map(r => {
        if (r.student_id !== studentId) return r;
        if (field === 'marks_obtained') {
          return { ...r, marks_obtained: value === '' ? null : Number(value) };
        }
        if (field === 'is_absent') {
          const isAbsent = Boolean(value);
          return {
            ...r,
            is_absent: isAbsent,
            marks_obtained: isAbsent ? 0 : r.marks_obtained,
          };
        }
        if (field === 'remarks') {
          return { ...r, remarks: String(value) };
        }
        return r;
      }),
    });
  };

  const handleSaveMarks = async (submitForReview: boolean) => {
    if (!marksSheet || !selectedTask) return;
    setIsSaving(true);
    setFeedback(null);

    try {
      const recordsToSave = marksSheet.records.map(r => ({
        student_id: r.student_id,
        marks_obtained: r.is_absent ? 0 : (r.marks_obtained ?? null),
        is_absent: Boolean(r.is_absent),
        remarks: r.remarks || undefined,
      }));

      await teacherApi.saveMarks(marksSheet.exam_subject_id, recordsToSave, submitForReview);

      setFeedback({
        type: 'success',
        message: submitForReview
          ? 'Marks successfully finalized and submitted for academic review!'
          : 'Marks saved as draft successfully.',
      });

      // Reload tasks to refresh status
      loadTasks();
    } catch (err: unknown) {
      console.error('Failed to save marks:', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save marks.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const taskColumns: Column<TeacherExamTask>[] = [
    {
      key: 'examination_name',
      header: 'Examination & Assessment',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{row.examination_name}</div>
          <div className="text-xs text-taupe font-mono">Exam Date: {formatDate(row.exam_date)}</div>
        </div>
      ),
    },
    {
      key: 'class_name',
      header: 'Standard',
      render: row => (
        <Badge variant="walnut" size="sm">
          {row.class_name}
        </Badge>
      ),
    },
    {
      key: 'subject_name',
      header: 'Subject',
      render: row => (
        <span className="text-xs text-espresso font-semibold">{row.subject_name}</span>
      ),
    },
    {
      key: 'progress',
      header: 'Grading Status',
      render: row => {
        const isComplete = row.entered_marks >= row.total_students;
        return (
          <div className="flex items-center gap-2">
            <Badge variant={isComplete ? 'success' : 'warning'} size="sm">
              {row.entered_marks} / {row.total_students} Entered
            </Badge>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: row => (
        <Badge variant={row.status === 'Submitted' ? 'success' : 'neutral'} size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Grade',
      align: 'right',
      render: row => (
        <Button
          variant="primary"
          size="sm"
          onClick={() => handleOpenMarksSheet(row)}
        >
          Open Marks Sheet
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">CCE & Examination Assessment</span>
            <Badge variant="walnut" size="sm" dot>Grading Engine</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Examinations & Marks Entry</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Record term marks, enter continuous comprehensive assessments, and submit grades for official report cards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedTask ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedTask(null);
                setMarksSheet(null);
                setFeedback(null);
              }}
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              Back to Task List
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={loadTasks}
              disabled={isLoadingTasks}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoadingTasks ? 'animate-spin' : ''}`} />}
            >
              Refresh Tasks
            </Button>
          )}
        </div>
      </div>

      {/* Main View: Task List OR Active Marks Sheet */}
      {!selectedTask ? (
        <Card>
          <CardHeader>
            <CardTitle>Allocated Examination Evaluations</CardTitle>
            <CardDescription>
              Examinations assigned to your faculty profile awaiting marks submission
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              data={tasks}
              columns={taskColumns}
              keyExtractor={t => String(t.exam_subject_id)}
              isLoading={isLoadingTasks}
              emptyMessage="No pending examination tasks found."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Marks Sheet Header Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-walnut uppercase tracking-wider">
                      {marksSheet?.class_name} • {marksSheet?.subject_name}
                    </span>
                    <Badge variant="neutral" size="sm">Max: {marksSheet?.max_marks ?? 100} pts</Badge>
                    <Badge variant="neutral" size="sm">Pass: {marksSheet?.pass_marks ?? 33} pts</Badge>
                  </div>
                  <h2 className="text-xl font-bold text-espresso">{marksSheet?.exam_name}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSaveMarks(false)}
                    disabled={isSaving}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save Draft
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleSaveMarks(true)}
                    disabled={isSaving}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    Submit for Review
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`p-4 rounded-xl border flex items-center gap-3 text-xs ${
                feedback.type === 'success'
                  ? 'bg-[#EBF7EE] border-[#8CD69D] text-[#1B4D2B]'
                  : 'bg-[#FDF2F2] border-[#F0A9A9] text-[#7F231C]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#225939]" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-[#7F231C]" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Marks Entry Table */}
          <Card>
            <CardHeader>
              <CardTitle>Student Score Registry</CardTitle>
              <CardDescription>Enter marks obtained out of {marksSheet?.max_marks ?? 100}</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingSheet ? (
                <div className="py-12 text-center text-xs text-taupe">Loading marks sheet...</div>
              ) : !marksSheet?.records || marksSheet.records.length === 0 ? (
                <div className="py-12 text-center text-xs text-taupe">No student records in this examination.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface-ground text-espresso font-semibold border-b border-sandstone">
                      <tr>
                        <th className="py-3 px-3">Roll #</th>
                        <th className="py-3 px-3">Student Name</th>
                        <th className="py-3 px-3">Marks Obtained</th>
                        <th className="py-3 px-3 text-center">Absent</th>
                        <th className="py-3 px-3">Grade</th>
                        <th className="py-3 px-3">Teacher Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {marksSheet.records.map((r, idx) => {
                        const isPassing = (r.marks_obtained ?? 0) >= (marksSheet.pass_marks ?? 33);
                        return (
                          <tr key={r.student_id} className="hover:bg-sandstone/10 transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-walnut tabular-nums">
                              {r.roll_number ?? idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-espresso">{r.full_name}</div>
                              <div className="text-[10px] text-taupeMuted font-mono">{r.student_code}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                aria-label={`Marks for ${r.full_name}`}
                                type="number"
                                min="0"
                                max={marksSheet.max_marks ?? 100}
                                disabled={r.is_absent}
                                value={r.marks_obtained !== null && r.marks_obtained !== undefined ? r.marks_obtained : ''}
                                onChange={e => handleRecordChange(r.student_id, 'marks_obtained', e.target.value)}
                                className={`w-24 text-xs font-mono font-bold px-3 py-1.5 rounded-lg border focus:outline-none focus:ring-2 focus:ring-walnut/20 ${
                                  r.is_absent
                                    ? 'bg-sandstone/20 text-taupeMuted border-sandstone'
                                    : 'bg-surface-ground border-sandstone text-espresso'
                                }`}
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                aria-label={`Mark ${r.full_name} absent`}
                                type="checkbox"
                                checked={Boolean(r.is_absent)}
                                onChange={e => handleRecordChange(r.student_id, 'is_absent', e.target.checked)}
                                className="w-4 h-4 rounded text-walnut focus:ring-walnut/20 border-sandstone"
                              />
                            </td>
                            <td className="py-2.5 px-3 font-mono font-semibold">
                              {r.is_absent ? (
                                <Badge variant="error" size="sm">AB</Badge>
                              ) : r.marks_obtained !== null && r.marks_obtained !== undefined ? (
                                <Badge variant={isPassing ? 'success' : 'error'} size="sm">
                                  {r.grade || (isPassing ? 'Pass' : 'Fail')}
                                </Badge>
                              ) : (
                                <span className="text-taupeMuted">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                aria-label={`Remarks for ${r.full_name}`}
                                type="text"
                                placeholder="Optional remarks..."
                                value={r.remarks || ''}
                                onChange={e => handleRecordChange(r.student_id, 'remarks', e.target.value)}
                                className="w-full text-xs bg-surface-ground border border-sandstone rounded-lg px-2.5 py-1.5 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
