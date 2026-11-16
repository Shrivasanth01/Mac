'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParent } from '../../../../core/context/ParentContext';
import { parentApi } from '../../../../lib/api/parent.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { FileText, Search, RefreshCw, Calendar, BookOpen } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function GuardianHomeworkPage() {
  const { selectedChild } = useParent();
  const [homeworkList, setHomeworkList] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [activeTask, setActiveTask] = useState<Record<string, unknown> | null>(null);

  const loadHomework = async () => {
    setIsLoading(true);
    try {
      const hw = await parentApi.getChildHomework(selectedChild?.class_id, selectedChild?.section_id);
      setHomeworkList(hw);
    } catch (err) {
      console.error('Failed to load homework for ward:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChild) {
      loadHomework();
    }
  }, [selectedChild]);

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

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Assignment & Objectives',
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
      render: row => (
        <span className="text-xs font-mono font-semibold text-[#7A4D12]">
          {row.due_date ? formatDate(String(row.due_date)) : '—'}
        </span>
      ),
    },
    {
      key: 'max_marks',
      header: 'Marks',
      align: 'right',
      render: row => (
        <span className="text-xs font-mono font-bold text-walnut tabular-nums">
          {row.max_marks ? `${row.max_marks} pts` : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Inspect',
      align: 'right',
      render: row => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setActiveTask(row)}
        >
          View Task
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Coursework Monitoring</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Assigned Homework — {selectedChild?.full_name || 'Ward'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Review academic assignments, problem sets, and due dates allocated to Standard {selectedChild?.class_name}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadHomework}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Assigned Tasks Register</CardTitle>
              <CardDescription>All coursework published to the student portal for {selectedChild?.class_name}</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter tasks by subject"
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
            emptyMessage="No homework assignments assigned currently."
          />
        </CardContent>
      </Card>

      {/* Task Detail Modal */}
      {activeTask && (
        <Modal
          isOpen={!!activeTask}
          onClose={() => setActiveTask(null)}
          title={String(activeTask.title || 'Assignment Details')}
          description={`Subject: ${String(activeTask.subject_name || '')} • Due: ${activeTask.due_date ? formatDate(String(activeTask.due_date)) : 'Upcoming'}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-surface-ground rounded-xl border border-sandstone space-y-2">
              <span className="text-[10px] uppercase font-bold text-taupeMuted block">Faculty Instructions</span>
              <p className="text-espresso text-xs leading-relaxed whitespace-pre-wrap">
                {String(activeTask.description || 'No detailed instructions provided.')}
              </p>
              {Boolean(activeTask.max_marks) && (
                <div className="pt-2 text-taupe font-mono text-[11px]">
                  Assignment Score Weight: <strong className="text-walnut">{String(activeTask.max_marks)} pts</strong>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setActiveTask(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
