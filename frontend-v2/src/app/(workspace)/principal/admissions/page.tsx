'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { principalApi } from '../../../../lib/api/principal.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Modal } from '../../../../components/ui/Modal';
import { UserCheck, Search, RefreshCw, FileText, Calendar, Phone, Mail, CheckCircle2, Clock } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function PrincipalAdmissionsPage() {
  const [admissions, setAdmissions] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedApplicant, setSelectedApplicant] = useState<Record<string, unknown> | null>(null);

  const loadAdmissions = async () => {
    setIsLoading(true);
    try {
      const data = await principalApi.getAdmissions();
      setAdmissions(data);
    } catch (err) {
      console.error('Failed to load admissions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdmissions();
  }, []);

  const stats = useMemo(() => {
    const total = admissions.length;
    const pending = admissions.filter(a => String(a.status || '').toUpperCase() === 'PENDING' || String(a.status || '').toUpperCase() === 'SUBMITTED').length;
    const approved = admissions.filter(a => String(a.status || '').toUpperCase() === 'APPROVED').length;
    const rejected = admissions.filter(a => String(a.status || '').toUpperCase() === 'REJECTED').length;
    return { total, pending, approved, rejected };
  }, [admissions]);

  const filteredAdmissions = useMemo(() => {
    return admissions.filter(item => {
      const name = `${item.first_name || ''} ${item.last_name || ''}`.toLowerCase();
      const appNum = String(item.application_number || '').toLowerCase();
      const parent = String(item.parent_name || '').toLowerCase();
      const query = searchQuery.toLowerCase();
      const matchesSearch = name.includes(query) || appNum.includes(query) || parent.includes(query);

      const status = String(item.status || '').toUpperCase();
      const matchesStatus = statusFilter === 'ALL' || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [admissions, searchQuery, statusFilter]);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'application_number',
      header: 'App #',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut">
          {String(row.application_number || `ADM-${row.id}`)}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Applicant Name',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">
            {String(row.first_name || '')} {String(row.last_name || '')}
          </div>
          <div className="text-xs text-taupe">
            Gender: {String(row.gender || '—')} • DOB: {row.date_of_birth ? formatDate(String(row.date_of_birth)) : '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'parent_info',
      header: 'Parent / Guardian',
      render: row => (
        <div className="text-xs">
          <div className="text-espresso font-medium">{String(row.parent_name || '—')}</div>
          <div className="text-taupeMuted">{String(row.parent_phone || row.parent_email || '—')}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Application Status',
      render: row => {
        const s = String(row.status || '').toUpperCase();
        if (s === 'APPROVED') return <Badge variant="success" size="sm">Approved</Badge>;
        if (s === 'REJECTED') return <Badge variant="error" size="sm">Rejected</Badge>;
        if (s === 'UNDER_REVIEW') return <Badge variant="warning" size="sm">Under Review</Badge>;
        return <Badge variant="neutral" size="sm">{s || 'Submitted'}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: row => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedApplicant(row)}
        >
          View Dossier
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Enrollment & Intake</span>
            <Badge variant="walnut" size="sm" dot>Academic Session</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Admissions Oversight & Approvals</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Review new student intake applications, monitor processing stages, and oversee admissions workflow.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadAdmissions}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Sync Intake
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Total Inquiries</span>
              <FileText className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">{stats.total}</div>
            <div className="text-xs text-taupe mt-1">Across all standards</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Pending Review</span>
              <Clock className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">{stats.pending}</div>
            <div className="text-xs text-taupe mt-1">Awaiting decision</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Approved</span>
              <CheckCircle2 className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">{stats.approved}</div>
            <div className="text-xs text-taupe mt-1">Ready for enrollment</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Declined / Withdrawn</span>
              <UserCheck className="w-4 h-4 text-[#7F231C]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">{stats.rejected}</div>
            <div className="text-xs text-taupe mt-1">Ineligible or rejected</div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Admissions Register</CardTitle>
              <CardDescription>Verified applicants with parent details and review status</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search name, phone, app #..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter applications by status"
                className="text-xs bg-surface-white border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredAdmissions}
            columns={columns}
            keyExtractor={row => String(row.id || Math.random())}
            isLoading={isLoading}
            emptyMessage="No admissions applications found matching criteria."
          />
        </CardContent>
      </Card>

      {/* Applicant Detail Modal */}
      {selectedApplicant && (
        <Modal
          isOpen={!!selectedApplicant}
          onClose={() => setSelectedApplicant(null)}
          title={`Applicant: ${String(selectedApplicant.first_name || '')} ${String(selectedApplicant.last_name || '')}`}
          description={`Application Reference: ${String(selectedApplicant.application_number || `ADM-${selectedApplicant.id}`)}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 bg-surface-ground rounded-xl border border-sandstone">
              <div>
                <span className="text-taupeMuted block">Gender</span>
                <span className="font-semibold text-espresso">{String(selectedApplicant.gender || '—')}</span>
              </div>
              <div>
                <span className="text-taupeMuted block">Date of Birth</span>
                <span className="font-semibold text-espresso">
                  {selectedApplicant.date_of_birth ? formatDate(String(selectedApplicant.date_of_birth)) : '—'}
                </span>
              </div>
              <div>
                <span className="text-taupeMuted block">Blood Group</span>
                <span className="font-semibold text-espresso">{String(selectedApplicant.blood_group || '—')}</span>
              </div>
              <div>
                <span className="text-taupeMuted block">Nationality / Category</span>
                <span className="font-semibold text-espresso">
                  {String(selectedApplicant.nationality || 'Indian')} ({String(selectedApplicant.category || 'General')})
                </span>
              </div>
            </div>

            <div className="p-4 bg-surface-ground rounded-xl border border-sandstone space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-walnut block">Parent / Guardian Information</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-taupeMuted block">Guardian Name</span>
                  <span className="font-semibold text-espresso">{String(selectedApplicant.parent_name || '—')}</span>
                </div>
                <div>
                  <span className="text-taupeMuted block">Contact Number</span>
                  <span className="font-semibold text-espresso">{String(selectedApplicant.parent_phone || '—')}</span>
                </div>
              </div>
              <div>
                <span className="text-taupeMuted block">Email Address</span>
                <span className="font-semibold text-espresso">{String(selectedApplicant.parent_email || '—')}</span>
              </div>
              <div>
                <span className="text-taupeMuted block">Residential Address</span>
                <span className="font-semibold text-espresso">
                  {String(selectedApplicant.address || '—')}, {String(selectedApplicant.city || '')} {String(selectedApplicant.postal_code || '')}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedApplicant(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
