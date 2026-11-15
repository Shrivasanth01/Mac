'use client';

import React, { useState, useEffect } from 'react';
import { academicsApi, SchoolClass, ClassSection, Subject, AcademicYear } from '../../../../lib/api/academics.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { BookOpen, Layers, Library, Calendar, RefreshCw } from 'lucide-react';

export default function AcademicsManagementPage() {
  const [activeTab, setActiveTab] = useState('classes');
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAll = async () => {
    setIsLoading(true);
    try {
      const [cls, sec, sub, yr] = await Promise.all([
        academicsApi.getClasses(),
        academicsApi.getSections(),
        academicsApi.getSubjects(),
        academicsApi.getAcademicYears(),
      ]);
      setClasses(cls);
      setSections(sec);
      setSubjects(sub);
      setYears(yr);
    } catch (err) {
      console.error('Failed to load academic data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const classColumns: Column<SchoolClass>[] = [
    { key: 'name', header: 'Standard / Class Name', render: row => <strong className="text-espresso">{row.name}</strong> },
    { key: 'code', header: 'Code', render: row => <span className="font-mono text-xs text-taupe">{row.code || '—'}</span> },
    {
      key: 'sections',
      header: 'Associated Sections',
      render: row => {
        const count = sections.filter(s => s.class_id === row.id).length;
        return <Badge variant="walnut" size="sm">{count} Sections</Badge>;
      },
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'right',
      render: row => <Badge variant={row.is_active ? 'success' : 'neutral'} size="sm" dot>{row.is_active ? 'Active' : 'Inactive'}</Badge>,
    },
  ];

  const sectionColumns: Column<ClassSection>[] = [
    { key: 'name', header: 'Section', render: row => <strong className="text-espresso">Section {row.name}</strong> },
    {
      key: 'class_id',
      header: 'Assigned Class',
      render: row => {
        const c = classes.find(item => item.id === row.class_id);
        return <span className="text-xs font-medium text-espresso">{c?.name || `Class ID ${row.class_id}`}</span>;
      },
    },
    { key: 'room_number', header: 'Allocated Room', render: row => <span className="font-mono text-xs text-taupe">{row.room_number || 'Room 101'}</span> },
    { key: 'capacity', header: 'Capacity', align: 'right', render: row => <span className="tabular-nums text-xs font-semibold">{row.capacity || 40} seats</span> },
  ];

  const subjectColumns: Column<Subject>[] = [
    { key: 'name', header: 'Subject Title', render: row => <strong className="text-espresso">{row.name}</strong> },
    { key: 'code', header: 'Subject Code', render: row => <span className="font-mono text-xs text-walnut font-semibold">{row.code}</span> },
    { key: 'subject_type', header: 'Type', render: row => <Badge variant="neutral" size="sm">{row.subject_type || 'Theory'}</Badge> },
    { key: 'is_elective', header: 'Elective', align: 'right', render: row => <Badge variant={row.is_elective ? 'warning' : 'neutral'} size="sm">{row.is_elective ? 'Elective' : 'Core'}</Badge> },
  ];

  const yearColumns: Column<AcademicYear>[] = [
    { key: 'name', header: 'Academic Year', render: row => <strong className="text-espresso">{row.name}</strong> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    {
      key: 'is_current',
      header: 'Current Active',
      align: 'right',
      render: row => (
        <Badge variant={row.is_current ? 'success' : 'neutral'} size="sm" dot>
          {row.is_current ? 'Current Session' : 'Archived'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Academic Structure</span>
            <Badge variant="walnut" size="sm">{classes.length} Classes • {subjects.length} Subjects</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Curriculum, Standards & Subjects</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Configure institutional standards, section allocations, subject syllabus master, and academic sessions.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadAll}
        >
          Refresh
        </Button>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'classes', label: 'Standards & Classes', count: classes.length, icon: <BookOpen /> },
          { id: 'sections', label: 'Class Sections', count: sections.length, icon: <Layers /> },
          { id: 'subjects', label: 'Subject Master', count: subjects.length, icon: <Library /> },
          { id: 'years', label: 'Academic Years', count: years.length, icon: <Calendar /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Panels */}
      {activeTab === 'classes' && (
        <DataTable columns={classColumns} data={classes} keyExtractor={r => r.id} isLoading={isLoading} />
      )}
      {activeTab === 'sections' && (
        <DataTable columns={sectionColumns} data={sections} keyExtractor={r => r.id} isLoading={isLoading} />
      )}
      {activeTab === 'subjects' && (
        <DataTable columns={subjectColumns} data={subjects} keyExtractor={r => r.id} isLoading={isLoading} />
      )}
      {activeTab === 'years' && (
        <DataTable columns={yearColumns} data={years} keyExtractor={r => r.id} isLoading={isLoading} />
      )}
    </div>
  );
}

