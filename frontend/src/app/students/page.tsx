"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  StudentItem,
  ClassItem,
  AcademicYearData,
  GuardianItem,
  StudentEnrollmentItem
} from "@/lib/api";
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
  ArrowRightLeft,
  HeartPulse,
  BookOpen,
  UserPlus,
  Edit2,
  Activity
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

  // Modals & Drawers
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [profileTab, setProfileTab] = useState<"personal" | "guardians" | "enrollments">("personal");

  // Transfer Modal
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferData, setTransferData] = useState({
    class_id: 1,
    section_id: undefined as number | undefined,
    roll_number: undefined as number | undefined,
    remarks: "Academic Term Transfer",
  });

  // Link Guardian Modal
  const [showLinkGuardianModal, setShowLinkGuardianModal] = useState(false);
  const [newGuardianData, setNewGuardianData] = useState({
    first_name: "",
    last_name: "",
    relationship_type: "Mother",
    phone: "",
    alternate_phone: "",
    email: "",
    occupation: "",
    address: "",
    is_emergency_contact: true,
    is_authorized_pickup: true,
  });

  // Status Change Modal
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState("Active");

  // Registration form
  const [newStudent, setNewStudent] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    date_of_birth: "",
    gender: "Male",
    blood_group: "B+",
    religion: "Hindu",
    mother_tongue: "Hindi",
    nationality: "Indian",
    category: "General",
    primary_phone: "",
    emergency_contact: "",
    email: "",
    address: "",
    city: "New Delhi",
    state: "Delhi",
    postal_code: "110075",
    medical_notes: "",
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

  const refreshSelectedStudent = async (studentId: number) => {
    try {
      const refreshed = await api.getStudentDetails(studentId);
      setSelectedStudent(refreshed);
    } catch (err) {
      console.error("Failed to refresh student profile:", err);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const payload = {
        first_name: newStudent.first_name,
        middle_name: newStudent.middle_name || undefined,
        last_name: newStudent.last_name,
        date_of_birth: newStudent.date_of_birth,
        gender: newStudent.gender,
        blood_group: newStudent.blood_group,
        religion: newStudent.religion || undefined,
        mother_tongue: newStudent.mother_tongue || undefined,
        nationality: newStudent.nationality,
        category: newStudent.category,
        primary_phone: newStudent.primary_phone,
        emergency_contact: newStudent.emergency_contact || undefined,
        email: newStudent.email || undefined,
        address: newStudent.address,
        city: newStudent.city,
        state: newStudent.state,
        postal_code: newStudent.postal_code,
        medical_notes: newStudent.medical_notes || undefined,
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

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // Find current active enrollment or enrollments list
      const enrollments = await api.getStudentEnrollments(selectedStudent.id);
      const activeEnrollment = enrollments.find((en) => en.status === "Active") || enrollments[0];

      if (!activeEnrollment) {
        throw new Error("No active enrollment found for this student to transfer.");
      }

      await api.transferEnrollment(activeEnrollment.id, {
        class_id: Number(transferData.class_id),
        section_id: transferData.section_id ? Number(transferData.section_id) : undefined,
        roll_number: transferData.roll_number ? Number(transferData.roll_number) : undefined,
        remarks: transferData.remarks,
      });

      setSuccessMsg(`Student ${selectedStudent.full_name} transferred successfully.`);
      setShowTransferModal(false);
      await refreshSelectedStudent(selectedStudent.id);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to transfer student");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // Create guardian
      const guardian = await api.createGuardian(newGuardianData);
      // Link to student
      await api.linkStudentGuardian(selectedStudent.id, {
        guardian_id: guardian.id,
        relationship_type: newGuardianData.relationship_type,
        is_emergency_contact: newGuardianData.is_emergency_contact,
        is_authorized_pickup: newGuardianData.is_authorized_pickup,
      });

      setSuccessMsg(`Guardian ${guardian.full_name} linked to ${selectedStudent.full_name}.`);
      setShowLinkGuardianModal(false);
      setNewGuardianData({
        first_name: "",
        last_name: "",
        relationship_type: "Mother",
        phone: "",
        alternate_phone: "",
        email: "",
        occupation: "",
        address: "",
        is_emergency_contact: true,
        is_authorized_pickup: true,
      });
      await refreshSelectedStudent(selectedStudent.id);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add and link guardian");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const updated = await api.updateStudentStatus(selectedStudent.id, newStatus);
      setSuccessMsg(`Student status updated to "${newStatus}".`);
      setShowStatusModal(false);
      await refreshSelectedStudent(selectedStudent.id);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update student status");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === Number(newStudent.class_id));
  const transferClassObj = classes.find((c) => c.id === Number(transferData.class_id));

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
              Comprehensive student records, multi-guardian links, academic transfers, and enrollment history.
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

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#B54747]/10 border border-[#B54747]/20 flex items-center gap-2.5 text-xs text-[#B54747]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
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
              <option value="Inactive">Inactive</option>
              <option value="Transferred">Transferred</option>
              <option value="Graduated">Graduated</option>
              <option value="Suspended">Suspended</option>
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
                          {st.first_name[0] + (st.last_name ? st.last_name[0] : "")}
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
                            : st.status === "Transferred"
                            ? "bg-[#B7791F]/10 text-[#B7791F]"
                            : "bg-[#B54747]/10 text-[#B54747]"
                        }`}
                      >
                        {st.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={async () => {
                          const detailed = await api.getStudentDetails(st.id);
                          setSelectedStudent(detailed);
                          setProfileTab("personal");
                        }}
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

        {/* Student Profile Drawer / Modal with Tabs */}
        {selectedStudent && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              {/* Profile Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E7DED5] mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-base shadow-sm">
                    {selectedStudent.first_name[0] + (selectedStudent.last_name ? selectedStudent.last_name[0] : "")}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#29231F]">{selectedStudent.full_name}</h2>
                    <p className="text-xs text-[#766B63] font-mono">
                      Student ID: {selectedStudent.student_id} • Admission No: {selectedStudent.admission_number}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setNewStatus(selectedStudent.status);
                      setShowStatusModal(true);
                    }}
                    className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 text-[#4A3325] border border-[#E7DED5] rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Activity className="w-3.5 h-3.5 text-[#6F4E37]" />
                    <span>Status: {selectedStudent.status}</span>
                  </button>
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Drawer Tabs */}
              <div className="flex items-center gap-2 border-b border-[#E7DED5] mb-4 text-xs font-semibold">
                <button
                  onClick={() => setProfileTab("personal")}
                  className={`pb-2 px-3 transition-colors cursor-pointer border-b-2 ${
                    profileTab === "personal"
                      ? "border-[#6F4E37] text-[#6F4E37]"
                      : "border-transparent text-[#766B63] hover:text-[#29231F]"
                  }`}
                >
                  Personal & Contact
                </button>
                <button
                  onClick={() => setProfileTab("guardians")}
                  className={`pb-2 px-3 transition-colors cursor-pointer border-b-2 ${
                    profileTab === "guardians"
                      ? "border-[#6F4E37] text-[#6F4E37]"
                      : "border-transparent text-[#766B63] hover:text-[#29231F]"
                  }`}
                >
                  Parents & Guardians ({selectedStudent.guardians?.length || 0})
                </button>
                <button
                  onClick={() => setProfileTab("enrollments")}
                  className={`pb-2 px-3 transition-colors cursor-pointer border-b-2 ${
                    profileTab === "enrollments"
                      ? "border-[#6F4E37] text-[#6F4E37]"
                      : "border-transparent text-[#766B63] hover:text-[#29231F]"
                  }`}
                >
                  Enrollment History
                </button>
              </div>

              {/* Tab 1: Personal & Contact Details */}
              {profileTab === "personal" && (
                <div className="space-y-4 text-xs">
                  {/* Academic Placement Box */}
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
                      <span className="text-[#766B63] text-[10px] uppercase font-bold">Admission Date</span>
                      <p className="font-semibold text-[#29231F] mt-0.5">{selectedStudent.admission_date}</p>
                    </div>
                  </div>

                  {/* Personal Particulars */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-white border border-[#E7DED5] rounded-xl">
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
                      <span className="text-[#766B63] text-[10px]">Religion:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.religion || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Mother Tongue:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.mother_tongue || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Social Category:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.category}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Primary Phone:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.primary_phone || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Emergency Phone:</span>
                      <p className="font-medium text-[#B54747] font-semibold">{selectedStudent.emergency_contact || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-[#766B63] text-[10px]">Student Email:</span>
                      <p className="font-medium text-[#29231F]">{selectedStudent.email || "N/A"}</p>
                    </div>
                    <div className="col-span-full pt-1 border-t border-[#E7DED5]">
                      <span className="text-[#766B63] text-[10px]">Residential Address:</span>
                      <p className="font-medium text-[#29231F]">
                        {selectedStudent.address}, {selectedStudent.city}, {selectedStudent.state} - {selectedStudent.postal_code}
                      </p>
                    </div>
                    {selectedStudent.medical_notes && (
                      <div className="col-span-full pt-1 border-t border-[#E7DED5] bg-[#B54747]/5 p-2 rounded-lg">
                        <span className="text-[#B54747] text-[10px] font-bold flex items-center gap-1">
                          <HeartPulse className="w-3.5 h-3.5" />
                          Medical Notes & Allergies:
                        </span>
                        <p className="font-medium text-[#29231F] mt-0.5">{selectedStudent.medical_notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Guardians Information */}
              {profileTab === "guardians" && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#766B63]">
                      Authorised parents and legal guardians linked to this student record.
                    </p>
                    <button
                      onClick={() => setShowLinkGuardianModal(true)}
                      className="px-2.5 py-1 bg-[#6F4E37] text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Link Guardian</span>
                    </button>
                  </div>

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
                              {g.alternate_phone ? ` / ${g.alternate_phone}` : ""}
                            </p>
                            {g.email && <p className="text-[10px] text-[#766B63]">Email: {g.email}</p>}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {g.is_emergency_contact && (
                              <span className="text-[10px] text-[#B54747] font-semibold flex items-center gap-1">
                                <HeartPulse className="w-3 h-3" />
                                Emergency Contact
                              </span>
                            )}
                            {g.is_authorized_pickup && (
                              <span className="text-[10px] text-[#387A54] font-medium flex items-center gap-1">
                                <Shield className="w-3 h-3" />
                                Authorized Pickup
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-[#766B63] bg-[#FAF8F5] rounded-xl">
                        No guardians linked to this student.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Enrollment History & Transfers */}
              {profileTab === "enrollments" && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#766B63]">
                      Historical and current academic session enrollments.
                    </p>
                    <button
                      onClick={() => {
                        setTransferData({
                          class_id: selectedStudent.class_id,
                          section_id: selectedStudent.section_id,
                          roll_number: selectedStudent.roll_number,
                          remarks: "Academic Term Transfer",
                        });
                        setShowTransferModal(true);
                      }}
                      className="px-2.5 py-1 bg-[#6F4E37] text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      <span>Transfer Student</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {selectedStudent.enrollments && selectedStudent.enrollments.length > 0 ? (
                      selectedStudent.enrollments.map((en) => (
                        <div
                          key={en.id}
                          className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#29231F]">
                                {en.class_name || `Class #${en.class_id}`} {en.section_name ? `- Section ${en.section_name}` : ""}
                              </p>
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                  en.status === "Active"
                                    ? "bg-[#387A54]/15 text-[#387A54]"
                                    : "bg-[#766B63]/15 text-[#766B63]"
                                }`}
                              >
                                {en.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#766B63] mt-0.5">
                              Session: {en.academic_year_name || `Year #${en.academic_year_id}`} • Roll: {en.roll_number ?? "—"}
                            </p>
                            {en.remarks && <p className="text-[10px] text-[#766B63] italic">Remarks: {en.remarks}</p>}
                          </div>
                          <div className="text-right text-[11px] font-mono text-[#766B63]">
                            Enrolled: {en.enrollment_date}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl flex items-center justify-between">
                        <div>
                          <p className="font-bold text-[#29231F]">
                            {selectedStudent.class_name} {selectedStudent.section_name ? `- Section ${selectedStudent.section_name}` : ""}
                          </p>
                          <p className="text-[11px] text-[#766B63] mt-0.5">
                            Current Active Placement • Roll No: {selectedStudent.roll_number ?? "—"}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#387A54]/15 text-[#387A54]">
                          Active
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Close Drawer Footer */}
              <div className="flex justify-end pt-4 border-t border-[#E7DED5] mt-5">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] text-xs font-semibold rounded-lg text-[#4A3325] cursor-pointer"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Transfer Student */}
        {showTransferModal && selectedStudent && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Transfer {selectedStudent.full_name}
                </h3>
                <button
                  onClick={() => setShowTransferModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleTransfer} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Destination Class *</label>
                  <select
                    value={transferData.class_id}
                    onChange={(e) =>
                      setTransferData({ ...transferData, class_id: Number(e.target.value), section_id: undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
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
                  <label className="block font-semibold mb-1 text-[#29231F]">Section Allocation</label>
                  <select
                    value={transferData.section_id || ""}
                    onChange={(e) =>
                      setTransferData({ ...transferData, section_id: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="">Select Section</option>
                    {transferClassObj?.sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        Section {s.name} ({s.student_count}/{s.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Roll Number</label>
                  <input
                    type="number"
                    value={transferData.roll_number || ""}
                    onChange={(e) =>
                      setTransferData({ ...transferData, roll_number: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="New roll number"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Transfer Reason / Remarks</label>
                  <input
                    type="text"
                    value={transferData.remarks}
                    onChange={(e) => setTransferData({ ...transferData, remarks: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="e.g. Mid-term section rebalancing"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowTransferModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Processing..." : "Confirm Transfer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Link New Guardian */}
        {showLinkGuardianModal && selectedStudent && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Add Guardian for {selectedStudent.full_name}
                </h3>
                <button
                  onClick={() => setShowLinkGuardianModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddGuardian} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">First Name *</label>
                    <input
                      type="text"
                      value={newGuardianData.first_name}
                      onChange={(e) => setNewGuardianData({ ...newGuardianData, first_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">Last Name *</label>
                    <input
                      type="text"
                      value={newGuardianData.last_name}
                      onChange={(e) => setNewGuardianData({ ...newGuardianData, last_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">Relationship *</label>
                    <select
                      value={newGuardianData.relationship_type}
                      onChange={(e) => setNewGuardianData({ ...newGuardianData, relationship_type: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    >
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Legal Guardian">Legal Guardian</option>
                      <option value="Grandparent">Grandparent</option>
                      <option value="Uncle">Uncle</option>
                      <option value="Aunt">Aunt</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">Phone Number *</label>
                    <input
                      type="tel"
                      value={newGuardianData.phone}
                      onChange={(e) => setNewGuardianData({ ...newGuardianData, phone: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Email Address</label>
                  <input
                    type="email"
                    value={newGuardianData.email}
                    onChange={(e) => setNewGuardianData({ ...newGuardianData, email: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-1.5 font-semibold text-[#29231F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newGuardianData.is_emergency_contact}
                      onChange={(e) => setNewGuardianData({ ...newGuardianData, is_emergency_contact: e.target.checked })}
                      className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                    />
                    <span>Emergency Contact</span>
                  </label>
                  <label className="flex items-center gap-1.5 font-semibold text-[#29231F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newGuardianData.is_authorized_pickup}
                      onChange={(e) => setNewGuardianData({ ...newGuardianData, is_authorized_pickup: e.target.checked })}
                      className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                    />
                    <span>Authorized Pickup</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowLinkGuardianModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Saving..." : "Link Guardian"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Update Student Status */}
        {showStatusModal && selectedStudent && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-xs w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Update Student Status</h3>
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
                    <option value="Inactive">Inactive</option>
                    <option value="Transferred">Transferred</option>
                    <option value="Graduated">Graduated</option>
                    <option value="Suspended">Suspended</option>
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
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleRegister} className="space-y-4 text-xs">
                {/* Academic Placement */}
                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl space-y-3">
                  <h4 className="font-bold text-[#4A3325] text-xs">Academic Class Allocation</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Target Class *</label>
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
                      <label className="block font-semibold mb-1 text-[#29231F]">Section Allocation</label>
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
                      <label className="block font-semibold mb-1 text-[#29231F]">Roll Number</label>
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
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">First Name *</label>
                      <input
                        type="text"
                        value={newStudent.first_name}
                        onChange={(e) => setNewStudent({ ...newStudent, first_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Middle Name</label>
                      <input
                        type="text"
                        value={newStudent.middle_name}
                        onChange={(e) => setNewStudent({ ...newStudent, middle_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Last Name *</label>
                      <input
                        type="text"
                        value={newStudent.last_name}
                        onChange={(e) => setNewStudent({ ...newStudent, last_name: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Date of Birth *</label>
                      <input
                        type="date"
                        value={newStudent.date_of_birth}
                        onChange={(e) => setNewStudent({ ...newStudent, date_of_birth: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Gender *</label>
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
                      <label className="block font-semibold mb-1 text-[#29231F]">Blood Group</label>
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
                      <label className="block font-semibold mb-1 text-[#29231F]">Category</label>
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
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Religion</label>
                      <input
                        type="text"
                        value={newStudent.religion}
                        onChange={(e) => setNewStudent({ ...newStudent, religion: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Mother Tongue</label>
                      <input
                        type="text"
                        value={newStudent.mother_tongue}
                        onChange={(e) => setNewStudent({ ...newStudent, mother_tongue: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Primary Phone *</label>
                      <input
                        type="tel"
                        value={newStudent.primary_phone}
                        onChange={(e) => setNewStudent({ ...newStudent, primary_phone: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Emergency Contact</label>
                      <input
                        type="tel"
                        value={newStudent.emergency_contact}
                        onChange={(e) => setNewStudent({ ...newStudent, emergency_contact: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Residential Details */}
                <div>
                  <h4 className="font-bold text-[#4A3325] text-xs mb-2">Residential Address</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1 text-[#29231F]">Street Address *</label>
                      <input
                        type="text"
                        value={newStudent.address}
                        onChange={(e) => setNewStudent({ ...newStudent, address: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">City *</label>
                      <input
                        type="text"
                        value={newStudent.city}
                        onChange={(e) => setNewStudent({ ...newStudent, city: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Postal Code *</label>
                      <input
                        type="text"
                        value={newStudent.postal_code}
                        onChange={(e) => setNewStudent({ ...newStudent, postal_code: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Medical Notes */}
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Medical Notes & Allergies</label>
                  <textarea
                    rows={2}
                    value={newStudent.medical_notes}
                    onChange={(e) => setNewStudent({ ...newStudent, medical_notes: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="Specific allergies, dietary instructions, or chronic conditions..."
                  />
                </div>

                {/* Guardian Info */}
                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl space-y-3">
                  <h4 className="font-bold text-[#4A3325] text-xs">Primary Guardian Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Guardian Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Rajiv Kumar"
                        value={newStudent.guardian_name}
                        onChange={(e) => setNewStudent({ ...newStudent, guardian_name: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Relationship</label>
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
                      <label className="block font-semibold mb-1 text-[#29231F]">Guardian Phone</label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 9876543210"
                        value={newStudent.guardian_phone}
                        onChange={(e) => setNewStudent({ ...newStudent, guardian_phone: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg shadow-xs cursor-pointer"
                  >
                    {submitting ? "Registering Student..." : "Complete Student Enrollment"}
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
