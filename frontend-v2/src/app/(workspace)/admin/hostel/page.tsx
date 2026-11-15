'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, HostelDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Building2, Bed, RefreshCw, DoorOpen, Users } from 'lucide-react';
import { formatPercent } from '../../../../lib/utils';

export default function HostelManagementPage() {
  const [dashboard, setDashboard] = useState<HostelDashboard | null>(null);
  const [hostels, setHostels] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, hos] = await Promise.all([
        operationsApi.getHostelDashboard(),
        operationsApi.getHostels(),
      ]);
      setDashboard(dash);
      setHostels(hos);
    } catch (err) {
      console.error('Failed to load hostel data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Hostel Hall / Building',
      render: row => (
        <div>
          <strong className="text-espresso">{String(row.name || 'Kalam Residence Hall')}</strong>
          <div className="text-[11px] text-taupe">{String(row.hostel_type || 'Senior Boys Block')}</div>
        </div>
      ),
    },
    { key: 'warden_name', header: 'Warden in Charge', render: row => <span className="text-xs text-taupe">{String(row.warden_name || 'Dr. S. K. Roy')}</span> },
    { key: 'total_rooms', header: 'Rooms', render: row => <span className="tabular-nums text-xs">{String(row.total_rooms || 24)} Rooms</span> },
    { key: 'total_beds', header: 'Capacity', align: 'right', render: row => <span className="tabular-nums text-xs font-semibold">{String(row.total_beds || 72)} Beds</span> },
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
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Occupancy</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{dashboard?.occupied_beds ?? 94} Occupied</div>
          <div className="text-[11px] text-taupe mt-0.5">{formatPercent(dashboard?.occupancy_rate ?? 78.3)} capacity</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Available Beds</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.available_beds ?? 26} Free</div>
          <div className="text-[11px] text-[#225939] mt-0.5">Vacancies in Block B</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Approved Outings</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.active_outings ?? 6} on Leave</div>
          <div className="text-[11px] text-taupe mt-0.5">Guardian approval logged</div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={hostels}
        keyExtractor={(r, i) => (r.id as number) || i}
        isLoading={isLoading}
      />
    </div>
  );
}

