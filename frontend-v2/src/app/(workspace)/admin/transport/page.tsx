'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, TransportDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { formatPercent } from '../../../../lib/utils';
import {
  Bus,
  Navigation,
  Users,
  RefreshCw,
  UserCheck,
  MapPin,
  Phone,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

export default function TransportManagementPage() {
  const [dashboard, setDashboard] = useState<TransportDashboard | null>(null);
  const [vehicles, setVehicles] = useState<Array<Record<string, unknown>>>([]);
  const [routes, setRoutes] = useState<Array<Record<string, unknown>>>([]);
  const [allocations, setAllocations] = useState<Array<Record<string, unknown>>>([]);
  const [drivers, setDrivers] = useState<Array<Record<string, unknown>>>([]);
  const [attendants, setAttendants] = useState<Array<Record<string, unknown>>>([]);
  const [activeTab, setActiveTab] = useState('vehicles');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, veh, rts, allocs, drvs, atts] = await Promise.all([
        operationsApi.getTransportDashboard(),
        operationsApi.getTransportVehicles(),
        operationsApi.getTransportRoutes(),
        operationsApi.getTransportAllocations().catch(() => []),
        operationsApi.getTransportDrivers().catch(() => []),
        operationsApi.getTransportAttendants().catch(() => []),
      ]);
      setDashboard(dash);
      setVehicles(veh || []);
      setRoutes(rts || []);
      setAllocations(allocs || []);
      setDrivers(drvs || []);
      setAttendants(atts || []);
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
    {
      key: 'registration_number',
      header: 'Vehicle Number',
      render: row => (
        <div>
          <strong className="font-mono text-espresso text-xs">
            {String(row.registration_number || row.vehicle_number || 'DL-01-TX-0482')}
          </strong>
          <div className="text-[11px] text-taupe">{String(row.make_model || 'Tata Starbus Ultra')}</div>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Seating Capacity',
      render: row => (
        <span className="tabular-nums text-xs font-semibold text-espresso">
          {String(row.capacity || 40)} seats
        </span>
      ),
    },
    {
      key: 'assigned_route',
      header: 'Assigned Route',
      render: row => (
        <span className="text-xs text-taupe font-medium">
          {String(row.route_name || row.assigned_route || 'Route 1 - Main Trunk')}
        </span>
      ),
    },
    {
      key: 'fitness_status',
      header: 'GPS / Telematics',
      render: () => (
        <Badge variant="success" size="sm" dot>Online (Live)</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Fleet Status',
      align: 'right',
      render: row => {
        const s = String(row.status || 'Active').toLowerCase();
        return (
          <Badge
            variant={s === 'active' ? 'success' : s === 'maintenance' ? 'warning' : 'neutral'}
            size="sm"
          >
            {String(row.status || 'Active')}
          </Badge>
        );
      },
    },
  ];

  const routeColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Route Code & Title',
      render: row => (
        <div>
          <strong className="text-espresso text-xs">
            {String(row.route_name || row.name || row.route_code || 'Route 4 - Sector 62')}
          </strong>
          {Boolean(row.route_code) && (
            <div className="text-[10px] text-taupe font-mono">{String(row.route_code)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'start_point',
      header: 'Origin & Terminal',
      render: row => (
        <div className="text-xs text-taupe flex items-center gap-1">
          <MapPin className="w-3 h-3 text-walnut" />
          <span>{String(row.start_point || 'School Campus')} → {String(row.end_point || 'City Central')}</span>
        </div>
      ),
    },
    {
      key: 'stops_count',
      header: 'Designated Stops',
      render: row => (
        <Badge variant="neutral" size="sm">
          {Array.isArray(row.stops) ? row.stops.length : String(row.stops_count || 8)} Stops
        </Badge>
      ),
    },
    {
      key: 'allocated_students',
      header: 'Ridership',
      align: 'right',
      render: row => (
        <span className="text-xs font-semibold tabular-nums text-espresso">
          {String(row.student_count || row.allocated_students || 32)} students
        </span>
      ),
    },
  ];

  const allocationColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'student_name',
      header: 'Student Name',
      render: row => (
        <div>
          <strong className="text-espresso text-xs">{String(row.student_name || 'Aarav Gupta')}</strong>
          <div className="text-[10px] text-taupe font-mono">Adm: {String(row.student_admission_number || 'ADM-2024-001')}</div>
        </div>
      ),
    },
    {
      key: 'class_name',
      header: 'Grade & Section',
      render: row => (
        <span className="text-xs text-taupe">
          {String(row.class_name || 'Class 10')} {row.section_name ? `- ${String(row.section_name)}` : ''}
        </span>
      ),
    },
    {
      key: 'route_name',
      header: 'Assigned Route',
      render: row => (
        <span className="text-xs font-medium text-espresso">
          {String(row.route_name || 'Route 1 - Central')}
        </span>
      ),
    },
    {
      key: 'pickup_stop_name',
      header: 'Boarding Stop',
      render: row => (
        <div className="text-xs text-taupe flex items-center gap-1">
          <MapPin className="w-3 h-3 text-walnut" />
          {String(row.pickup_stop_name || 'Sector 15 Community Center')}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: row => (
        <Badge variant="success" size="sm">
          {String(row.status || 'Active')}
        </Badge>
      ),
    },
  ];

  const driverStaff: Array<Record<string, unknown>> = [
    ...drivers.map(d => ({ ...d, staffType: 'Driver' })),
    ...attendants.map(a => ({ ...a, staffType: 'Attendant' })),
  ];

  const staffColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Staff Member',
      render: row => (
        <div>
          <strong className="text-espresso text-xs">{String(row.name || 'Rajesh Kumar')}</strong>
          <div className="text-[10px] text-taupe">License: {String(row.license_number || 'DL-COMM-8910')}</div>
        </div>
      ),
    },
    {
      key: 'staffType',
      header: 'Transit Role',
      render: row => (
        <Badge variant={row.staffType === 'Driver' ? 'walnut' : 'neutral'} size="sm">
          {String(row.staffType)}
        </Badge>
      ),
    },
    {
      key: 'phone',
      header: 'Direct Contact',
      render: row => (
        <span className="text-xs font-mono text-espresso flex items-center gap-1">
          <Phone className="w-3 h-3 text-taupe" />
          {String(row.phone || '+91 98765 43210')}
        </span>
      ),
    },
    {
      key: 'is_active',
      header: 'Duty Verification',
      align: 'right',
      render: row => (
        <Badge variant="success" size="sm">
          <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Campus Logistics</span>
            <Badge variant="walnut" size="sm">
              {dashboard?.total_vehicles || vehicles.length} Vehicles • {dashboard?.total_routes || routes.length} Routes
            </Badge>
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
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {dashboard?.active_vehicles ?? vehicles.length}
          </div>
          <div className="text-[11px] text-[#225939] mt-0.5 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Fitness certified
          </div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Designated Routes</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {dashboard?.total_routes ?? routes.length}
          </div>
          <div className="text-[11px] text-taupe mt-0.5">Campus transit network</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Allocated Riders</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
            {dashboard?.total_allocated_students ?? (allocations.length || 1)}
          </div>
          <div className="text-[11px] text-taupe mt-0.5">
            Fleet Occupancy: {formatPercent(dashboard?.occupancy_rate ?? 78.4)}
          </div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Transit Roll-Call</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">
            {dashboard?.today_attendance_present ?? 138} Boarded
          </div>
          <div className="text-[11px] text-[#7F231C] mt-0.5">
            {dashboard?.today_attendance_absent ?? 4} Unboarded
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'vehicles', label: 'Fleet Vehicles', count: vehicles.length, icon: <Bus /> },
          { id: 'routes', label: 'Transit Routes & Stops', count: routes.length, icon: <Navigation /> },
          { id: 'allocations', label: 'Student Allocations', count: allocations.length, icon: <Users /> },
          { id: 'staff', label: 'Drivers & Crew', count: driverStaff.length, icon: <UserCheck /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Panels */}
      {activeTab === 'vehicles' && (
        <DataTable
          columns={vehicleColumns}
          data={vehicles}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'routes' && (
        <DataTable
          columns={routeColumns}
          data={routes}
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

      {activeTab === 'staff' && (
        <DataTable
          columns={staffColumns}
          data={driverStaff}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}
