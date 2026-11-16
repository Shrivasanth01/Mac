'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { teacherApi, TeacherClass, TeacherStudent } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { GraduationCap, Search, RefreshCw, BookOpen, User, Phone, CheckCircle2 } from 'lucide-react';

export default function EducatorStudentsPage() {
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [students, setStudents] = useState<TeacherStudent[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<TeacherStudent | null>(null);

  const loadClasses = async () => {
    setIsLoadingClasses(true);
    try {
      const cls = await teacherApi.getClasses();
      setClasses(cls);
      if (cls.length > 0 && selectedClassId === 0) {
        setSelectedClassId(cls[0].class_id);
        setSelectedSectionId(cls[0].section_id);
      }
    } catch (err) {
      console.error('Failed to load teacher classes:', err);
    } finally {
      setIsLoadingClasses(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (!selectedClassId || !selectedSectionId) return;

    const loadStudents = async () => {
      setIsLoadingStudents(true);
      try {
        const list = await teacherApi.getClassStudents(selectedClassId, selectedSectionId);
        setStudents(list);
      } catch (err) {
        console.error('Failed to load class students:', err);
        setStudents([]);
      } finally {
        setIsLoadingStudents(false);
      }
    };
    loadStudents();
  }, [selectedClassId, selectedSectionId]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const name = `${s.first_name} ${s.last_name}`.toLowerCase();
      const adm = String(s.admission_number || '').toLowerCase();
      const roll = String(s.roll_number || '');
      const q = searchQuery.toLowerCase();
      return name.includes(q) || adm.includes(q) || roll.includes(q);
    });
  }, [students, searchQuery]);

  const columns: Column<TeacherStudent>[] = [
    {
      key: 'roll_number',
      header: 'Roll #',
      render: row => (
        <span className="font-mono text-xs font-bold text-walnut tabular-nums">
          {row.roll_number ?? '—'}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student Name',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">
            {row.first_name} {row.last_name}
          </div>
          <div className="text-[11px] text-taupe font-mono">Adm: {row.admission_number}</div>
        </div>
      ),
    },
    {
      key: 'gender',
      header: 'Gender',
      render: row => <span className="text-xs text-taupe">{row.gender}</span>,
    },
    {
      key: 'attendance_percentage',
      header: 'Attendance %',
      align: 'right',
      render: row => {
        const pct = row.attendance_percentage ?? 100;
        return (
          <Badge variant={pct >= 85 ? 'success' : pct >= 75 ? 'warning' : 'error'} size="sm">
            {pct}%
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Profile',
      align: 'right',
      render: row => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedStudent(row)}
        >
          View Record
        </Button>
      ),
    },
  ];

  const activeClass = classes.find(
    c => c.class_id === selectedClassId && c.section_id === selectedSectionId
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Classroom Cohorts</span>
            <Badge variant="walnut" size="sm" dot>Enrolled Students</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Student Roster & Directory</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Review student profiles, roll designations, attendance statistics, and academic standing for assigned sections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadClasses}
            disabled={isLoadingClasses}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoadingClasses ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Class Selector & Search Card */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="w-full sm:w-80">
              <label className="text-xs font-semibold text-espresso block mb-1">Teaching Section</label>
              <select
                aria-label="Select teaching section"
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={`${selectedClassId}-${selectedSectionId}`}
                onChange={e => {
                  const [cId, sId] = e.target.value.split('-').map(Number);
                  setSelectedClassId(cId);
                  setSelectedSectionId(sId);
                }}
              >
                {classes.map(c => (
                  <option key={`${c.class_id}-${c.section_id}`} value={`${c.class_id}-${c.section_id}`}>
                    {c.class_name} — Section {c.section_name} ({c.subject_name})
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-72 self-end">
              <Input
                placeholder="Search student or roll #..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student List Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>
                {activeClass?.class_name} — Section {activeClass?.section_name} Roster
              </CardTitle>
              <CardDescription>
                Showing {filteredStudents.length} of {students.length} enrolled students
              </CardDescription>
            </div>
            <Badge variant="walnut" size="sm">
              {students.length} Total Enrolled
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredStudents}
            columns={columns}
            keyExtractor={s => String(s.id)}
            isLoading={isLoadingStudents}
            emptyMessage="No students found matching your criteria."
          />
        </CardContent>
      </Card>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <Modal
          isOpen={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          title={`${selectedStudent.first_name} ${selectedStudent.last_name}`}
          description={`Admission No: ${selectedStudent.admission_number}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 bg-surface-ground rounded-xl border border-sandstone">
              <div>
                <span className="text-taupeMuted block">Roll Number</span>
                <span className="font-mono font-bold text-walnut text-sm">
                  {selectedStudent.roll_number ?? 'Not assigned'}
                </span>
              </div>
              <div>
                <span className="text-taupeMuted block">Gender</span>
                <span className="font-semibold text-espresso">{selectedStudent.gender}</span>
              </div>
              <div>
                <span className="text-taupeMuted block">Attendance Ratio</span>
                <span className="font-semibold text-[#225939]">
                  {selectedStudent.attendance_percentage ?? 100}%
                </span>
              </div>
              <div>
                <span className="text-taupeMuted block">Class & Section</span>
                <span className="font-semibold text-espresso">
                  {activeClass?.class_name} - {activeClass?.section_name}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedStudent(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
