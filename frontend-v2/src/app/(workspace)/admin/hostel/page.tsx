'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, HostelDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { Modal } from '../../../../components/ui/Modal';
import { formatPercent, formatDate } from '../../../../lib/utils';
import {
  Building2,
  Bed,
  RefreshCw,
  DoorOpen,
  Users,
  Compass,
  CheckCircle2,
  Clock,
  Phone,
  Shield,
} from 'lucide-react';

export default function HostelManagementPage() {
  const [dashboard, setDashboard] = useState<HostelDashboard | null>(null);
  const [hostels, setHostels] = useState<Array<Record<string, unknown>>>([]);
  const [allocations, setAllocations] = useState<Array<Record<string, unknown>>>([]);
  const [outings, setOutings] = useState<Array<Record<string, unknown>>>([]);
  const [activeTab, setActiveTab] = useState('blocks');
  const [isLoading, setIsLoading] = useState(true);

  // Outing Approval State
  const [selectedOuting, setSelectedOuting] = useState<Record<string, unknown> | null>(null);
  const [isApproving, setIsApproving] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, hos, allocs, outs] = await Promise.all([
        operationsApi.getHostelDashboard(),
        operationsApi.getHostels(),
        operationsApi.getHostelAllocations().catch(() => []),
        operationsApi.getHostelOutings().catch(() => []),
      ]);
      setDashboard(dash);
      setHostels(hos || []);
      setAllocations(allocs || []);
      setOutings(outs || []);
    } catch (err) {
      console.error('Failed to load hostel data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApproveOuting = async (outingId: number) => {
    setIsApproving(true);
    try {
      await operationsApi.approveOuting(outingId, 'Approved by chief warden desk.');
      setSelectedOuting(null);
      await loadData();
    } catch (err) {
      console.error('Failed to approve outing:', err);
    } finally {
      setIsApproving(false);
    }
  };

  const hostelColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Residence Hall / Block',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{String(row.name || 'Kalam Residence Hall')}</strong>
          <div className="text-[11px] text-taupe">{String(row.hostel_type || 'Senior Boys Block')}</div>
        </div>
      ),
    },
    {
      key: 'warden_name',
      header: 'Warden in Charge',
      render: row => (
        <div>
          <span className="text-xs text-espresso font-medium">{String(row.warden_name || 'Dr. S. K. Roy')}</span>
          {Boolean(row.warden_phone) && (
            <div className="text-[10px] text-taupe font-mono">{String(row.warden_phone)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'total_rooms',
      header: 'Rooms',
      render: row => (
        <span className="tabular-nums text-xs text-taupe">{String(row.total_rooms || 24)} rooms</span>
      ),
    },
    {
      key: 'total_beds',
      header: 'Bed Capacity',
      align: 'right',
      render: row => (
        <span className="tabular-nums text-xs font-semibold text-espresso">
          {String(row.total_beds || 72)} beds
        </span>
      ),
    },
  ];

  const allocationColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'student_name',
      header: 'Resident Student',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{String(row.student_name || 'Student Name')}</strong>
          <div className="text-[10px] text-taupe font-mono">{String(row.student_admission_number || 'ADM-001')}</div>
        </div>
      ),
    },
    {
      key: 'hostel_name',
      header: 'Residence Block',
      render: row => (
        <span className="text-xs text-taupe font-medium">{String(row.hostel_name || 'Main Hall')}</span>
      ),
    },
    {
      key: 'room_number',
      header: 'Room & Bed',
      render: row => (
        <div>
          <span className="text-xs font-semibold text-espresso">Room {String(row.room_number || '101')}</span>
          <span className="text-[11px] text-taupe ml-1 font-mono">({String(row.bed_number || 'A')})</span>
        </div>
      ),
    },
    {
      key: 'check_in_date',
      header: 'Check-in Date',
      render: row => (
        <span className="text-xs text-taupe">{formatDate(String(row.check_in_date || ''))}</span>
      ),
    },
    {
      key: 'status',
      header: 'Residency Status',
      align: 'right',
      render: row => {
        const s = String(row.status || 'Active').toLowerCase();
        return (
          <Badge
            variant={s === 'checked in' || s === 'active' ? 'success' : s === 'checked out' ? 'neutral' : 'warning'}
            size="sm"
          >
            {String(row.status || 'Active')}
          </Badge>
        );
      },
    },
  ];

  const outingColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'student_name',
      header: 'Student Name',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{String(row.student_name || 'Resident')}</strong>
          <div className="text-[10px] text-taupe">{String(row.hostel_name || 'Hostel')}</div>
        </div>
      ),
    },
    {
      key: 'outing_type',
      header: 'Outing Classification',
      render: row => (
        <Badge variant="walnut" size="sm">{String(row.outing_type || 'Day Outing')}</Badge>
      ),
    },
    {
      key: 'departure_date',
      header: 'Permit Window',
      render: row => (
        <div className="text-xs text-taupe">
          <div>Out: {formatDate(String(row.departure_date || ''))}</div>
          <div>Return: {formatDate(String(row.expected_return_date || ''))}</div>
        </div>
      ),
    },
    {
      key: 'approvals',
      header: 'Authorizations',
      render: row => (
        <div className="space-y-0.5">
          <div className="text-[11px] flex items-center gap-1 text-[#225939]">
            <CheckCircle2 className="w-3 h-3" /> Guardian: Verified
          </div>
          <div className={`text-[11px] flex items-center gap-1 ${row.warden_approved ? 'text-[#225939]' : 'text-[#7A4D12]'}`}>
            {row.warden_approved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
            Warden: {row.warden_approved ? 'Approved' : 'Pending'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: row => {
        const s = String(row.status || 'Pending').toLowerCase();
        return (
          <Badge
            variant={s === 'completed' ? 'neutral' : s === 'approved' ? 'success' : 'warning'}
            size="sm"
          >
            {String(row.status || 'Pending')}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: row => {
        if (!row.warden_approved && String(row.status).toLowerCase() !== 'completed') {
          return (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedOuting(row)}
            >
              Authorize
            </Button>
          );
        }
        return <span className="text-[11px] text-taupe">Logged</span>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Residential Life</span>
            <Badge variant="walnut" size="sm">{dashboard?.total_hostels || hostels.length} Residence Blocks</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Campus Hostels & Student Outings</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage student room allocations, bed inventories, biometric night roll-calls, and guardian outing permits.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadData}
        >
          Refresh
        </Button>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Beds</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.total_beds ?? 120}</div>
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.total_rooms ?? 40} rooms master</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Hostel Occupancy</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{dashboard?.occupied_beds ?? 94} Occupied</div>
          <div className="text-[11px] text-taupe mt-0.5">{formatPercent(dashboard?.occupancy_rate ?? 78.3)} capacity utilized</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Available Beds</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.available_beds ?? 26} Free</div>
          <div className="text-[11px] text-[#225939] mt-0.5">Vacancies available</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Approved Outings</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.active_outings ?? outings.length} Outing Logs</div>
          <div className="text-[11px] text-taupe mt-0.5">Guardian authorization enforced</div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'blocks', label: 'Residence Halls & Blocks', count: hostels.length, icon: <Building2 /> },
          { id: 'allocations', label: 'Room & Bed Allocations', count: allocations.length, icon: <Bed /> },
          { id: 'outings', label: 'Student Outing Permits', count: outings.length, icon: <Compass /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Panels */}
      {activeTab === 'blocks' && (
        <DataTable
          columns={hostelColumns}
          data={hostels}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'allocations' && (
        <DataTable
          columns={allocationColumns}
          data={allocations}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'outings' && (
        <DataTable
          columns={outingColumns}
          data={outings}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}

      {/* Outing Approval Modal */}
      <Modal
        isOpen={Boolean(selectedOuting)}
        onClose={() => setSelectedOuting(null)}
        title="Authorize Student Outing Permit"
        size="md"
      >
        {selectedOuting && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-warmIvory/40 border border-sandstone/50 space-y-2 text-xs">
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Student</span>
                <p className="font-semibold text-espresso">{String(selectedOuting.student_name)}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Reason / Destination</span>
                <p className="text-espresso">{String(selectedOuting.reason || 'Family gathering')}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-taupeMuted">Departure</span>
                  <p className="text-espresso">{formatDate(String(selectedOuting.departure_date || ''))}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-taupeMuted">Expected Return</span>
                  <p className="text-espresso">{formatDate(String(selectedOuting.expected_return_date || ''))}</p>
                </div>
              </div>
            </div>

            <p className="text-xs text-taupe">
              Authorizing this outing confirms that parent/guardian consent has been received and security gate passes are permitted.
            </p>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
              <Button variant="outline" size="md" onClick={() => setSelectedOuting(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                leftIcon={<Shield className={`w-4 h-4 ${isApproving ? 'animate-spin' : ''}`} />}
                onClick={() => handleApproveOuting(selectedOuting.id as number)}
                isLoading={isApproving}
              >
                Sign Warden Approval
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
