'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { admissionsApi, AdmissionApplication } from '../../../../lib/api/admissions.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Drawer } from '../../../../components/ui/Drawer';
import { useToast } from '../../../../components/ui/Toast';
import { formatDate } from '../../../../lib/utils';
import { UserPlus, Search, RefreshCw, Phone, CheckCircle2, XCircle, ArrowRight, FileCheck } from 'lucide-react';

export default function AdmissionsPage() {
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');

  // Selected application drawer state
  const [selectedApp, setSelectedApp] = useState<AdmissionApplication | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const { success, error: toastError } = useToast();

  const loadApplications = async () => {
    setIsLoading(true);
    try {
      const data = await admissionsApi.getApplications();
      setApplications(data);
    } catch (err) {
      console.error('Failed to load admissions:', err);
      toastError('Fetch Error', 'Failed to retrieve admission applications.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const filteredApps = useMemo(() => {
    return applications.filter(a => {
      const name = `${a.first_name || ''} ${a.last_name || ''}`.toLowerCase();
      const num = (a.application_number || '').toLowerCase();
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch = !q || name.includes(q) || num.includes(q);
      const matchesStage = stageFilter === 'ALL' || (a.current_stage || '').toLowerCase() === (stageFilter || '').toLowerCase();
      return matchesSearch && matchesStage;
    });
  }, [applications, searchQuery, stageFilter]);

  const handleStageAdvance = async (newStage: string) => {
    if (!selectedApp) return;
    setIsUpdating(true);
    try {
      await admissionsApi.updateStage(selectedApp.id, newStage, `Advanced to ${newStage}`);
      success('Stage Updated', `Application advanced to ${newStage}`);
      setIsDrawerOpen(false);
      loadApplications();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update stage.';
      toastError('Update Error', msg);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleStatusUpdate = async (status: string) => {
    if (!selectedApp) return;
    setIsUpdating(true);
    try {
      await admissionsApi.updateStatus(selectedApp.id, status, `Application status set to ${status}`);
      success('Status Changed', `Application marked as ${status}`);
      setIsDrawerOpen(false);
      loadApplications();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update status.';
      toastError('Status Error', msg);
    } finally {
      setIsUpdating(false);
    }
  };

  const columns: Column<AdmissionApplication>[] = [
    {
      key: 'application_number',
      header: 'App Number',
      render: row => <span className="font-mono text-xs font-semibold text-walnut">{row.application_number}</span>,
    },
    {
      key: 'applicant',
      header: 'Applicant Name',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{row.first_name} {row.last_name}</div>
          <div className="text-[11px] text-taupe">{row.gender} • Applying for Class: {row.applying_for_class || 'Grade 1'}</div>
        </div>
      ),
    },
    {
      key: 'parent_name',
      header: 'Parent / Contact',
      render: row => (
        <div>
          <div className="font-medium text-espresso">{row.parent_name}</div>
          <div className="text-[11px] text-taupe font-mono flex items-center gap-1">
            <Phone className="w-3 h-3 text-taupeMuted" /> {row.primary_phone}
          </div>
        </div>
      ),
    },
    {
      key: 'current_stage',
      header: 'Funnel Stage',
      render: row => (
        <Badge variant="walnut" size="sm">
          {row.current_stage || 'Applied'}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: row => {
        const s = (row.status || 'Pending').toLowerCase();
        return (
          <Badge
            variant={s === 'accepted' ? 'success' : s === 'rejected' ? 'error' : 'neutral'}
            size="sm"
            dot
          >
            {row.status || 'Pending'}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: row => (
        <Button
          variant="outline"
          size="sm"
          onClick={e => {
            e.stopPropagation();
            setSelectedApp(row);
            setIsDrawerOpen(true);
          }}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Enrollment Pipeline</span>
            <Badge variant="walnut" size="sm">
              {applications.length} Inquiries / Applications
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Admissions Funnel</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Monitor applicant progression from initial inquiry through document verification, interviews, and final enrollment.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadApplications}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search applicant or app number…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['ALL', 'Applied', 'Document Verification', 'Entrance Test', 'Interview', 'Accepted'].map(stg => (
            <button
              key={stg}
              onClick={() => setStageFilter(stg)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                stageFilter === stg
                  ? 'bg-walnut text-white font-semibold'
                  : 'bg-sandstoneLight/30 text-taupe hover:text-espresso'
              }`}
            >
              {stg}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={filteredApps}
        keyExtractor={row => row.id}
        isLoading={isLoading}
        onRowClick={row => {
          setSelectedApp(row);
          setIsDrawerOpen(true);
        }}
      />

      {/* Application Review Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={selectedApp ? `Application: ${selectedApp.application_number}` : 'Application File'}
        description={selectedApp ? `${selectedApp.first_name} ${selectedApp.last_name}` : undefined}
        size="md"
        footer={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<XCircle className="w-3.5 h-3.5" />}
              disabled={isUpdating}
              onClick={() => handleStatusUpdate('Rejected')}
            >
              Reject
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              disabled={isUpdating}
              onClick={() => handleStatusUpdate('Accepted')}
            >
              Accept Applicant
            </Button>
          </div>
        }
      >
        {selectedApp && (
          <div className="space-y-6 text-xs">
            {/* Current Stage Pill */}
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline flex items-center justify-between">
              <div>
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Active Funnel Stage</span>
                <span className="text-sm font-semibold text-espresso">{selectedApp.current_stage || 'Applied'}</span>
              </div>
              <Badge variant="walnut" dot>{selectedApp.status}</Badge>
            </div>

            {/* Applicant Details */}
            <div className="p-4 bg-surface-white rounded-xl border border-hairline space-y-2">
              <span className="font-semibold uppercase tracking-wider text-taupeMuted text-[10px] block">
                Candidate Information
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-taupeMuted">Full Name:</span> <strong className="text-espresso">{selectedApp.first_name} {selectedApp.last_name}</strong></div>
                <div><span className="text-taupeMuted">Date of Birth:</span> <strong className="text-espresso">{selectedApp.date_of_birth}</strong></div>
                <div><span className="text-taupeMuted">Gender:</span> <strong className="text-espresso">{selectedApp.gender}</strong></div>
                <div><span className="text-taupeMuted">Applying For:</span> <strong className="text-espresso">{selectedApp.applying_for_class || 'Class 1'}</strong></div>
                <div><span className="text-taupeMuted">Guardian:</span> <strong className="text-espresso">{selectedApp.parent_name}</strong></div>
                <div><span className="text-taupeMuted">Phone:</span> <strong className="text-espresso font-mono">{selectedApp.primary_phone}</strong></div>
              </div>
            </div>

            {/* Stage Progression Action Bar */}
            <div className="p-4 bg-sandstoneLight/20 rounded-xl border border-hairline space-y-2">
              <span className="font-semibold uppercase tracking-wider text-taupeMuted text-[10px] block">
                Progress Stage
              </span>
              <div className="flex flex-wrap gap-2">
                {['Document Verification', 'Entrance Test', 'Interview', 'Accepted'].map(nextStage => (
                  <button
                    key={nextStage}
                    disabled={isUpdating || selectedApp.current_stage === nextStage}
                    onClick={() => handleStageAdvance(nextStage)}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-white hover:bg-sandstoneLight/30 border border-hairline text-espresso font-medium text-xs transition-colors flex items-center gap-1.5 pressable disabled:opacity-50"
                  >
                    <span>Advance to {nextStage}</span>
                    <ArrowRight className="w-3 h-3 text-taupe" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

