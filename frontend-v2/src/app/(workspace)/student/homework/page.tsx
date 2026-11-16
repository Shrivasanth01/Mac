'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { studentApi, StudentOverviewData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { FileText, Search, RefreshCw, Calendar, Send, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function StudentHomeworkPage() {
  const [overview, setOverview] = useState<StudentOverviewData | null>(null);
  const [homeworkList, setHomeworkList] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');

  // Submission modal state
  const [activeHomework, setActiveHomework] = useState<Record<string, unknown> | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [ov, hw] = await Promise.all([
        studentApi.getOverview().catch(() => null),
        studentApi.getHomework().catch(() => []),
      ]);
      setOverview(ov);
      setHomeworkList(hw);
    } catch (err) {
      console.error('Failed to load homework:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    homeworkList.forEach(h => {
      if (h.subject_name) set.add(String(h.subject_name));
    });
    return Array.from(set);
  }, [homeworkList]);

  const filteredHomework = useMemo(() => {
    return homeworkList.filter(h => {
      const title = String(h.title || '').toLowerCase();
      const desc = String(h.description || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch = title.includes(q) || desc.includes(q);
      const matchesSubj = selectedSubject === 'ALL' || h.subject_name === selectedSubject;
      return matchesSearch && matchesSubj;
    });
  }, [homeworkList, searchQuery, selectedSubject]);

  const handleSubmitSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHomework || !overview?.student.id) return;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      await studentApi.submitHomework({
        homework_id: Number(activeHomework.id),
        student_id: overview.student.id,
        submission_text: submissionText.trim() || undefined,
      });

      setFeedback({ type: 'success', message: 'Homework submitted successfully!' });
      setTimeout(() => {
        setActiveHomework(null);
        setSubmissionText('');
        setFeedback(null);
      }, 1500);
    } catch (err: unknown) {
      console.error('Failed to submit homework:', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to submit homework.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Assignment & Scope',
      render: row => (
        <div>
          <div className="font-semibold text-espresso text-sm">{String(row.title || 'Untitled')}</div>
          <p className="text-xs text-taupe line-clamp-1 max-w-md mt-0.5">{String(row.description || '')}</p>
        </div>
      ),
    },
    {
      key: 'subject_name',
      header: 'Subject',
      render: row => (
        <Badge variant="walnut" size="sm">
          {String(row.subject_name || 'Subject')}
        </Badge>
      ),
    },
    {
      key: 'due_date',
      header: 'Submission Due',
      render: row => {
        const d = String(row.due_date || '');
        const isPast = new Date(d) < new Date();
        return (
          <span className={`text-xs font-mono font-semibold ${isPast ? 'text-taupe' : 'text-[#7A4D12]'}`}>
            {d ? formatDate(d) : '—'}
          </span>
        );
      },
    },
    {
      key: 'max_marks',
      header: 'Score',
      align: 'right',
      render: row => (
        <span className="text-xs font-mono font-bold text-walnut tabular-nums">
          {row.max_marks ? `${row.max_marks} pts` : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: row => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setActiveHomework(row);
            setSubmissionText('');
            setFeedback(null);
          }}
        >
          View & Submit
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Learning & Practice</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Homework & Assignments</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Review your weekly problem sets, reading tasks, and submit course assignments for teacher evaluation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Homework Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Coursework List</CardTitle>
              <CardDescription>All assigned tasks for Standard {overview?.student.class_name}</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search assignments..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter homework by subject"
                className="text-xs bg-surface-white border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={selectedSubject}
                onChange={e => setSelectedSubject(e.target.value)}
              >
                <option value="ALL">All Subjects</option>
                {subjects.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredHomework}
            columns={columns}
            keyExtractor={row => String(row.id || Math.random())}
            isLoading={isLoading}
            emptyMessage="No homework assignments found."
          />
        </CardContent>
      </Card>

      {/* Homework Detail & Submission Modal */}
      {activeHomework && (
        <Modal
          isOpen={!!activeHomework}
          onClose={() => setActiveHomework(null)}
          title={String(activeHomework.title || 'Assignment Details')}
          description={`Subject: ${String(activeHomework.subject_name || '')} • Due Date: ${activeHomework.due_date ? formatDate(String(activeHomework.due_date)) : 'Upcoming'}`}
        >
          <form onSubmit={handleSubmitSolution} className="space-y-4 text-xs">
            {feedback && (
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 ${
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

            <div className="p-4 bg-surface-ground rounded-xl border border-sandstone space-y-2">
              <span className="text-[10px] uppercase font-bold text-taupeMuted block">Instructions</span>
              <p className="text-espresso text-xs leading-relaxed whitespace-pre-wrap">
                {String(activeHomework.description || 'No detailed instructions provided.')}
              </p>
              {Boolean(activeHomework.max_marks) && (
                <div className="pt-2 text-taupe font-mono text-[11px]">
                  Maximum Assessment Weight: <strong className="text-walnut">{String(activeHomework.max_marks)} pts</strong>
                </div>
              )}
            </div>

            <div>
              <label className="font-semibold text-espresso block mb-1">Your Submission / Response</label>
              <textarea
                rows={4}
                required
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl p-3 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
                placeholder="Type your answer, observations, or solution text here..."
                value={submissionText}
                onChange={e => setSubmissionText(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setActiveHomework(null)}
              >
                Close
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isSubmitting}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Assignment'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
