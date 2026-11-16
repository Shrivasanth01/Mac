'use client';

import React, { useState, useEffect } from 'react';
import { teacherApi, HomeworkItem, TeacherClass } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { FileText, Plus, RefreshCw, Calendar, BookOpen, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function EducatorHomeworkPage() {
  const [homeworkList, setHomeworkList] = useState<HomeworkItem[]>([]);
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [maxMarks, setMaxMarks] = useState<number>(20);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [hw, cls] = await Promise.all([
        teacherApi.getHomework(),
        teacherApi.getClasses(),
      ]);
      setHomeworkList(hw);
      setClasses(cls);
      if (cls.length > 0 && selectedClassId === 0) {
        setSelectedClassId(cls[0].class_id);
        setSelectedSectionId(cls[0].section_id);
        setSelectedSubjectId(cls[0].subject_id);
      }
    } catch (err) {
      console.error('Failed to load homework data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) {
      setErrorMsg('Please enter an assignment title and due date.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      await teacherApi.createHomework({
        class_id: selectedClassId,
        section_id: selectedSectionId || null,
        subject_id: selectedSubjectId,
        title: title.trim(),
        description: description.trim(),
        due_date: dueDate,
        max_marks: Number(maxMarks) || 20,
      });

      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setDueDate('');
      loadData();
    } catch (err: unknown) {
      console.error('Failed to create homework:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish homework.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<HomeworkItem>[] = [
    {
      key: 'title',
      header: 'Assignment & Details',
      render: row => (
        <div>
          <div className="font-semibold text-espresso text-sm">{row.title}</div>
          <p className="text-xs text-taupe line-clamp-1 max-w-md">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'class_name',
      header: 'Standard & Section',
      render: row => (
        <Badge variant="walnut" size="sm">
          {row.class_name || 'Assigned Class'}
        </Badge>
      ),
    },
    {
      key: 'subject_name',
      header: 'Subject',
      render: row => (
        <span className="text-xs text-espresso font-medium">{row.subject_name || 'Subject'}</span>
      ),
    },
    {
      key: 'due_date',
      header: 'Submission Due',
      render: row => (
        <span className="text-xs font-mono text-[#7A4D12] font-semibold">
          {row.due_date ? formatDate(row.due_date) : '—'}
        </span>
      ),
    },
    {
      key: 'max_marks',
      header: 'Marks',
      align: 'right',
      render: row => (
        <span className="text-xs font-mono font-bold text-walnut tabular-nums">
          {row.max_marks ?? '—'} pts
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Coursework & Practice</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Homework & Tasks</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Assign problem sets, track student submissions, and communicate learning objectives to classes.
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
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Create Assignment
          </Button>
        </div>
      </div>

      {/* Homework Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Active Tasks</span>
              <FileText className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">{homeworkList.length}</div>
            <div className="text-xs text-taupe mt-1">Assignments across all standards</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Classes Assigned</span>
              <BookOpen className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">{classes.length}</div>
            <div className="text-xs text-taupe mt-1">Active teaching allocations</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Pending Submissions</span>
              <Clock className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">In Progress</div>
            <div className="text-xs text-taupe mt-1">Due within current cycle</div>
          </CardContent>
        </Card>
      </div>

      {/* Homework List Card */}
      <Card>
        <CardHeader>
          <CardTitle>Assigned Coursework</CardTitle>
          <CardDescription>All homework and problem sets published to student portals</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            data={homeworkList}
            columns={columns}
            keyExtractor={item => String(item.id)}
            isLoading={isLoading}
            emptyMessage="No homework assignments created yet."
          />
        </CardContent>
      </Card>

      {/* Create Homework Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Create New Homework Assignment"
          description="Publish a task to the student portal for your selected class section"
        >
          <form onSubmit={handleCreateHomework} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 bg-[#FDF2F2] border border-[#F0A9A9] rounded-xl text-[#7F231C] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="font-semibold text-espresso block mb-1">Target Class & Section</label>
              <select
                aria-label="Target class and section"
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={`${selectedClassId}-${selectedSectionId}-${selectedSubjectId}`}
                onChange={e => {
                  const [cId, sId, subId] = e.target.value.split('-').map(Number);
                  setSelectedClassId(cId);
                  setSelectedSectionId(sId);
                  setSelectedSubjectId(subId);
                }}
              >
                {classes.map(c => (
                  <option
                    key={`${c.class_id}-${c.section_id}-${c.subject_id}`}
                    value={`${c.class_id}-${c.section_id}-${c.subject_id}`}
                  >
                    {c.class_name} — Section {c.section_name} ({c.subject_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-espresso block mb-1">Assignment Title</label>
              <Input
                placeholder="e.g. Chapter 4 Practice Exercises 4.1 – 4.3"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="font-semibold text-espresso block mb-1">Instructions & Problem Description</label>
              <textarea
                rows={3}
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl p-3 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
                placeholder="Detailed instructions for student completion..."
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-espresso block mb-1">Due Date</label>
                <input
                  aria-label="Due date"
                  type="date"
                  className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-mono"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-espresso block mb-1">Maximum Marks</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={String(maxMarks)}
                  onChange={e => setMaxMarks(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Publishing...' : 'Publish Homework'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

