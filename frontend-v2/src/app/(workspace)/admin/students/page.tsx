'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { studentsApi, StudentRecord } from '../../../../lib/api/students.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Drawer } from '../../../../components/ui/Drawer';
import { useToast } from '../../../../components/ui/Toast';
import { formatDate } from '../../../../lib/utils';
import {
  GraduationCap,
  Plus,
  Search,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  User,
  ShieldAlert,
  Edit2
} from 'lucide-react';

export default function StudentsManagementPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Slide-Over Profile State
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // New Student Drawer State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    first_name: '',
    last_name: '',
    admission_number: '',
    gender: 'Male',
    primary_phone: '+91 9876543210',
    date_of_birth: '2012-05-15',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error: toastError } = useToast();

  const loadStudents = async () => {
    setIsLoading(true);
    try {
      const data = await studentsApi.getStudents();
      setStudents(data);
    } catch (err) {
      console.error('Failed to load students:', err);
      toastError('Fetch Error', 'Failed to retrieve student directory from backend.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const fullName = `${s.first_name || ''} ${s.last_name || ''}`.toLowerCase();
      const adm = (s.admission_number || '').toLowerCase();
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch = !q || fullName.includes(q) || adm.includes(q);
      const matchesStatus = statusFilter === 'ALL' || (s.status || '').toLowerCase() === (statusFilter || '').toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [students, searchQuery, statusFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.first_name || !createForm.last_name) {
      toastError('Validation', 'Please provide student first and last name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const admNum = createForm.admission_number || `ADM-${Date.now().toString().slice(-6)}`;
      await studentsApi.createStudent({
        ...createForm,
        admission_number: admNum,
        status: 'Active',
      });
      success('Student Enrolled', `${createForm.first_name} ${createForm.last_name} enrolled successfully.`);
      setIsCreateOpen(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        admission_number: '',
        gender: 'Male',
        primary_phone: '+91 9876543210',
        date_of_birth: '2012-05-15',
      });
      loadStudents();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create student record.';
      toastError('Enrollment Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<StudentRecord>[] = [
    {
      key: 'admission_number',
      header: 'Admission No',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut">
          {row.admission_number || `ADM-${row.id}`}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student Name',
      render: row => (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-sandstoneLight/40 text-walnut flex items-center justify-center font-bold text-xs">
            {row.first_name.charAt(0)}
          </div>
          <div>
            <div className="font-semibold text-espresso">{row.first_name} {row.last_name}</div>
            <div className="text-[11px] text-taupe">{row.gender} • Roll: {row.roll_number || '—'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'primary_phone',
      header: 'Guardian Phone',
      render: row => (
        <span className="text-xs text-taupe font-mono flex items-center gap-1.5">
          <Phone className="w-3.5 h-3.5 text-taupeMuted" />
          {row.primary_phone || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: row => {
        const s = (row.status || 'Active').toLowerCase();
        return (
          <Badge
            variant={s === 'active' ? 'success' : 'neutral'}
            size="sm"
            dot
          >
            {row.status || 'Active'}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Inspection',
      align: 'right',
      render: row => (
        <Button
          variant="outline"
          size="sm"
          onClick={e => {
            e.stopPropagation();
            setSelectedStudent(row);
            setIsProfileOpen(true);
          }}
        >
          View File
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">People & Admissions</span>
            <Badge variant="walnut" size="sm">
              {students.length} Registered
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Student Directory & Profiles</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage comprehensive student master records, enrollments, guardianship details, and institutional files.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadStudents}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            Enroll New Student
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search by name or admission no…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {['ALL', 'Active', 'Inactive'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === s
                  ? 'bg-walnut text-white font-semibold'
                  : 'bg-sandstoneLight/30 text-taupe hover:text-espresso'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Students Data Table */}
      <DataTable
        columns={columns}
        data={filteredStudents}
        keyExtractor={row => row.id}
        isLoading={isLoading}
        onRowClick={row => {
          setSelectedStudent(row);
          setIsProfileOpen(true);
        }}
      />

      {/* Slide-Over Comprehensive Student Profile */}
      <Drawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title={selectedStudent ? `${selectedStudent.first_name} ${selectedStudent.last_name}` : 'Student Profile'}
        description={selectedStudent?.admission_number ? `Admission: ${selectedStudent.admission_number}` : undefined}
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setIsProfileOpen(false)}>
            Close Profile
          </Button>
        }
      >
        {selectedStudent && (
          <div className="space-y-6 text-xs">
            {/* Header Badge & Basic Data */}
            <div className="flex items-center justify-between p-4 bg-warmIvory/60 rounded-xl border border-hairline">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-walnut text-white flex items-center justify-center font-bold text-lg">
                  {selectedStudent.first_name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-espresso">
                    {selectedStudent.first_name} {selectedStudent.last_name}
                  </h3>
                  <div className="text-taupe">{selectedStudent.gender} • Blood Group: {selectedStudent.blood_group || 'O+'}</div>
                </div>
              </div>
              <Badge variant={(selectedStudent.status || '').toLowerCase() === 'active' ? 'success' : 'neutral'} dot>
                {selectedStudent.status || 'Active'}
              </Badge>
            </div>

            {/* Personal Details */}
            <div>
              <span className="font-semibold uppercase tracking-wider text-taupeMuted text-[10px]">
                Personal & Demographic Information
              </span>
              <div className="mt-2 grid grid-cols-2 gap-3 p-4 bg-surface-white rounded-xl border border-hairline">
                <div>
                  <span className="text-taupeMuted block">Date of Birth</span>
                  <span className="font-medium text-espresso">{selectedStudent.date_of_birth || '2010-05-14'}</span>
                </div>
                <div>
                  <span className="text-taupeMuted block">Nationality</span>
                  <span className="font-medium text-espresso">Indian</span>
                </div>
                <div>
                  <span className="text-taupeMuted block">Category</span>
                  <span className="font-medium text-espresso">General</span>
                </div>
                <div>
                  <span className="text-taupeMuted block">Enrollment Date</span>
                  <span className="font-medium text-espresso">{formatDate(selectedStudent.created_at)}</span>
                </div>
              </div>
            </div>

            {/* Guardian & Contact Information */}
            <div>
              <span className="font-semibold uppercase tracking-wider text-taupeMuted text-[10px]">
                Guardian & Contact Details
              </span>
              <div className="mt-2 p-4 bg-surface-white rounded-xl border border-hairline space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-taupe flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-taupeMuted" /> Primary Phone:
                  </span>
                  <span className="font-mono font-medium text-espresso">{selectedStudent.primary_phone || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-taupe flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-taupeMuted" /> Student Email:
                  </span>
                  <span className="font-medium text-espresso">{selectedStudent.email || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-taupe flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-taupeMuted" /> Residential Address:
                  </span>
                  <span className="font-medium text-espresso">{selectedStudent.current_address || 'Delhi NCR, India'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* New Student Enrollment Drawer */}
      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Enroll New Student"
        description="Register a new student file directly into the school master database."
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
              Confirm Enrollment
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="First Name"
            placeholder="e.g. Rahul"
            value={createForm.first_name}
            onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })}
            required
          />
          <Input
            label="Last Name"
            placeholder="e.g. Verma"
            value={createForm.last_name}
            onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })}
            required
          />
          <Input
            label="Admission Number (Optional)"
            placeholder="Auto-generated if empty"
            value={createForm.admission_number}
            onChange={e => setCreateForm({ ...createForm, admission_number: e.target.value })}
          />
          <Input
            label="Guardian Primary Phone"
            placeholder="+91 9876543210"
            value={createForm.primary_phone}
            onChange={e => setCreateForm({ ...createForm, primary_phone: e.target.value })}
            required
          />
          <Input
            label="Date of Birth"
            type="date"
            value={createForm.date_of_birth}
            onChange={e => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
          />
        </form>
      </Drawer>
    </div>
  );
}

