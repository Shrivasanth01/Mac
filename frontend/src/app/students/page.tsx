"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, StudentItem, ClassItem, AcademicYearData } from "@/lib/api";
import {
  GraduationCap,
  Search,
  Filter,
  Plus,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Shield,
  Download
} from "lucide-react";

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState<number | "">("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);

  // Registration form
  const [newStudent, setNewStudent] = useState({
    first_name: "",
    last_name: "",
    date_of_birth: "",
    gender: "Male",
    blood_group: "B+",
    nationality: "Indian",
    category: "General",
    primary_phone: "",
    email: "",
    address: "",
    city: "New Delhi",
    state: "Delhi",
    postal_code: "110075",
    academic_year_id: 1,
    class_id: 1,
    section_id: undefined as number | undefined,
    roll_number: undefined as number | undefined,
    admission_date: new Date().toISOString().split("T")[0],
    previous_school: "",
    status: "Active",
    guardian_name: "",
    guardian_phone: "",
    guardian_email: "",
    guardian_relationship: "Father",
    guardian_occupation: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [stuData, clsData, ayData] = await Promise.all([
        api.getStudents({
          search: search || undefined,
          class_id: selectedClass ? Number(selectedClass) : undefined,
          status: selectedStatus || undefined,
        }),
        api.getClasses(),
        api.getAcademicYears(),
      ]);
      setStudents(stuData);
      setClasses(clsData);
      setAcademicYears(ayData);
      if (ayData.length > 0 && newStudent.academic_year_id === 1) {
        const currentYear = ayData.find((y) => y.is_current) || ayData[0];
        setNewStudent((prev) => ({ ...prev, academic_year_id: currentYear.id }));
      }
      if (clsData.length > 0 && newStudent.class_id === 1) {
        setNewStudent((prev) => ({ ...prev, class_id: clsData[0].id }));
      }
    } catch (err: any) {
      console.error("Failed to load students:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedClass, selectedStatus]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const payload = {
        first_name: newStudent.first_name,
        last_name: newStudent.last_name,
        date_of_birth: newStudent.date_of_birth,
        gender: newStudent.gender,
        blood_group: newStudent.blood_group,
        nationality: newStudent.nationality,
        category: newStudent.category,
        primary_phone: newStudent.primary_phone,
        email: newStudent.email || undefined,
        address: newStudent.address,
        city: newStudent.city,
        state: newStudent.state,
        postal_code: newStudent.postal_code,
        academic_year_id: Number(newStudent.academic_year_id),
        class_id: Number(newStudent.class_id),
        section_id: newStudent.section_id ? Number(newStudent.section_id) : undefined,
        roll_number: newStudent.roll_number ? Number(newStudent.roll_number) : undefined,
        admission_date: newStudent.admission_date,
        previous_school: newStudent.previous_school || undefined,
        status: newStudent.status,
        guardians: newStudent.guardian_name
          ? [
              {
                first_name: newStudent.guardian_name.split(" ")[0],
                last_name: newStudent.guardian_name.split(" ").slice(1).join(" ") || "Guardian",
                relationship_type: newStudent.guardian_relationship,
                phone: newStudent.guardian_phone || newStudent.primary_phone,
                email: newStudent.guardian_email || undefined,
                occupation: newStudent.guardian_occupation || undefined,
                is_emergency_contact: true,
                is_authorized_pickup: true,
              },
            ]
          : [],
      };

      const created = await api.registerStudent(payload);
      setSuccessMsg(`Student "${created.full_name}" registered successfully with ID ${created.student_id}`);
      setShowRegisterModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to register student");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === Number(newStudent.class_id));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Student Information & Lifecycle Registry
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Centralized student records, guardian relations, class enrollments, and academic status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowRegisterModal(true)}
              className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll New Student</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="card-premium p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, ID, or admission number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-[#29231F]"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#766B63]" />
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value ? Number(e.target.value) : "")}
              className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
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
              <option value="Promoted">Promoted</option>
              <option value="Transferred">Transferred</option>
              <option value="Alumni">Alumni</option>
            </select>
          </div>

          <span className="text-xs text-[#766B63] ml-auto">
            Total Students: <strong>{students.length}</strong>
          </span>
        </div>

        {/* Students Table */}
        <div className="card-premium overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
              <p className="text-xs text-[#766B63]">Loading student registry...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#766B63]">
              No student records found matching the specified filters.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                  <th className="p-3">Student Name & ID</th>
                  <th className="p-3">Class & Section</th>
                  <th className="p-3">Roll No</th>
                  <th className="p-3">Gender & Blood</th>
                  <th className="p-3">Primary Guardian</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5]">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center font-bold text-xs border border-[#D7CCC0] shrink-0">
                          {st.first_name[0] + st.last_name[0]}
                        </div>
                        <div>
                          <p className="font-bold text-[#29231F] leading-tight">{st.full_name}</p>
                          <p className="text-[10px] text-[#766B63] font-mono">{st.student_id} • {st.admission_number}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="font-semibold text-[#4A3325] bg-[#E8DCCF]/40 px-2 py-0.5 rounded text-[11px]">
                        {st.class_name || "Unassigned"} {st.section_name ? `- Section ${st.section_name}` : ""}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[#29231F]">{st.roll_number ?? "—"}</td>
                    <td className="p-3 text-[#766B63]">
                      {st.gender} {st.blood_group ? `• ${st.blood_group}` : ""}
                    </td>
                    <td className="p-3">
                      {st.guardians && st.guardians.length > 0 ? (
                        <div>
                          <p className="font-medium text-[#29231F]">{st.guardians[0].full_name}</p>
                          <p className="text-[10px] text-[#766B63]">{st.guardians[0].phone}</p>
                        </div>
                      ) : (
                        <span className="text-[#766B63]">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          st.status === "Active"
                            ? "bg-[#387A54]/10 text-[#387A54]"
                            : "bg-[#B7791F]/10 text-[#B7791F]"
                        }`}
                      >
                        {st.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setSelectedStudent(st)}
                        className="px-2.5 py-1 bg-white hover:bg-[#FAF8F5] text-[#6F4E37] border border-[#E7DED5] rounded text-xs font-semibold flex items-center gap-1.5 ml-auto transition-colors"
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

        {/* Student Profile Drawer / Modal */}
        {selectedStudent && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-[#E7DED5] mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-base shadow-sm">
                    {selectedStudent.first_name[0] + selectedStudent.last_name[0]}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#29231F]">{selectedStudent.full_name}</h2>
                    <p className="text-xs text-[#766B63] font-mono">
                      Student ID: {selectedStudent.student_id} • Admission No: {selectedStudent.admission_number}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Academic Placement */}
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Class</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedStudent.class_name}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Section</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedStudent.section_name || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Roll Number</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{selectedStudent.roll_number || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px] uppercase font-bold">Current Status</span>
                    <p className="font-semibold text-[#387A54] mt-0.5">{selectedStudent.status}</p>
                  </div>
                </div>

                {/* Personal Information */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A3325] mb-2">
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-white border border-[#E7DED5] rounded-xl">
                    <div>
                      <span className="text-[#766B63] text-[10px]">Date of Birth:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.date_of_birth}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Gender:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.gender}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Blood Group:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.blood_group || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Nationality:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.nationality}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Social Category:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.category}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Admission Date:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.admission_date}</p>
                    </div>
                    <div className="col-span-full">
                      <span className="text-[#766B63] text-[10px]">Residential Address:</span>
                      <p className="font-medium text-[#29231F]">
                        {selectedStudent.address}, {selectedStudent.city}, {selectedStudent.state} - {selectedStudent.postal_code}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Guardians Information */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A3325] mb-2">
                    Linked Parents & Guardians
                  </h3>
                  <div className="space-y-2">
                    {selectedStudent.guardians && selectedStudent.guardians.length > 0 ? (
                      selectedStudent.guardians.map((g) => (
                        <div
                          key={g.id}
                          className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#29231F]">{g.full_name}</p>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#E8DCCF] text-[#4A3325]">
                                {g.relationship_type}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#766B63] mt-0.5">
                              {g.occupation ? `${g.occupation} • ` : ""}Phone: {g.phone}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-[#387A54] font-medium">
                            <Shield className="w-3.5 h-3.5" />
                            <span>Authorized Pickup</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-center text-[#766B63] bg-[#FAF8F5] rounded-xl">
                        No guardians linked.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#E7DED5] mt-5">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] text-xs font-semibold rounded-lg text-[#4A3325]"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Enroll New Student Modal */}
        {showRegisterModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#29231F]">Register & Enroll New Student</h3>
                  <p className="text-[11px] text-[#766B63]">
                    Creates a persistent student record, auto-assigns student ID and links primary guardian.
                  </p>
                </div>
                <button
                  onClick={() => setShowRegisterModal(false)}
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

              <form onSubmit={handleRegister} className="space-y-4 text-xs">
                {/* Academic Placement */}
                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl space-y-3">
                  <h4 className="font-bold text-[#4A3325] text-xs">Academic Class Allocation</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Target Class *</label>
                      <select
                        value={newStudent.class_id}
                        onChange={(e) =>
                          setNewStudent({ ...newStudent, class_id: Number(e.target.value), section_id: undefined })
                        }
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        required
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Section Allocation</label>
                      <select
                        value={newStudent.section_id || ""}
                        onChange={(e) =>
                          setNewStudent({ ...newStudent, section_id: e.target.value ? Number(e.target.value) : undefined })
                        }
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      >
                        <option value="">Select Section</option>
                        {selectedClassObj?.sections.map((s) => (
                          <option key={s.id} value={s.id}>
                            Section {s.name} ({s.student_count}/{s.capacity})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Roll Number</label>
                      <input
                        type="number"
                        placeholder="e.g. 1"
                        value={newStudent.roll_number || ""}
                        onChange={(e) =>
                          setNewStudent({ ...newStudent, roll_number: e.target.value ? Number(e.target.value) : undefined })
                        }
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Student Personal Info */}
                <div>
                  <h4 className="font-bold text-[#4A3325] text-xs mb-2">Student Particulars</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">First Name *</label>
                      <input
                        type="text"
                        value={newStudent.first_name}
                        onChange={(e) => setNewStudent({ ...newStudent, first_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Last Name *</label>
                      <input
                        type="text"
                        value={newStudent.last_name}
                        onChange={(e) => setNewStudent({ ...newStudent, last_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Date of Birth *</label>
                      <input
                        type="date"
                        value={newStudent.date_of_birth}
                        onChange={(e) => setNewStudent({ ...newStudent, date_of_birth: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Gender *</label>
                      <select
                        value={newStudent.gender}
                        onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Blood Group</label>
                      <select
                        value={newStudent.blood_group}
                        onChange={(e) => setNewStudent({ ...newStudent, blood_group: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      >
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Category</label>
                      <select
                        value={newStudent.category}
                        onChange={(e) => setNewStudent({ ...newStudent, category: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      >
                        <option value="General">General</option>
                        <option value="OBC">OBC</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                        <option value="EWS">EWS</option>
                      </select>
                    </div>
                    <div className="col-span-full">
                      <label className="block font-semibold mb-1">Residential Address *</label>
                      <input
                        type="text"
                        placeholder="House / Street / Area"
                        value={newStudent.address}
                        onChange={(e) => setNewStudent({ ...newStudent, address: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Primary Guardian Details */}
                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl space-y-3">
                  <h4 className="font-bold text-[#4A3325] text-xs">Primary Guardian Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Guardian Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Rajesh Gupta"
                        value={newStudent.guardian_name}
                        onChange={(e) => setNewStudent({ ...newStudent, guardian_name: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Guardian Phone *</label>
                      <input
                        type="text"
                        placeholder="+91 9876543210"
                        value={newStudent.guardian_phone}
                        onChange={(e) => setNewStudent({ ...newStudent, guardian_phone: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Relationship</label>
                      <select
                        value={newStudent.guardian_relationship}
                        onChange={(e) => setNewStudent({ ...newStudent, guardian_relationship: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      >
                        <option value="Father">Father</option>
                        <option value="Mother">Mother</option>
                        <option value="Legal Guardian">Legal Guardian</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Occupation</label>
                      <input
                        type="text"
                        placeholder="e.g. Chartered Accountant"
                        value={newStudent.guardian_occupation}
                        onChange={(e) => setNewStudent({ ...newStudent, guardian_occupation: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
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
                    <span>Confirm & Enroll</span>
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
