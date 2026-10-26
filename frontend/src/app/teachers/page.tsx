"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, TeacherItem, SectionItem } from "@/lib/api";
import {
  Users,
  Search,
  Filter,
  Plus,
  Mail,
  Phone,
  Briefcase,
  GraduationCap,
  Calendar,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  ShieldCheck,
  Award,
  DoorOpen,
  Activity,
  Layers
} from "lucide-react";

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherItem | null>(null);
  const [mentoredSections, setMentoredSections] = useState<SectionItem[]>([]);
  const [loadingSections, setLoadingSections] = useState(false);

  // Status Change Modal
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState("Active");

  const [newTeacher, setNewTeacher] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    date_of_birth: "1988-06-15",
    gender: "Female",
    designation: "PGT Mathematics",
    department: "Mathematics",
    qualification: "M.Sc, B.Ed",
    experience_years: 6,
    joining_date: new Date().toISOString().split("T")[0],
    employment_status: "Active",
    address: "Teachers Enclave, New Delhi",
    specialization: "Calculus & Geometry",
    create_user_account: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const departments = [
    "Mathematics",
    "Science",
    "English",
    "Social Studies",
    "Hindi",
    "Computer Science",
    "Physical Education",
    "Arts & Music",
  ];

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getTeachers({
        department: selectedDept || undefined,
        search: search || undefined,
        status: selectedStatus || undefined,
      });
      setTeachers(data);
    } catch (err: any) {
      console.error("Failed to load teachers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedDept, selectedStatus]);

  const handleSelectTeacher = async (teacher: TeacherItem) => {
    setSelectedTeacher(teacher);
    setLoadingSections(true);
    try {
      const sections = await api.getTeacherSections(teacher.id);
      setMentoredSections(sections);
    } catch (err) {
      console.error("Failed to load teacher sections:", err);
      setMentoredSections([]);
    } finally {
      setLoadingSections(false);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const created = await api.createTeacher({
        ...newTeacher,
        experience_years: Number(newTeacher.experience_years),
        create_user_account: newTeacher.create_user_account,
      });
      setSuccessMsg(`Faculty member "${created.full_name}" registered with Employee ID ${created.employee_id}`);
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to register faculty member");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.updateTeacherStatus(selectedTeacher.id, newStatus);
      setSuccessMsg(`Faculty status updated to "${newStatus}".`);
      setShowStatusModal(false);
      const refreshed = await api.getTeacherDetails(selectedTeacher.id);
      setSelectedTeacher(refreshed);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update faculty status");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Instructional Faculty & Teacher Directory
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Faculty credentials, subject specializations, classroom mentor duties, and employment status.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Faculty Member</span>
          </button>
        </div>

        {/* Feedback Alert */}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#B54747]/10 border border-[#B54747]/20 flex items-center gap-2.5 text-xs text-[#B54747]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Toolbar */}
        <div className="card-premium p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search faculty by name, employee ID, or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-[#29231F]"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#766B63]" />
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Resigned">Resigned</option>
              <option value="Retired">Retired</option>
            </select>
          </div>

          <span className="text-xs text-[#766B63] ml-auto">
            Total Faculty: <strong>{teachers.length}</strong>
          </span>
        </div>

        {/* Teachers Table */}
        <div className="card-premium overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
              <p className="text-xs text-[#766B63]">Loading faculty directory...</p>
            </div>
          ) : teachers.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#766B63]">
              No faculty records matching the filter criteria.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                  <th className="p-3">Faculty Member</th>
                  <th className="p-3">Designation & Dept</th>
                  <th className="p-3">Qualification</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Experience</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5]">
                {teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#6F4E37] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          {t.first_name[0] + (t.last_name ? t.last_name[0] : "")}
                        </div>
                        <div>
                          <p className="font-bold text-[#29231F] leading-tight">{t.full_name}</p>
                          <p className="text-[10px] text-[#766B63] font-mono">{t.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-[#29231F]">{t.designation}</p>
                      <span className="text-[10px] text-[#6F4E37] bg-[#E8DCCF]/50 px-1.5 py-0.2 rounded font-medium">
                        {t.department}
                      </span>
                    </td>
                    <td className="p-3 text-[#766B63] font-medium">{t.qualification || "—"}</td>
                    <td className="p-3 text-[#766B63]">
                      <p>{t.phone}</p>
                      <p className="text-[10px]">{t.email}</p>
                    </td>
                    <td className="p-3 text-[#766B63] font-medium">{t.experience_years} yrs</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          t.employment_status === "Active" || t.status === "Active"
                            ? "bg-[#387A54]/15 text-[#387A54]"
                            : t.employment_status === "On Leave"
                            ? "bg-[#B7791F]/15 text-[#B7791F]"
                            : "bg-[#B54747]/15 text-[#B54747]"
                        }`}
                      >
                        {t.status || t.employment_status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleSelectTeacher(t)}
                        className="px-2.5 py-1 bg-white hover:bg-[#FAF8F5] text-[#6F4E37] border border-[#E7DED5] rounded text-xs font-semibold flex items-center gap-1.5 ml-auto transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Profile</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Teacher Details Drawer / Modal */}
        {selectedTeacher && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-[#E7DED5] mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-base shadow-sm">
                    {selectedTeacher.first_name[0] + (selectedTeacher.last_name ? selectedTeacher.last_name[0] : "")}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#29231F]">{selectedTeacher.full_name}</h2>
                    <p className="text-xs text-[#766B63] font-mono">
                      {selectedTeacher.employee_id} • {selectedTeacher.designation} ({selectedTeacher.department})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setNewStatus(selectedTeacher.status || selectedTeacher.employment_status);
                      setShowStatusModal(true);
                    }}
                    className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 text-[#4A3325] border border-[#E7DED5] rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Activity className="w-3.5 h-3.5 text-[#6F4E37]" />
                    <span>Status: {selectedTeacher.status || selectedTeacher.employment_status}</span>
                  </button>
                  <button
                    onClick={() => setSelectedTeacher(null)}
                    className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                {/* Highlights */}
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Qualification</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedTeacher.qualification || "—"}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Experience</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedTeacher.experience_years} Years</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Joining Date</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedTeacher.joining_date}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Specialization</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedTeacher.specialization || "General"}</p>
                  </div>
                </div>

                {/* Personal & Contact Particulars */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-white border border-[#E7DED5] rounded-xl">
                  <div>
                    <span className="text-[#766B63] text-[10px]">Email Address:</span>
                    <p className="font-medium text-[#29231F]">{selectedTeacher.email}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px]">Phone Number:</span>
                    <p className="font-medium text-[#29231F]">{selectedTeacher.phone}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px]">Date of Birth:</span>
                    <p className="font-medium text-[#29231F]">{selectedTeacher.date_of_birth || "—"}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px]">Gender:</span>
                    <p className="font-medium text-[#29231F]">{selectedTeacher.gender || "—"}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[#766B63] text-[10px]">Residential Address:</span>
                    <p className="font-medium text-[#29231F]">{selectedTeacher.address || "—"}</p>
                  </div>
                </div>

                {/* Mentored Classroom Sections */}
                <div>
                  <h4 className="font-bold text-[#4A3325] text-xs mb-2 flex items-center gap-1.5">
                    <DoorOpen className="w-4 h-4 text-[#6F4E37]" />
                    <span>Assigned Class Mentor Duties</span>
                  </h4>

                  {loadingSections ? (
                    <div className="py-4 text-center text-[#766B63]">Checking assigned sections...</div>
                  ) : mentoredSections.length === 0 ? (
                    <p className="p-3 text-center text-[#766B63] bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                      Currently not assigned as the primary Class Mentor for any classroom section.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {mentoredSections.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl flex items-center justify-between"
                        >
                          <div>
                            <p className="font-bold text-[#29231F]">Section {s.name}</p>
                            <p className="text-[10px] text-[#766B63]">
                              Room: {s.room_number || "Unassigned"} • Capacity: {s.capacity}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#6F4E37] bg-[#E8DCCF]/50 px-2 py-0.5 rounded">
                            {s.student_count} Students
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#E7DED5] mt-5">
                <button
                  onClick={() => setSelectedTeacher(null)}
                  className="px-4 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] text-xs font-semibold rounded-lg text-[#4A3325] cursor-pointer"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Update Teacher Status */}
        {showStatusModal && selectedTeacher && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-xs w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Update Faculty Status</h3>
                <button
                  onClick={() => setShowStatusModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateStatus} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Resigned">Resigned</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowStatusModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Updating..." : "Update Status"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Add Faculty Member */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#29231F]">Register Instructional Faculty Member</h3>
                  <p className="text-[11px] text-[#766B63]">
                    Creates teacher profile, auto-generates employee ID, and provisions system access.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateTeacher} className="space-y-4 text-xs">
                {/* Personal Information */}
                <div>
                  <h4 className="font-bold text-[#4A3325] text-xs mb-2">Personal Information</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">First Name *</label>
                      <input
                        type="text"
                        value={newTeacher.first_name}
                        onChange={(e) => setNewTeacher({ ...newTeacher, first_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Last Name *</label>
                      <input
                        type="text"
                        value={newTeacher.last_name}
                        onChange={(e) => setNewTeacher({ ...newTeacher, last_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Date of Birth</label>
                      <input
                        type="date"
                        value={newTeacher.date_of_birth}
                        onChange={(e) => setNewTeacher({ ...newTeacher, date_of_birth: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Gender</label>
                      <select
                        value={newTeacher.gender}
                        onChange={(e) => setNewTeacher({ ...newTeacher, gender: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Phone Number *</label>
                      <input
                        type="tel"
                        value={newTeacher.phone}
                        onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Email Address *</label>
                      <input
                        type="email"
                        value={newTeacher.email}
                        onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Residential Address</label>
                      <input
                        type="text"
                        value={newTeacher.address}
                        onChange={(e) => setNewTeacher({ ...newTeacher, address: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Professional Credentials */}
                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl space-y-3">
                  <h4 className="font-bold text-[#4A3325] text-xs">Professional Credentials</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Department *</label>
                      <select
                        value={newTeacher.department}
                        onChange={(e) => setNewTeacher({ ...newTeacher, department: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      >
                        {departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Designation *</label>
                      <input
                        type="text"
                        value={newTeacher.designation}
                        onChange={(e) => setNewTeacher({ ...newTeacher, designation: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        placeholder="e.g. PGT Physics"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Highest Qualification</label>
                      <input
                        type="text"
                        value={newTeacher.qualification}
                        onChange={(e) => setNewTeacher({ ...newTeacher, qualification: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        placeholder="e.g. M.Sc, M.Ed"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Experience (Years)</label>
                      <input
                        type="number"
                        min="0"
                        value={newTeacher.experience_years}
                        onChange={(e) => setNewTeacher({ ...newTeacher, experience_years: Number(e.target.value) })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Joining Date *</label>
                      <input
                        type="date"
                        value={newTeacher.joining_date}
                        onChange={(e) => setNewTeacher({ ...newTeacher, joining_date: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">Subject Specialization</label>
                    <input
                      type="text"
                      value={newTeacher.specialization}
                      onChange={(e) => setNewTeacher({ ...newTeacher, specialization: e.target.value })}
                      className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      placeholder="e.g. Mechanics & Astrophysics"
                    />
                  </div>

                  <div className="pt-2 border-t border-[#E7DED5]/80">
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#29231F]">
                      <input
                        type="checkbox"
                        checked={newTeacher.create_user_account}
                        onChange={(e) => setNewTeacher({ ...newTeacher, create_user_account: e.target.checked })}
                        className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                      />
                      <span>Automatically create ERP login credentials with 'Teacher' role</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg shadow-xs cursor-pointer"
                  >
                    {submitting ? "Registering..." : "Add Faculty Member"}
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
