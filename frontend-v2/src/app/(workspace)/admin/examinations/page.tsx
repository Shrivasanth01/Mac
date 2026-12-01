'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { examinationsApi, Examination } from '../../../../lib/api/examinations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Drawer } from '../../../../components/ui/Drawer';
import { useToast } from '../../../../components/ui/Toast';
import { formatDate } from '../../../../lib/utils';
import { Award, Plus, Search, RefreshCw, CheckCircle, Lock, Calendar, FileText } from 'lucide-react';

export default function ExaminationsManagementPage() {
  const [exams, setExams] = useState<Examination[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Create exam drawer state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    exam_type: 'Summative',
    start_date: '2027-01-15',
    end_date: '2027-01-30',
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error: toastError } = useToast();

  const loadExams = async () => {
    setIsLoading(true);
    try {
      const data = await examinationsApi.getExaminations();
      setExams(data);
    } catch (err) {
      console.error('Failed to load exams:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  const filteredExams = useMemo(() => {
    return exams.filter(e => {
      const name = (e.name || '').toLowerCase();
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch = !q || name.includes(q);
      const matchesType = typeFilter === 'ALL' || (e.exam_type || '').toLowerCase() === (typeFilter || '').toLowerCase();
      return matchesSearch && matchesType;
    });
  }, [exams, searchQuery, typeFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name) {
      toastError('Validation', 'Please provide an examination name.');
      return;
    }

    setIsSubmitting(true);
    try {
      await examinationsApi.createExamination(createForm);
      success('Examination Scheduled', `${createForm.name} added to academic schedule.`);
      setIsCreateOpen(false);
      setCreateForm({
        name: '',
        exam_type: 'Summative',
        start_date: '2027-01-15',
        end_date: '2027-01-30',
        description: '',
      });
      loadExams();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create exam.';
      toastError('Error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePublish = async (id: number, name: string) => {
    try {
      await examinationsApi.publishExamination(id);
      success('Results Published', `${name} results published to students and parents.`);
      loadExams();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Publish failed.';
      toastError('Error', msg);
    }
  };

  const columns: Column<Examination>[] = [
    {
      key: 'name',
      header: 'Examination Title',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{row.name}</div>
          <div className="text-[11px] text-taupe">{row.description || 'Institutional Academic Assessment'}</div>
        </div>
      ),
    },
    {
      key: 'exam_type',
      header: 'Assessment Type',
      render: row => <Badge variant="walnut" size="sm">{row.exam_type}</Badge>,
    },
    {
      key: 'dates',
      header: 'Exam Window',
      render: row => (
        <span className="text-xs font-mono text-taupe">
          {formatDate(row.start_date)} – {formatDate(row.end_date)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Publish Status',
      render: row => (
        <Badge variant={row.is_published ? 'success' : 'warning'} size="sm" dot>
          {row.is_published ? 'Published' : 'Draft / Grading'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: row => (
        <div className="flex items-center justify-end gap-2">
          {!row.is_published && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
              onClick={() => handlePublish(row.id, row.name)}
            >
              Publish
            </Button>
          )}
          {row.is_locked && (
            <span title="Marks locked">
              <Lock className="w-4 h-4 text-taupeMuted" />
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Evaluation & Marks</span>
            <Badge variant="walnut" size="sm">{exams.length} Scheduled</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Examinations & CBSE/CCE Grading</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage assessment schedules, mark entry submissions, CCE grading scales, and report card publication.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadExams}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            Schedule Examination
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search examinations by title…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {['ALL', 'Final', 'Summative', 'Pre-Board'].map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-walnut text-white font-semibold'
                  : 'bg-sandstoneLight/30 text-taupe hover:text-espresso'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={filteredExams}
        keyExtractor={row => row.id}
        isLoading={isLoading}
      />

      {/* Schedule Exam Drawer */}
      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Schedule New Examination"
        description="Define assessment parameters, evaluation windows, and grading guidelines."
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              onClick={handleCreateSubmit}
            >
              Save Schedule
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Examination Title"
            placeholder="e.g. Mid-Term Formative Assessment 2026-27"
            value={createForm.name}
            onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
            required
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-taupe">Exam Type</label>
            <select
              value={createForm.exam_type}
              onChange={e => setCreateForm({ ...createForm, exam_type: e.target.value })}
              className="w-full bg-white text-espresso text-sm rounded-lg border border-hairline px-3.5 py-2 focus:outline-none focus:border-walnut"
            >
              <option value="Summative">Summative Assessment</option>
              <option value="Formative">Formative Assessment</option>
              <option value="Final">Annual Final Examination</option>
              <option value="Pre-Board">Pre-Board Comprehensive Mock</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              value={createForm.start_date}
              onChange={e => setCreateForm({ ...createForm, start_date: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              value={createForm.end_date}
              onChange={e => setCreateForm({ ...createForm, end_date: e.target.value })}
            />
          </div>
          <Input
            label="Remarks & Syllabus Scope"
            placeholder="e.g. Chapters 1 through 6 for Mathematics and Science"
            value={createForm.description}
            onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
          />
        </form>
      </Drawer>
    </div>
  );
}

