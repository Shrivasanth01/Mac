"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, TeacherItem } from "@/lib/api";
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
  Award
} from "lucide-react";

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherItem | null>(null);

  const [newTeacher, setNewTeacher] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    designation: "PGT Mathematics",
    department: "Mathematics",
    qualification: "M.Sc, B.Ed",
    experience_years: 5,
    joining_date: new Date().toISOString().split("T")[0],
    employment_status: "Active",
    address: "Teachers Enclave, New Delhi",
    specialization: "Calculus & Geometry",
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getTeachers({
        department: selectedDept || undefined,
        search: search || undefined,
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
  }, [search, selectedDept]);

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const created = await api.createTeacher({
        ...newTeacher,
        experience_years: Number(newTeacher.experience_years),
        create_user_account: true,
      });
      setSuccessMsg(`Faculty member "${created.full_name}" registered with ID ${created.employee_id}`);
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add faculty member");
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
              Faculty profiles, subject specializations, qualifications, and class mentor assignments.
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

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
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
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="Humanities">Humanities</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Academics">Academics</option>
            </select>
          </div>

          <span className="text-xs text-[#766B63] ml-auto">
            Faculty Count: <strong>{teachers.length}</strong>
          </span>
        </div>

        {/* Teachers Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
              <p className="text-xs text-[#766B63]">Loading faculty directory...</p>
            </div>
          ) : teachers.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-[#766B63]">
              No faculty records match the specified search.
            </div>
          ) : (
            teachers.map((t) => (
              <div key={t.id} className="card-premium p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center font-bold text-xs border border-[#D7CCC0] shrink-0">
                        {t.first_name[0] + t.last_name[0]}
                      </div>
                      <div>
                        <h3 className="font-bold text-xs text-[#29231F] leading-tight">{t.full_name}</h3>
                        <p className="text-[11px] text-[#6F4E37] font-semibold">{t.designation}</p>
                        <p className="text-[10px] text-[#766B63] font-mono">{t.employee_id}</p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        t.employment_status === "Active"
                          ? "bg-[#387A54]/10 text-[#387A54]"
                          : "bg-[#B7791F]/10 text-[#B7791F]"
                      }`}
                    >
                      {t.employment_status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-[#766B63] my-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#6F4E37] shrink-0" />
                      <span className="truncate">{t.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#6F4E37] shrink-0" />
                      <span>{t.phone}</span>
                    </div>
                    {t.qualification && (
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-3.5 h-3.5 text-[#6F4E37] shrink-0" />
                        <span className="truncate">{t.qualification}</span>
                      </div>
                    )}
                    {t.specialization && (
                      <div className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-[#6F4E37] shrink-0" />
                        <span className="truncate">{t.specialization}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E7DED5] flex items-center justify-between">
                  <div className="flex flex-wrap gap-1">
                    {t.mentored_classes && t.mentored_classes.length > 0 ? (
                      t.mentored_classes.map((cls, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded bg-[#FAF8F5] text-[#4A3325] font-semibold border border-[#E7DED5]"
                        >
                          Mentor: {cls}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-[#766B63]">Dept: {t.department}</span>
                    )}
                  </div>

                  <span className="text-[10px] font-semibold text-[#766B63]">
                    {t.experience_years}y exp
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Faculty Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-lg w-full p-6 shadow-xl animate-in fade-in max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Register New Faculty Member</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 p-2.5 rounded-lg bg-[#B54747]/10 text-xs text-[#B54747]">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleCreateTeacher} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">First Name *</label>
                    <input
                      type="text"
                      value={newTeacher.first_name}
                      onChange={(e) => setNewTeacher({ ...newTeacher, first_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Last Name *</label>
                    <input
                      type="text"
                      value={newTeacher.last_name}
                      onChange={(e) => setNewTeacher({ ...newTeacher, last_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Official Email *</label>
                    <input
                      type="email"
                      value={newTeacher.email}
                      onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Phone Number *</label>
                    <input
                      type="text"
                      value={newTeacher.phone}
                      onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Designation</label>
                    <input
                      type="text"
                      value={newTeacher.designation}
                      onChange={(e) => setNewTeacher({ ...newTeacher, designation: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Department</label>
                    <select
                      value={newTeacher.department}
                      onChange={(e) => setNewTeacher({ ...newTeacher, department: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    >
                      <option value="Mathematics">Mathematics</option>
                      <option value="Science">Science</option>
                      <option value="Humanities">Humanities</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="Languages">Languages</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Educational Qualification</label>
                    <input
                      type="text"
                      value={newTeacher.qualification}
                      onChange={(e) => setNewTeacher({ ...newTeacher, qualification: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Experience (Years)</label>
                    <input
                      type="number"
                      min="0"
                      value={newTeacher.experience_years}
                      onChange={(e) => setNewTeacher({ ...newTeacher, experience_years: Number(e.target.value) })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Subject Specialization</label>
                  <input
                    type="text"
                    value={newTeacher.specialization}
                    onChange={(e) => setNewTeacher({ ...newTeacher, specialization: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg flex items-center gap-1.5"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Register Faculty</span>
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
