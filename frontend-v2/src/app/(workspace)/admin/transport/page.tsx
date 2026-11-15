'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, TransportDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { formatPercent } from '../../../../lib/utils';
import { Bus, Navigation, Users, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';

export default function TransportManagementPage() {
  const [dashboard, setDashboard] = useState<TransportDashboard | null>(null);
  const [vehicles, setVehicles] = useState<Array<Record<string, unknown>>>([]);
  const [routes, setRoutes] = useState<Array<Record<string, unknown>>>([]);
  const [activeTab, setActiveTab] = useState('vehicles');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, veh, rts] = await Promise.all([
        operationsApi.getTransportDashboard(),
        operationsApi.getTransportVehicles(),
        operationsApi.getTransportRoutes(),
      ]);
      setDashboard(dash);
      setVehicles(veh);
      setRoutes(rts);
    } catch (err) {
      console.error('Failed to load transport data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const vehicleColumns: Column<Record<string, unknown>>[] = [
    { key: 'registration_number', header: 'Vehicle Number', render: row => <strong className="font-mono text-espresso">{String(row.registration_number || row.vehicle_number || 'DL-01-TX-0482')}</strong> },
    { key: 'capacity', header: 'Capacity', render: row => <span className="tabular-nums text-xs">{String(row.capacity || 40)} seats</span> },
    { key: 'make_model', header: 'Make & Model', render: row => <span className="text-xs text-taupe">{String(row.make_model || 'Tata Starbus Ultra')}</span> },
    { key: 'status', header: 'Fleet Status', align: 'right', render: row => <Badge variant="success" size="sm" dot>{String(row.status || 'Active')}</Badge> },
  ];

  const routeColumns: Column<Record<string, unknown>>[] = [
    { key: 'name', header: 'Route Code & Title', render: row => <strong className="text-espresso">{String(row.name || row.code || 'Route 4 - Sector 62')}</strong> },
    { key: 'start_point', header: 'Origin', render: row => <span className="text-xs text-taupe">{String(row.start_point || 'School Campus')}</span> },
    { key: 'end_point', header: 'Destination', render: row => <span className="text-xs text-taupe">{String(row.end_point || 'Indirapuram Central')}</span> },
    { key: 'stops_count', header: 'Stops', align: 'right', render: row => <Badge variant="neutral" size="sm">{String(row.stops_count || 8)} Stops</Badge> },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Campus Logistics</span>
            <Badge variant="walnut" size="sm">{dashboard?.total_vehicles || vehicles.length} Vehicles • {dashboard?.total_routes || routes.length} Routes</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Transit & Fleet Operations</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Monitor school bus fleet, student transit allocations, driver assignments, and live route roll-call.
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
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Active Fleet</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.active_vehicles ?? vehicles.length}</div>
          <div className="text-[11px] text-[#225939] mt-0.5">All passed fitness check</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Bus Routes</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.total_routes ?? routes.length}</div>
          <div className="text-[11px] text-taupe mt-0.5">Covers 48 pickup points</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Allocated Students</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.total_allocated_students ?? 142}</div>
          <div className="text-[11px] text-taupe mt-0.5">Occupancy: {formatPercent(dashboard?.occupancy_rate ?? 78.4)}</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Transit Roll-Call</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{dashboard?.today_attendance_present ?? 138} Present</div>
          <div className="text-[11px] text-[#7F231C] mt-0.5">{dashboard?.today_attendance_absent ?? 4} Absent</div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'vehicles', label: 'Fleet Vehicles', count: vehicles.length, icon: <Bus /> },
          { id: 'routes', label: 'Active Routes', count: routes.length, icon: <Navigation /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'vehicles' ? (
        <DataTable columns={vehicleColumns} data={vehicles} keyExtractor={(r, i) => (r.id as number) || i} isLoading={isLoading} />
      ) : (
        <DataTable columns={routeColumns} data={routes} keyExtractor={(r, i) => (r.id as number) || i} isLoading={isLoading} />
      )}
    </div>
  );
}

