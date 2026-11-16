'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { teacherApi, TeacherClass, TeacherStudent } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { BookOpen, Users, ClipboardCheck, FileText, RefreshCw, ChevronRight, GraduationCap } from 'lucide-react';

export default function EducatorClassesPage() {
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [selectedClass, setSelectedClass] = useState<TeacherClass | null>(null);
  const [students, setStudents] = useState<TeacherStudent[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  const loadClasses = async () => {
    setIsLoadingClasses(true);
    try {
      const res = await teacherApi.getClasses();
      setClasses(res);
      if (res.length > 0 && !selectedClass) {
        handleSelectClass(res[0]);
      }
    } catch (err) {
      console.error('Failed to load teacher classes:', err);
    } finally {
      setIsLoadingClasses(false);
    }
  };

  const handleSelectClass = async (cls: TeacherClass) => {
    setSelectedClass(cls);
    setIsLoadingStudents(true);
    try {
      const studentList = await teacherApi.getClassStudents(cls.class_id, cls.section_id);
      setStudents(studentList);
    } catch (err) {
      console.error('Failed to load students for class:', err);
      setStudents([]);
    } finally {
      setIsLoadingStudents(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const studentColumns: Column<TeacherStudent>[] = [
    {
      key: 'roll_number',
      header: 'Roll #',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut tabular-nums">
          {row.roll_number ?? '—'}
        </span>
      ),
    },
    {
      key: 'admission_number',
      header: 'Admission #',
      render: row => (
        <span className="font-mono text-xs text-taupeMuted">
          {row.admission_number}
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
          <div className="text-xs text-taupe">Gender: {row.gender}</div>
        </div>
      ),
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
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Instructional Allocations</span>
            <Badge variant="walnut" size="sm" dot>Active Roster</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">My Classes & Sections</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Select an assigned classroom batch to inspect student rosters, roll numbers, and academic performance.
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

      {/* Main Grid: Left side classes list, Right side roster */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Assigned Classes List */}
        <div className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-walnut">Assigned Teaching Batches</h2>
          {isLoadingClasses ? (
            <div className="p-8 text-center text-xs text-taupe">Loading assigned classes...</div>
          ) : classes.length === 0 ? (
            <div className="p-8 text-center text-xs text-taupe bg-surface-white rounded-2xl border border-sandstone">
              No classes assigned to your faculty profile.
            </div>
          ) : (
            <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1">
              {classes.map((cls, idx) => {
                const isSelected =
                  selectedClass?.class_id === cls.class_id &&
                  selectedClass?.section_id === cls.section_id &&
                  selectedClass?.subject_id === cls.subject_id;

                return (
                  <div
                    key={`${cls.class_id}-${cls.section_id}-${cls.subject_id || idx}`}
                    onClick={() => handleSelectClass(cls)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-surface-white border-walnut shadow-sm ring-1 ring-walnut/20'
                        : 'bg-surface-white/60 hover:bg-surface-white border-sandstone'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-espresso text-sm">
                        {cls.class_name} • Section {cls.section_name}
                      </div>
                      <Badge variant={isSelected ? 'walnut' : 'neutral'} size="sm">
                        {cls.students_count} Students
                      </Badge>
                    </div>
                    <div className="text-xs text-taupe mt-1 flex items-center justify-between">
                      <span>{cls.subject_name}</span>
                      <ChevronRight className={`w-3.5 h-3.5 ${isSelected ? 'text-walnut' : 'text-taupeMuted'}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Selected Class Roster */}
        <div className="lg:col-span-2 space-y-4">
          {selectedClass ? (
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{selectedClass.class_name} — Section {selectedClass.section_name}</CardTitle>
                      <Badge variant="walnut" size="sm">{selectedClass.subject_name}</Badge>
                    </div>
                    <CardDescription>
                      Official student roster ({students.length} enrolled students)
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/educator/attendance?class_id=${selectedClass.class_id}&section_id=${selectedClass.section_id}`}>
                      <Button variant="primary" size="sm" leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}>
                        Take Attendance
                      </Button>
                    </Link>
                    <Link href={`/educator/homework?class_id=${selectedClass.class_id}&section_id=${selectedClass.section_id}`}>
                      <Button variant="secondary" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />}>
                        Assign HW
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={students}
                  columns={studentColumns}
                  keyExtractor={s => String(s.id)}
                  isLoading={isLoadingStudents}
                  emptyMessage="No students found in this section."
                />
              </CardContent>
            </Card>
          ) : (
            <div className="p-12 text-center text-xs text-taupe bg-surface-white rounded-2xl border border-sandstone">
              Select an assigned class on the left to view students.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
