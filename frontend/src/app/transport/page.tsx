"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  transportApi,
  TransportDashboardData,
  VehicleData,
  TransportRouteData,
  DriverData,
  AttendantData,
  TransportAllocationData,
  TransportAttendanceData,
  VehicleLocationData,
  api,
  StudentItem,
} from "@/lib/api";
import {
  Bus,
  MapPin,
  Users,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Plus,
  Loader2,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Phone,
  Shield,
  Compass,
  ArrowRight,
  UserCheck,
  Calendar,
  X
} from "lucide-react";

export default function TransportPage() {
  const [activeTab, setActiveTab] = useState<"fleet" | "routes" | "allocations" | "attendance" | "tracking">("fleet");
  const [dashboard, setDashboard] = useState<TransportDashboardData | null>(null);
  const [vehicles, setVehicles] = useState<VehicleData[]>([]);
  const [routes, setRoutes] = useState<TransportRouteData[]>([]);
  const [drivers, setDrivers] = useState<DriverData[]>([]);
  const [attendants, setAttendants] = useState<AttendantData[]>([]);
  const [allocations, setAllocations] = useState<TransportAllocationData[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<TransportAttendanceData[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [showAllocModal, setShowAllocModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms
  const [vehicleForm, setVehicleForm] = useState({
    registration_number: "",
    vehicle_type: "Bus",
    make_model: "",
    seating_capacity: 30,
    driver_id: 0,
    attendant_id: 0,
    status: "Active"
  });

  const [routeForm, setRouteForm] = useState({
    route_name: "",
    route_code: "",
    start_point: "",
    destination: "",
    distance_km: 10,
    vehicle_id: 0,
    driver_id: 0,
    attendant_id: 0,
    stops: [
      { stop_name: "Central Stop", stop_order: 1, pickup_time: "07:15 AM", drop_time: "02:45 PM", fare: 1500 },
      { stop_name: "Campus Gate", stop_order: 2, pickup_time: "07:55 AM", drop_time: "02:15 PM", fare: 1800 },
    ]
  });

  const [allocForm, setAllocForm] = useState({
    student_id: 0,
    route_id: 0,
    pickup_stop_id: 0,
    drop_stop_id: 0,
    fee_amount: 1800
  });

  // Tracking state
  const [selectedVehicleForTracking, setSelectedVehicleForTracking] = useState<number | null>(null);
  const [currentLocation, setCurrentLocation] = useState<VehicleLocationData | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [dashRes, vehRes, rRes, dRes, attRes, allocRes] = await Promise.all([
        transportApi.getDashboard().catch(() => null),
        transportApi.getVehicles().catch(() => []),
        transportApi.getRoutes().catch(() => []),
        transportApi.getDrivers().catch(() => []),
        transportApi.getAttendants().catch(() => []),
        transportApi.getAllocations().catch(() => []),
      ]);

      setDashboard(dashRes);
      setVehicles(vehRes || []);
      setRoutes(rRes || []);
      setDrivers(dRes || []);
      setAttendants(attRes || []);
      setAllocations(allocRes || []);

      if (vehRes && vehRes.length > 0 && !selectedVehicleForTracking) {
        setSelectedVehicleForTracking(vehRes[0].id);
      }

      // Fetch student list for allocation dropdown
      api.getStudents()
        .then((res: any) => {
          if (res && res.items) setStudents(res.items);
          else if (Array.isArray(res)) setStudents(res);
        })
        .catch(() => {});

    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load transport fleet data");
    } finally {
      setLoading(false);
    }
  };

  const handleTrackVehicle = async (vehicleId: number) => {
    setSelectedVehicleForTracking(vehicleId);
    setTrackingLoading(true);
    try {
      const loc = await transportApi.getVehicleLocation(vehicleId);
      setCurrentLocation(loc);
    } catch (err: any) {
      // Fallback simulated telemetry
      setCurrentLocation({
        id: 0,
        vehicle_id: vehicleId,
        latitude: 28.5921,
        longitude: 77.0460,
        speed: 32.5,
        heading: 145.0,
        timestamp: new Date().toISOString(),
        is_simulated: true
      });
    } finally {
      setTrackingLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "tracking" && selectedVehicleForTracking) {
      handleTrackVehicle(selectedVehicleForTracking);
    }
  }, [activeTab, selectedVehicleForTracking]);

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await transportApi.createVehicle({
        registration_number: vehicleForm.registration_number,
        vehicle_type: vehicleForm.vehicle_type,
        make_model: vehicleForm.make_model,
        seating_capacity: Number(vehicleForm.seating_capacity),
        driver_id: vehicleForm.driver_id ? Number(vehicleForm.driver_id) : undefined,
        attendant_id: vehicleForm.attendant_id ? Number(vehicleForm.attendant_id) : undefined,
        status: vehicleForm.status
      });
      setSuccessMsg("Vehicle successfully added to fleet!");
      setShowVehicleModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add vehicle");
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await transportApi.createRoute({
        ...routeForm,
        vehicle_id: routeForm.vehicle_id ? Number(routeForm.vehicle_id) : undefined,
        driver_id: routeForm.driver_id ? Number(routeForm.driver_id) : undefined,
        attendant_id: routeForm.attendant_id ? Number(routeForm.attendant_id) : undefined,
      });
      setSuccessMsg("Route successfully created with stops!");
      setShowRouteModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create route");
    } finally {
      setModalLoading(false);
    }
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await transportApi.allocateStudent({
        student_id: Number(allocForm.student_id),
        route_id: Number(allocForm.route_id),
        pickup_stop_id: allocForm.pickup_stop_id ? Number(allocForm.pickup_stop_id) : undefined,
        drop_stop_id: allocForm.drop_stop_id ? Number(allocForm.drop_stop_id) : undefined,
        fee_amount: Number(allocForm.fee_amount)
      });
      setSuccessMsg("Student transport allocation confirmed!");
      setShowAllocModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Allocation failed. Check seating capacity or duplicate allocation.");
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EFEBE7] pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#4E342E] flex items-center gap-2">
              <Bus className="w-7 h-7 text-[#795548]" />
              Transport & Fleet Management
            </h1>
            <p className="text-sm text-[#A1887F]">
              Comprehensive school bus operations, route mapping, student allocations & GPS telemetry
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              className="p-2 border border-[#D7CCC8] rounded-lg hover:bg-[#FAF8F6] text-[#795548] transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowVehicleModal(true)}
              className="px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Vehicle
            </button>
            <button
              onClick={() => setShowRouteModal(true)}
              className="px-4 py-2 border border-[#795548] text-[#795548] rounded-lg hover:bg-[#EFEBE7] transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Add Route
            </button>
          </div>
        </div>

        {/* Notifications */}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Top Metric Cards */}
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Vehicles</span>
                <Bus className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_vehicles}</div>
              <div className="text-xs text-emerald-700 font-medium mt-1">{dashboard.active_vehicles} active in service</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Routes</span>
                <MapPin className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_routes}</div>
              <div className="text-xs text-[#795548] mt-1">{dashboard.total_drivers} registered drivers</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Allocations</span>
                <Users className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_allocated_students}</div>
              <div className="text-xs text-[#795548] mt-1">Total capacity: {dashboard.total_capacity}</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Occupancy Rate</span>
                <Compass className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.occupancy_rate}%</div>
              <div className="w-full bg-[#EFEBE7] h-1.5 rounded-full mt-2 overflow-hidden">
                <div className="bg-[#795548] h-full" style={{ width: `${Math.min(100, dashboard.occupancy_rate)}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#EFEBE7] gap-2 overflow-x-auto">
          {[
            { key: "fleet", label: "Fleet & Vehicles", icon: Bus },
            { key: "routes", label: "Routes & Stops", icon: MapPin },
            { key: "allocations", label: "Student Allocations", icon: Users },
            { key: "tracking", label: "Live GPS Telemetry", icon: Navigation },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? "border-[#795548] text-[#4E342E] bg-[#FAF8F6]"
                    : "border-transparent text-[#A1887F] hover:text-[#4E342E] hover:border-[#D7CCC8]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: FLEET & VEHICLES */}
        {activeTab === "fleet" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {vehicles.map((v) => (
                <div key={v.id} className="bg-white rounded-xl border border-[#EFEBE7] p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EFEBE7] text-[#4E342E] mb-2">
                        {v.vehicle_type}
                      </span>
                      <h3 className="font-bold text-lg text-[#4E342E]">{v.registration_number}</h3>
                      <p className="text-xs text-[#A1887F]">{v.make_model}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      v.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                    }`}>
                      {v.status}
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#FAF8F6] space-y-2 text-xs">
                    <div className="flex justify-between text-[#795548]">
                      <span>Seating Capacity:</span>
                      <span className="font-semibold text-[#4E342E]">{v.seating_capacity} seats</span>
                    </div>
                    <div className="flex justify-between text-[#795548]">
                      <span>Allocated / Available:</span>
                      <span className="font-semibold text-[#4E342E]">{v.allocated_count} / {v.available_seats} remaining</span>
                    </div>
                    <div className="flex justify-between text-[#795548]">
                      <span>Assigned Driver:</span>
                      <span className="font-semibold text-[#4E342E]">{v.driver_name || "Unassigned"}</span>
                    </div>
                    <div className="flex justify-between text-[#795548]">
                      <span>Assigned Route:</span>
                      <span className="font-semibold text-[#4E342E]">{v.route_name || "Unassigned"}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#FAF8F6] flex items-center justify-between">
                    <button
                      onClick={() => {
                        setSelectedVehicleForTracking(v.id);
                        setActiveTab("tracking");
                      }}
                      className="text-xs text-[#795548] font-medium hover:underline flex items-center gap-1"
                    >
                      <Navigation className="w-3.5 h-3.5" /> View Live GPS
                    </button>
                    <span className="text-[11px] text-[#A1887F]">Insurance: {v.insurance_expiry_date || "N/A"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: ROUTES & STOPS */}
        {activeTab === "routes" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {routes.map((r) => (
                <div key={r.id} className="bg-white rounded-xl border border-[#EFEBE7] p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-[#FAF8F6]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#EFEBE7] text-[#4E342E] font-bold text-xs rounded">
                          {r.route_code}
                        </span>
                        <h3 className="font-bold text-base text-[#4E342E]">{r.route_name}</h3>
                      </div>
                      <p className="text-xs text-[#A1887F] mt-1">
                        {r.start_point} <ArrowRight className="w-3 h-3 inline text-[#795548]" /> {r.destination} ({r.distance_km} km)
                      </p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full">
                      {r.status}
                    </span>
                  </div>

                  {/* Stops Timeline */}
                  <div className="mt-4 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#A1887F]">Configured Stops</h4>
                    <div className="space-y-2 pl-2 border-l-2 border-[#D7CCC8]">
                      {r.stops && r.stops.map((s, idx) => (
                        <div key={s.id || idx} className="relative pl-3 text-xs">
                          <div className="absolute -left-[13px] top-1 w-2.5 h-2.5 rounded-full bg-[#795548]" />
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-[#4E342E]">{s.stop_name}</span>
                            <span className="text-[#A1887F] text-[11px]">₹{s.fare} / term</span>
                          </div>
                          <div className="text-[11px] text-[#A1887F] flex items-center gap-3 mt-0.5">
                            <span>Pickup: {s.pickup_time || "N/A"}</span>
                            <span>Drop: {s.drop_time || "N/A"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#FAF8F6] flex justify-between text-xs text-[#795548]">
                    <span>Driver: {r.driver_name || "Unassigned"}</span>
                    <span>Allocated: {r.allocated_count} students</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT ALLOCATIONS */}
        {activeTab === "allocations" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#A1887F] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by student name or admission number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-[#D7CCC8] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#795548]"
                />
              </div>
              <button
                onClick={() => setShowAllocModal(true)}
                className="px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition-colors text-sm font-medium flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Allocate Student
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Student Name</th>
                    <th className="py-3 px-4 font-semibold">Admission No</th>
                    <th className="py-3 px-4 font-semibold">Route</th>
                    <th className="py-3 px-4 font-semibold">Pickup Stop</th>
                    <th className="py-3 px-4 font-semibold">Vehicle</th>
                    <th className="py-3 px-4 font-semibold">Term Charge</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {allocations
                    .filter((a) => !searchQuery || (a.student_name && a.student_name.toLowerCase().includes(searchQuery.toLowerCase())))
                    .map((a) => (
                      <tr key={a.id} className="hover:bg-[#FAF8F6] transition-colors">
                        <td className="py-3 px-4 font-medium text-[#4E342E]">{a.student_name || `Student #${a.student_id}`}</td>
                        <td className="py-3 px-4 text-[#795548]">{a.student_admission_number || "ADM-001"}</td>
                        <td className="py-3 px-4 text-[#4E342E] font-medium">{a.route_name || a.route_code}</td>
                        <td className="py-3 px-4 text-[#795548]">{a.pickup_stop_name || "Main Campus"}</td>
                        <td className="py-3 px-4 text-[#795548]">{a.vehicle_number || "DL-01-AB-1234"}</td>
                        <td className="py-3 px-4 font-semibold text-[#4E342E]">₹{a.fee_amount}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {allocations.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No student transport allocations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: LIVE GPS TELEMETRY */}
        {activeTab === "tracking" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-[#EFEBE7] p-4 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-[#4E342E] flex items-center gap-2">
                <Bus className="w-4 h-4 text-[#795548]" /> Select Vehicle for Tracking
              </h3>
              <div className="space-y-2">
                {vehicles.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => handleTrackVehicle(v.id)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-colors flex items-center justify-between ${
                      selectedVehicleForTracking === v.id
                        ? "border-[#795548] bg-[#FAF8F6] text-[#4E342E] font-semibold shadow-xs"
                        : "border-[#EFEBE7] hover:bg-[#FAF8F6] text-[#795548]"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm">{v.registration_number}</div>
                      <div className="text-[#A1887F]">{v.route_name || "No Route Assigned"}</div>
                    </div>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-semibold">
                      Online
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* GPS Telemetry Display Card */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-[#EFEBE7] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[#EFEBE7] pb-3">
                  <div>
                    <h3 className="font-bold text-base text-[#4E342E] flex items-center gap-2">
                      <Navigation className="w-5 h-5 text-[#795548] animate-pulse" />
                      Live Route Positioning Telemetry
                    </h3>
                    <p className="text-xs text-[#A1887F]">Real-time GPS coordinate streaming and speed tracking</p>
                  </div>
                  {currentLocation?.is_simulated && (
                    <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-full text-xs font-semibold">
                      Simulated Dev Telemetry
                    </span>
                  )}
                </div>

                {trackingLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center text-[#795548]">
                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                    <span className="text-xs">Connecting to vehicle GPS satellite feed...</span>
                  </div>
                ) : currentLocation ? (
                  <div className="py-6 space-y-6">
                    {/* Simulated Radar / Map View Placeholder */}
                    <div className="bg-[#FAF8F6] border border-[#D7CCC8] rounded-xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
                      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#795548_1px,transparent_1px)] [background-size:16px_16px]" />
                      <div className="w-16 h-16 rounded-full bg-[#EFEBE7] border-2 border-[#795548] flex items-center justify-center text-[#795548] shadow-inner mb-3">
                        <Bus className="w-8 h-8" />
                      </div>
                      <h4 className="font-bold text-lg text-[#4E342E]">Lat: {currentLocation.latitude}, Long: {currentLocation.longitude}</h4>
                      <p className="text-xs text-[#A1887F] mt-1">Vehicle Speed: <span className="font-semibold text-[#4E342E]">{currentLocation.speed} km/h</span> | Heading: {currentLocation.heading}°</p>
                      <p className="text-[11px] text-[#A1887F] mt-2">Last Ping: {new Date(currentLocation.timestamp).toLocaleTimeString()}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="p-3 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                        <span className="text-xs text-[#A1887F]">Current Speed</span>
                        <div className="text-lg font-bold text-[#4E342E]">{currentLocation.speed} km/h</div>
                      </div>
                      <div className="p-3 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                        <span className="text-xs text-[#A1887F]">Compass Heading</span>
                        <div className="text-lg font-bold text-[#4E342E]">{currentLocation.heading}° North</div>
                      </div>
                      <div className="p-3 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                        <span className="text-xs text-[#A1887F]">GPS Status</span>
                        <div className="text-lg font-bold text-emerald-700">Locked (3D)</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-16 text-center text-[#A1887F] text-xs">
                    Select a vehicle to view live position telemetry.
                  </div>
                )}
              </div>

              <div className="border-t border-[#EFEBE7] pt-4 flex justify-between items-center text-xs text-[#A1887F]">
                <span>Automated refresh frequency: 15s</span>
                <button
                  onClick={() => selectedVehicleForTracking && handleTrackVehicle(selectedVehicleForTracking)}
                  className="px-3 py-1 bg-[#FAF8F6] border border-[#D7CCC8] text-[#795548] rounded hover:bg-[#EFEBE7] font-medium"
                >
                  Poll Coordinates Now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: ADD VEHICLE */}
        {showVehicleModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Register New Fleet Vehicle</h3>
                <button onClick={() => setShowVehicleModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleCreateVehicle} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Registration Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DL-01-AB-9876"
                    value={vehicleForm.registration_number}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, registration_number: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded focus:ring-1 focus:ring-[#795548]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Make & Model *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tata Starbus Ultra"
                    value={vehicleForm.make_model}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, make_model: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded focus:ring-1 focus:ring-[#795548]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Vehicle Type</label>
                    <select
                      value={vehicleForm.vehicle_type}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_type: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Bus">Bus</option>
                      <option value="Mini-bus">Mini-bus</option>
                      <option value="Van">Van</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Seating Capacity *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={vehicleForm.seating_capacity}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, seating_capacity: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Assign Driver</label>
                  <select
                    value={vehicleForm.driver_id}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, driver_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Driver (Optional) --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowVehicleModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Saving..." : "Register Vehicle"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ALLOCATE STUDENT */}
        {showAllocModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Allocate Student Transport</h3>
                <button onClick={() => setShowAllocModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleAllocate} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Student *</label>
                  <select
                    required
                    value={allocForm.student_id}
                    onChange={(e) => setAllocForm({ ...allocForm, student_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Student --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.admission_number})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Route *</label>
                  <select
                    required
                    value={allocForm.route_id}
                    onChange={(e) => setAllocForm({ ...allocForm, route_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Route --</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>{r.route_code}: {r.route_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Annual Fee (₹)</label>
                  <input
                    type="number"
                    value={allocForm.fee_amount}
                    onChange={(e) => setAllocForm({ ...allocForm, fee_amount: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowAllocModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Allocating..." : "Confirm Allocation"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
