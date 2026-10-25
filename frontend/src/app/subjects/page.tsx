"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, SubjectItem, ClassSubjectItem, ClassItem, TeacherItem } from "@/lib/api";
import {
  BookMarked,
  Plus,
  Search,
  BookOpen,
  Award,
  Layers,
  GraduationCap,
  Users,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Calendar,
  Sparkles
} from "lucide-react";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [assignments, setAssignments] = useState<ClassSubjectItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"catalog" | "assignments">("catalog");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);

  // Form states
  const [newSubject, setNewSubject] = useState({
    name: "",
    code: "",
    type: "Theory",
    category: "Core",
    department: "Academics",
    credit_hours: 5,
    description: "",
  });

  const [assignForm, setAssignForm] = useState({
    class_id: 0,
    subject_id: 0,
    teacher_id: 0,
    is_compulsory: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [subs, assigns, cls, tchs] = await Promise.all([
        api.getSubjects(),
        api.getClassSubjectAssignments(),
        api.getClasses(),
        api.getTeachers(),
      ]);
      setSubjects(subs);
      setAssignments(assigns);
      setClasses(cls);
      setTeachers(tchs);

      if (cls.length > 0 && subs.length > 0) {
        setAssignForm((prev) => ({
          ...prev,
          class_id: cls[0].id,
          subject_id: subs[0].id,
          teacher_id: tchs.length > 0 ? tchs[0].id : 0,
        }));
      }
    } catch (err: any) {
      console.error("Failed to load subjects data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await api.createSubject({
        name: newSubject.name,
        code: newSubject.code,
        type: newSubject.type,
        category: newSubject.category,
        department: newSubject.department,
        credit_hours: Number(newSubject.credit_hours),
        description: newSubject.description || undefined,
      });
      setSuccessMsg(`Subject "${created.name} (${created.code})" created successfully.`);
      setShowAddSubjectModal(false);
      setNewSubject({
        name: "",
        code: "",
        type: "Theory",
        category: "Core",
        department: "Academics",
        credit_hours: 5,
        description: "",
      });
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.assignSubjectToClass({
        class_id: Number(assignForm.class_id),
        subject_id: Number(assignForm.subject_id),
        teacher_id: assignForm.teacher_id ? Number(assignForm.teacher_id) : undefined,
        is_compulsory: Boolean(assignForm.is_compulsory),
      });
      setSuccessMsg("Subject successfully assigned to class curriculum.");
      setShowAssignModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to assign subject");
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered subjects
  const filteredSubjects = subjects.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.department.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = selectedDepartment === "all" || s.department === selectedDepartment;
    const matchesCat = selectedCategory === "all" || s.category === selectedCategory;
    return matchesSearch && matchesDept && matchesCat;
  });

  const departments = Array.from(new Set(subjects.map((s) => s.department)));
  const coreCount = subjects.filter((s) => s.category === "Core").length;
  const practicalCount = subjects.filter((s) => s.type.includes("Practical")).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header and Breadcrumbs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#766B63] mb-1">
              <span>Home</span>
              <span>/</span>
              <span>Academics</span>
              <span>/</span>
              <span className="text-[#6F4E37] font-semibold">Subjects & Curriculum</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Subjects & Curriculum Catalog</h1>
            <p className="text-sm text-[#766B63]">
              Standardized disciplines, credit hours, lab categories, and teacher allocations
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setErrorMsg(null);
                setSuccessMsg(null);
                setShowAssignModal(true);
              }}
              className="px-4 py-2 border border-[#6F4E37] text-[#6F4E37] hover:bg-[#FAF8F5] rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
            >
              <Calendar className="w-4 h-4" />
              Assign to Class
            </button>
            <button
              onClick={() => {
                setErrorMsg(null);
                setSuccessMsg(null);
                setShowAddSubjectModal(true);
              }}
              className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>
        </div>

        {/* Success / Error Alerts */}
        {successMsg && (
          <div className="p-3 bg-[#387A54]/10 border border-[#387A54]/20 rounded-lg flex items-center justify-between text-xs text-[#387A54] animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-[#B54747]/10 border border-[#B54747]/20 rounded-lg flex items-center justify-between text-xs text-[#B54747] animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Total Subjects</p>
              <p className="text-2xl font-bold text-[#4A3325]">{subjects.length}</p>
              <p className="text-[11px] text-[#766B63]">Active curriculum list</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Core Disciplines</p>
              <p className="text-2xl font-bold text-[#4A3325]">{coreCount}</p>
              <p className="text-[11px] text-[#766B63]">Compulsory subjects</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#B08968]">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Lab / Practicals</p>
              <p className="text-2xl font-bold text-[#4A3325]">{practicalCount}</p>
              <p className="text-[11px] text-[#766B63]">With lab curriculum</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Class Allocations</p>
              <p className="text-2xl font-bold text-[#4A3325]">{assignments.length}</p>
              <p className="text-[11px] text-[#766B63]">Active mappings</p>
            </div>
          </div>
        </div>

        {/* Tabs & Filters */}
        <div className="bg-white rounded-xl border border-[#E7DED5] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E7DED5] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FAF8F5]/50">
            {/* View Switcher */}
            <div className="flex items-center gap-2 border border-[#E7DED5] rounded-lg p-1 bg-white">
              <button
                onClick={() => setActiveTab("catalog")}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "catalog"
                    ? "bg-[#6F4E37] text-white shadow-xs"
                    : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Subject Catalog ({subjects.length})
              </button>
              <button
                onClick={() => setActiveTab("assignments")}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "assignments"
                    ? "bg-[#6F4E37] text-white shadow-xs"
                    : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Class Curriculum Mappings ({assignments.length})
              </button>
            </div>

            {/* Search and Filters */}
            {activeTab === "catalog" && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[200px]">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#766B63]" />
                  <input
                    type="text"
                    placeholder="Search subject or code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Categories</option>
                  <option value="Core">Core</option>
                  <option value="Elective">Elective</option>
                  <option value="Language">Language</option>
                  <option value="Vocational">Vocational</option>
                  <option value="Co-Curricular">Co-Curricular</option>
                </select>
              </div>
            )}
          </div>

          {/* Tab 1: Subject Catalog */}
          {activeTab === "catalog" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7DED5] bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Subject Name</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-center">Credit Hours</th>
                    <th className="py-3 px-4">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7DED5] text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#766B63]">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                        Loading subjects catalog...
                      </td>
                    </tr>
                  ) : filteredSubjects.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#766B63]">
                        No subjects found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredSubjects.map((sub) => (
                      <tr key={sub.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#6F4E37]">
                          <span className="px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#E7DED5]">
                            {sub.code}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#29231F] flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#B08968]" />
                          {sub.name}
                        </td>
                        <td className="py-3.5 px-4 text-[#766B63]">{sub.department}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              sub.type.includes("Practical")
                                ? "bg-[#567A9B]/10 text-[#567A9B] border border-[#567A9B]/20"
                                : "bg-[#6F4E37]/10 text-[#6F4E37] border border-[#6F4E37]/20"
                            }`}
                          >
                            {sub.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E8DCCF]/50 text-[#4A3325]">
                            {sub.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-[#4A3325]">
                          {sub.credit_hours} hrs/wk
                        </td>
                        <td className="py-3.5 px-4 text-[#766B63] max-w-[280px] truncate">
                          {sub.description || "Standard prescribed curriculum"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 2: Class Assignments */}
          {activeTab === "assignments" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7DED5] bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                    <th className="py-3 px-4">Class Level</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Subject Code</th>
                    <th className="py-3 px-4">Assigned Faculty</th>
                    <th className="py-3 px-4">Compulsory Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7DED5] text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#766B63]">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                        Loading curriculum assignments...
                      </td>
                    </tr>
                  ) : assignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#766B63]">
                        No subjects mapped to classes yet. Click "Assign to Class" above.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[#4A3325] flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-[#6F4E37]" />
                          {item.class_name}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#29231F]">
                          {item.subject_name}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#766B63]">
                          {item.subject_code}
                        </td>
                        <td className="py-3.5 px-4 text-[#29231F]">
                          {item.teacher_name ? (
                            <span className="flex items-center gap-2 font-medium text-[#4A3325]">
                              <Users className="w-3.5 h-3.5 text-[#B08968]" />
                              {item.teacher_name}
                            </span>
                          ) : (
                            <span className="text-amber-600 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {item.is_compulsory ? (
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/20">
                              Compulsory
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#766B63]/10 text-[#766B63]">
                              Elective
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal 1: Create Subject */}
        {showAddSubjectModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-[#E7DED5] shadow-xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <BookMarked className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base">Add New Subject</h3>
                </div>
                <button
                  onClick={() => setShowAddSubjectModal(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubject} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Subject Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Computer Science"
                      value={newSubject.name}
                      onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Subject Code *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CS-101"
                      value={newSubject.code}
                      onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] uppercase font-mono focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Department
                    </label>
                    <select
                      value={newSubject.department}
                      onChange={(e) => setNewSubject({ ...newSubject, department: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Academics">Academics</option>
                      <option value="Sciences">Sciences</option>
                      <option value="Languages">Languages</option>
                      <option value="Commerce">Commerce</option>
                      <option value="Humanities">Humanities</option>
                      <option value="Physical Education">Physical Education</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Type
                    </label>
                    <select
                      value={newSubject.type}
                      onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Theory">Theory</option>
                      <option value="Practical">Practical</option>
                      <option value="Theory + Practical">Theory + Practical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Category
                    </label>
                    <select
                      value={newSubject.category}
                      onChange={(e) => setNewSubject({ ...newSubject, category: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Core">Core</option>
                      <option value="Elective">Elective</option>
                      <option value="Language">Language</option>
                      <option value="Vocational">Vocational</option>
                      <option value="Co-Curricular">Co-Curricular</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Credit Hours (Periods per week)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={newSubject.credit_hours}
                    onChange={(e) => setNewSubject({ ...newSubject, credit_hours: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Description / Syllabus Summary
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Brief description of learning outcomes..."
                    value={newSubject.description}
                    onChange={(e) => setNewSubject({ ...newSubject, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] text-[#766B63] hover:bg-[#FAF8F5] rounded-lg text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Create Subject
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal 2: Assign Subject to Class */}
        {showAssignModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-[#E7DED5] shadow-xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <Calendar className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base">Assign Subject to Class</h3>
                </div>
                <button
                  onClick={() => setShowAssignModal(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAssignSubject} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Select Academic Class *
                  </label>
                  <select
                    required
                    value={assignForm.class_id}
                    onChange={(e) => setAssignForm({ ...assignForm, class_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.stage})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Select Subject *
                  </label>
                  <select
                    required
                    value={assignForm.subject_id}
                    onChange={(e) => setAssignForm({ ...assignForm, subject_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code}] {s.name} ({s.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Assign Faculty / Teacher
                  </label>
                  <select
                    value={assignForm.teacher_id}
                    onChange={(e) => setAssignForm({ ...assignForm, teacher_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value={0}>-- Leave Unassigned --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.designation} - {t.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="compulsory"
                    checked={assignForm.is_compulsory}
                    onChange={(e) => setAssignForm({ ...assignForm, is_compulsory: e.target.checked })}
                    className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                  />
                  <label htmlFor="compulsory" className="text-xs text-[#4A3325] font-medium cursor-pointer">
                    Compulsory Subject for all students in this class
                  </label>
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] text-[#766B63] hover:bg-[#FAF8F5] rounded-lg text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Mapping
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
