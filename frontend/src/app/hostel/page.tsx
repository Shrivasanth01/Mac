"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  hostelApi,
  HostelData,
  HostelRoomData,
  HostelAllocationData,
  HostelAttendanceData,
  HostelOutingData,
  HostelDashboardData,
  api,
  StudentItem,
} from "@/lib/api";
import {
  Building2,
  Bed,
  Users,
  Calendar,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Loader2,
  Phone,
  Clock,
  Shield,
  FileText
} from "lucide-react";

export default function HostelPage() {
  const [activeTab, setActiveTab] = useState<"hostels" | "allocations" | "outings" | "attendance">("hostels");
  const [dashboard, setDashboard] = useState<HostelDashboardData | null>(null);
  const [hostels, setHostels] = useState<HostelData[]>([]);
  const [allocations, setAllocations] = useState<HostelAllocationData[]>([]);
  const [outings, setOutings] = useState<HostelOutingData[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<HostelAttendanceData[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showHostelModal, setShowHostelModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showAllocModal, setShowAllocModal] = useState(false);
  const [showOutingModal, setShowOutingModal] = useState(false);
  const [selectedHostelForRoom, setSelectedHostelForRoom] = useState<number>(0);
  const [modalLoading, setModalLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms
  const [hostelForm, setHostelForm] = useState({
    name: "",
    type: "Boys",
    building_name: "",
    warden_name: "",
    warden_phone: "",
    address: ""
  });

  const [roomForm, setRoomForm] = useState({
    room_number: "",
    floor: 1,
    room_type: "Double",
    capacity: 2,
    rent_per_term: 35000,
    facilities: "AC, Attached Washroom, Wi-Fi"
  });

  const [allocForm, setAllocForm] = useState({
    hostel_id: 0,
    room_id: 0,
    student_id: 0,
    emergency_contact: ""
  });

  const [outingForm, setOutingForm] = useState({
    hostel_id: 0,
    student_id: 0,
    outing_type: "Day Outing",
    reason: "",
    hours: 4,
    emergency_contact: ""
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [dashRes, hRes, allocRes, outRes] = await Promise.all([
        hostelApi.getDashboard().catch(() => null),
        hostelApi.getHostels().catch(() => []),
        hostelApi.getAllocations().catch(() => []),
        hostelApi.getOutings().catch(() => []),
      ]);

      setDashboard(dashRes);
      setHostels(hRes || []);
      setAllocations(allocRes || []);
      setOutings(outRes || []);

      api.getStudents()
        .then((res: any) => {
          if (res && res.items) setStudents(res.items);
          else if (Array.isArray(res)) setStudents(res);
        })
        .catch(() => {});
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load hostel data");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHostel = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await hostelApi.createHostel(hostelForm);
      setSuccessMsg("Hostel created successfully!");
      setShowHostelModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create hostel");
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await hostelApi.createRoom(selectedHostelForRoom, {
        ...roomForm,
        capacity: Number(roomForm.capacity),
        floor: Number(roomForm.floor),
        rent_per_term: Number(roomForm.rent_per_term)
      });
      setSuccessMsg("Room and beds registered successfully!");
      setShowRoomModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create room");
    } finally {
      setModalLoading(false);
    }
  };

  const handleAllocateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      await hostelApi.allocateBed({
        hostel_id: Number(allocForm.hostel_id),
        room_id: Number(allocForm.room_id),
        student_id: Number(allocForm.student_id),
        emergency_contact: allocForm.emergency_contact
      });
      setSuccessMsg("Bed allocated successfully!");
      setShowAllocModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Allocation failed. Check room capacity or active residency.");
    } finally {
      setModalLoading(false);
    }
  };

  const handleCheckout = async (allocId: number) => {
    if (!confirm("Confirm checkout for this resident? The bed will be released.")) return;
    try {
      await hostelApi.checkoutStudent(allocId);
      setSuccessMsg("Resident checked out and bed freed!");
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to checkout student");
    }
  };

  const handleRequestOuting = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      const dep = new Date();
      const expRet = new Date();
      expRet.setHours(dep.getHours() + Number(outingForm.hours));

      await hostelApi.requestOuting({
        hostel_id: Number(outingForm.hostel_id),
        student_id: Number(outingForm.student_id),
        outing_type: outingForm.outing_type,
        reason: outingForm.reason,
        departure_date: dep.toISOString(),
        expected_return_date: expRet.toISOString(),
        emergency_contact: outingForm.emergency_contact
      });
      setSuccessMsg("Outing request logged and approved!");
      setShowOutingModal(false);
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to request outing");
    } finally {
      setModalLoading(false);
    }
  };

  const handleCompleteOuting = async (outingId: number) => {
    try {
      await hostelApi.approveOuting(outingId, "return", new Date().toISOString(), "Returned to campus");
      setSuccessMsg("Outing marked as completed!");
      loadAllData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update outing status");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EFEBE7] pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#4E342E] flex items-center gap-2">
              <Building2 className="w-7 h-7 text-[#795548]" />
              Hostel & Residential Housing
            </h1>
            <p className="text-sm text-[#A1887F]">
              Buildings, rooms & bed occupancy, resident lifecycle, gate passes & outing approvals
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
              onClick={() => setShowHostelModal(true)}
              className="px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Building
            </button>
            <button
              onClick={() => setShowAllocModal(true)}
              className="px-4 py-2 border border-[#795548] text-[#795548] rounded-lg hover:bg-[#EFEBE7] transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Allocate Bed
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

        {/* Dashboard Cards */}
        {dashboard && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Hostels</span>
                <Building2 className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_hostels}</div>
              <div className="text-xs text-[#795548] mt-1">{dashboard.total_rooms} rooms in system</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Bed Capacity</span>
                <Bed className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.total_beds}</div>
              <div className="text-xs text-emerald-700 font-medium mt-1">{dashboard.available_beds} available beds</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Occupancy Rate</span>
                <Users className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.occupancy_rate}%</div>
              <div className="text-xs text-[#795548] mt-1">{dashboard.total_active_residents} active residents</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#EFEBE7] shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1887F]">Outings Active</span>
                <Clock className="w-5 h-5 text-[#795548]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#4E342E]">{dashboard.active_outings}</div>
              <div className="text-xs text-amber-700 font-medium mt-1">Authorized gate passes</div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#EFEBE7] gap-2 overflow-x-auto">
          {[
            { key: "hostels", label: "Buildings & Rooms", icon: Building2 },
            { key: "allocations", label: "Active Residents", icon: Users },
            { key: "outings", label: "Gate Passes & Outings", icon: Clock },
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

        {/* TAB 1: HOSTELS & ROOMS */}
        {activeTab === "hostels" && (
          <div className="space-y-6">
            {hostels.map((h) => (
              <div key={h.id} className="bg-white rounded-xl border border-[#EFEBE7] p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#FAF8F6] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-[#4E342E]">{h.name}</h3>
                      <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-[#EFEBE7] text-[#4E342E]">
                        {h.type} Hostel
                      </span>
                    </div>
                    <p className="text-xs text-[#A1887F] mt-0.5">{h.building_name} | Warden: {h.warden_name || "Unassigned"} ({h.warden_phone || "N/A"})</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedHostelForRoom(h.id);
                        setShowRoomModal(true);
                      }}
                      className="px-3 py-1.5 bg-[#FAF8F6] border border-[#D7CCC8] hover:bg-[#EFEBE7] text-[#795548] rounded text-xs font-medium"
                    >
                      + Add Room
                    </button>
                  </div>
                </div>

                {/* Rooms Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {h.rooms && h.rooms.map((r) => (
                    <div key={r.id} className="p-3 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7] text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#4E342E]">Room {r.room_number}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          r.available_beds > 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                        }`}>
                          {r.available_beds > 0 ? `${r.available_beds} beds free` : "Full"}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A1887F]">
                        Floor {r.floor} | {r.room_type} Room | ₹{r.rent_per_term}/term
                      </div>
                      {/* Bed badges */}
                      <div className="flex flex-wrap gap-1 pt-1">
                        {r.beds && r.beds.map((b) => (
                          <span
                            key={b.id}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                              b.is_occupied
                                ? "bg-amber-50 border-amber-200 text-amber-800"
                                : "bg-emerald-50 border-emerald-200 text-emerald-800"
                            }`}
                          >
                            {b.bed_number}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {(!h.rooms || h.rooms.length === 0) && (
                    <div className="col-span-full py-4 text-center text-[#A1887F] text-xs">
                      No rooms added yet to this building.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: ACTIVE RESIDENTS */}
        {activeTab === "allocations" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Current Resident Allocations</h3>
              <button
                onClick={() => setShowAllocModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + Check In Student
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Student Name</th>
                    <th className="py-3 px-4 font-semibold">Admission No</th>
                    <th className="py-3 px-4 font-semibold">Hostel</th>
                    <th className="py-3 px-4 font-semibold">Room & Bed</th>
                    <th className="py-3 px-4 font-semibold">Check-In Date</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {allocations.map((a) => (
                    <tr key={a.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#4E342E]">{a.student_name || `Student #${a.student_id}`}</td>
                      <td className="py-3 px-4 text-[#795548]">{a.student_admission_number || "ADM-001"}</td>
                      <td className="py-3 px-4 text-[#4E342E]">{a.hostel_name || "Tagore Hostel"}</td>
                      <td className="py-3 px-4 font-semibold text-[#4E342E]">Room {a.room_number || "101"} ({a.bed_number || "Bed A"})</td>
                      <td className="py-3 px-4 text-[#795548]">{a.check_in_date}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          a.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-neutral-100 text-neutral-800"
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {a.status === "Active" && (
                          <button
                            onClick={() => handleCheckout(a.id)}
                            className="px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded text-[11px] font-medium"
                          >
                            Check Out
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {allocations.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No active residents found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: GATE PASSES & OUTINGS */}
        {activeTab === "outings" && (
          <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#EFEBE7] flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#4E342E]">Hostel Gate Passes & Outing Registry</h3>
              <button
                onClick={() => setShowOutingModal(true)}
                className="px-3 py-1.5 bg-[#795548] text-white rounded text-xs font-medium hover:bg-[#4E342E]"
              >
                + Issue Gate Pass
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F6] text-[#795548] border-b border-[#EFEBE7]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Student Name</th>
                    <th className="py-3 px-4 font-semibold">Outing Type</th>
                    <th className="py-3 px-4 font-semibold">Reason</th>
                    <th className="py-3 px-4 font-semibold">Departure</th>
                    <th className="py-3 px-4 font-semibold">Expected Return</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7]">
                  {outings.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF8F6] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#4E342E]">{o.student_name}</td>
                      <td className="py-3 px-4 font-semibold text-[#795548]">{o.outing_type}</td>
                      <td className="py-3 px-4 text-[#4E342E]">{o.reason}</td>
                      <td className="py-3 px-4 text-[#795548]">{new Date(o.departure_date).toLocaleTimeString()}</td>
                      <td className="py-3 px-4 text-[#795548]">{new Date(o.expected_return_date).toLocaleTimeString()}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          o.status === "Completed"
                            ? "bg-emerald-100 text-emerald-800"
                            : o.status === "Late Return"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {o.status !== "Completed" && (
                          <button
                            onClick={() => handleCompleteOuting(o.id)}
                            className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded text-[11px] font-medium"
                          >
                            Mark Returned
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {outings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#A1887F]">
                        No outing records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL: ADD BUILDING */}
        {showHostelModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Register Hostel Building</h3>
                <button onClick={() => setShowHostelModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleCreateHostel} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Hostel Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tagore Boys Hostel"
                    value={hostelForm.name}
                    onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Type</label>
                    <select
                      value={hostelForm.type}
                      onChange={(e) => setHostelForm({ ...hostelForm, type: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Boys">Boys</option>
                      <option value="Girls">Girls</option>
                      <option value="Co-ed">Co-ed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Building Wing</label>
                    <input
                      type="text"
                      placeholder="e.g. Block B"
                      value={hostelForm.building_name}
                      onChange={(e) => setHostelForm({ ...hostelForm, building_name: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Warden Name</label>
                    <input
                      type="text"
                      placeholder="Col. Rajesh Bakshi"
                      value={hostelForm.warden_name}
                      onChange={(e) => setHostelForm({ ...hostelForm, warden_name: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Warden Phone</label>
                    <input
                      type="text"
                      placeholder="+91 98101 23456"
                      value={hostelForm.warden_phone}
                      onChange={(e) => setHostelForm({ ...hostelForm, warden_phone: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowHostelModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Saving..." : "Create Building"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ADD ROOM */}
        {showRoomModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Add Room to Hostel</h3>
                <button onClick={() => setShowRoomModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleCreateRoom} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Room Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 101"
                      value={roomForm.room_number}
                      onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Floor</label>
                    <input
                      type="number"
                      value={roomForm.floor}
                      onChange={(e) => setRoomForm({ ...roomForm, floor: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Room Type</label>
                    <select
                      value={roomForm.room_type}
                      onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Single">Single</option>
                      <option value="Double">Double</option>
                      <option value="Triple">Triple</option>
                      <option value="Dormitory">Dormitory</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Bed Capacity *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={12}
                      value={roomForm.capacity}
                      onChange={(e) => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowRoomModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Saving..." : "Add Room & Auto-Beds"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ALLOCATE BED */}
        {showAllocModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Allocate Bed to Student</h3>
                <button onClick={() => setShowAllocModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleAllocateBed} className="space-y-4 text-xs">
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
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Building *</label>
                  <select
                    required
                    value={allocForm.hostel_id}
                    onChange={(e) => setAllocForm({ ...allocForm, hostel_id: Number(e.target.value), room_id: 0 })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Building --</option>
                    {hostels.map((h) => (
                      <option key={h.id} value={h.id}>{h.name} ({h.type})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Select Room *</label>
                  <select
                    required
                    value={allocForm.room_id}
                    onChange={(e) => setAllocForm({ ...allocForm, room_id: Number(e.target.value) })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Room --</option>
                    {hostels
                      .find((h) => h.id === allocForm.hostel_id)
                      ?.rooms?.filter((r) => r.available_beds > 0)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          Room {r.room_number} ({r.available_beds} beds free)
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Emergency Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98000 00000"
                    value={allocForm.emergency_contact}
                    onChange={(e) => setAllocForm({ ...allocForm, emergency_contact: e.target.value })}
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
                    {modalLoading ? "Allocating..." : "Confirm Check-In"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: REQUEST OUTING */}
        {showOutingModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#D7CCC8]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-bold text-lg text-[#4E342E]">Issue Gate Pass / Outing</h3>
                <button onClick={() => setShowOutingModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleRequestOuting} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Resident Student *</label>
                  <select
                    required
                    value={outingForm.student_id}
                    onChange={(e) => {
                      const sId = Number(e.target.value);
                      const matchingAlloc = allocations.find((a) => a.student_id === sId && a.status === "Active");
                      setOutingForm({
                        ...outingForm,
                        student_id: sId,
                        hostel_id: matchingAlloc ? matchingAlloc.hostel_id : 0
                      });
                    }}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  >
                    <option value={0}>-- Select Resident --</option>
                    {allocations
                      .filter((a) => a.status === "Active")
                      .map((a) => (
                        <option key={a.student_id} value={a.student_id}>
                          {a.student_name} (Room {a.room_number})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Outing Type</label>
                    <select
                      value={outingForm.outing_type}
                      onChange={(e) => setOutingForm({ ...outingForm, outing_type: e.target.value })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    >
                      <option value="Day Outing">Day Outing</option>
                      <option value="Night Outing">Night Outing</option>
                      <option value="Vacation">Vacation Leave</option>
                      <option value="Emergency">Emergency</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Duration (Hours)</label>
                    <input
                      type="number"
                      value={outingForm.hours}
                      onChange={(e) => setOutingForm({ ...outingForm, hours: Number(e.target.value) })}
                      className="w-full p-2 border border-[#D7CCC8] rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Reason for Outing *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Weekend family visit"
                    value={outingForm.reason}
                    onChange={(e) => setOutingForm({ ...outingForm, reason: e.target.value })}
                    className="w-full p-2 border border-[#D7CCC8] rounded"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowOutingModal(false)}
                    className="px-4 py-2 border rounded text-[#795548]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-[#795548] text-white rounded font-medium hover:bg-[#4E342E]"
                  >
                    {modalLoading ? "Issuing..." : "Approve & Issue Pass"}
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
