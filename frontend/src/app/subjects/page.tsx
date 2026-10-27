"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  SubjectItem,
  ClassSubjectItem,
  SubjectAllocationItem,
  ClassItem,
  TeacherItem,
  AcademicYearData
} from "@/lib/api";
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
  Sparkles,
  Edit2,
  Trash2,
  Power,
  Filter,
  Check,
  ChevronRight,
  ShieldCheck,
  Briefcase
} from "lucide-react";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [assignments, setAssignments] = useState<ClassSubjectItem[]>([]);
  const [teacherAllocations, setTeacherAllocations] = useState<SubjectAllocationItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);
  const [loading, setLoading] = useState(true);

  // Tabs: catalog | class_allocations | teacher_allocations
  const [activeTab, setActiveTab] = useState<"catalog" | "class_allocations" | "teacher_allocations">("catalog");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [filterClassId, setFilterClassId] = useState<string>("all");
  const [filterTeacherId, setFilterTeacherId] = useState<string>("all");

  // Modals
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [showEditSubjectModal, setShowEditSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);

  const [showAssignClassModal, setShowAssignClassModal] = useState(false);
  const [showAssignTeacherModal, setShowAssignTeacherModal] = useState(false);

  // Form states
  const [newSubject, setNewSubject] = useState({
    name: "",
    code: "",
    type: "Theory",
    category: "Core",
    department: "Academics",
    credit_hours: 5,
    description: "",
    status: "Active",
  });

  const [editSubjectForm, setEditSubjectForm] = useState({
    name: "",
    code: "",
    type: "Theory",
    category: "Core",
    department: "Academics",
    credit_hours: 5,
    description: "",
    status: "Active",
  });

  const [classAssignForm, setClassAssignForm] = useState({
    class_id: 0,
    subject_id: 0,
    academic_year_id: 1,
    teacher_id: 0,
    is_compulsory: true,
  });

  const [teacherAssignForm, setTeacherAssignForm] = useState({
    academic_year_id: 1,
    teacher_id: 0,
    subject_id: 0,
    class_id: 0,
    section_id: 0,
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [subs, assigns, allocs, cls, tchs, years] = await Promise.all([
        api.getSubjects(),
        api.getClassSubjectAssignments(),
        api.getSubjectAllocations(),
        api.getClasses(),
        api.getTeachers(),
        api.getAcademicYears(),
      ]);
      setSubjects(subs);
      setAssignments(assigns);
      setTeacherAllocations(allocs);
      setClasses(cls);
      setTeachers(tchs);
      setAcademicYears(years);

      const activeYear = years.find((y) => y.is_current) || years[0];

      if (cls.length > 0 && subs.length > 0) {
        setClassAssignForm((prev) => ({
          ...prev,
          class_id: cls[0].id,
          subject_id: subs[0].id,
          academic_year_id: activeYear ? activeYear.id : 1,
          teacher_id: tchs.length > 0 ? tchs[0].id : 0,
        }));

        setTeacherAssignForm({
          academic_year_id: activeYear ? activeYear.id : 1,
          teacher_id: tchs.length > 0 ? tchs[0].id : 0,
          subject_id: subs[0].id,
          class_id: cls[0].id,
          section_id: cls[0].sections && cls[0].sections.length > 0 ? cls[0].sections[0].id : 0,
        });
      }
    } catch (err: any) {
      console.error("Failed to load subjects data:", err);
      setErrorMsg(err.message || "Failed to load subjects data");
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
        name: newSubject.name.trim(),
        code: newSubject.code.trim().toUpperCase(),
        type: newSubject.type,
        category: newSubject.category,
        department: newSubject.department,
        credit_hours: Number(newSubject.credit_hours),
        description: newSubject.description || undefined,
        status: newSubject.status,
      });
      setSuccessMsg(`Subject "${created.name} (${created.code})" successfully created.`);
      setShowAddSubjectModal(false);
      setNewSubject({
        name: "",
        code: "",
        type: "Theory",
        category: "Core",
        department: "Academics",
        credit_hours: 5,
        description: "",
        status: "Active",
      });
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (sub: SubjectItem) => {
    setEditingSubject(sub);
    setEditSubjectForm({
      name: sub.name,
      code: sub.code,
      type: sub.type || "Theory",
      category: sub.category || "Core",
      department: sub.department || "Academics",
      credit_hours: sub.credit_hours || 5,
      description: sub.description || "",
      status: sub.status || "Active",
    });
    setShowEditSubjectModal(true);
  };

  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await api.updateSubject(editingSubject.id, {
        name: editSubjectForm.name.trim(),
        code: editSubjectForm.code.trim().toUpperCase(),
        type: editSubjectForm.type,
        category: editSubjectForm.category,
        department: editSubjectForm.department,
        credit_hours: Number(editSubjectForm.credit_hours),
        description: editSubjectForm.description || undefined,
        status: editSubjectForm.status,
      });
      setSuccessMsg(`Subject "${updated.name}" updated successfully.`);
      setShowEditSubjectModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (sub: SubjectItem) => {
    const nextStatus = sub.status === "Active" ? "Inactive" : "Active";
    try {
      await api.updateSubjectStatus(sub.id, nextStatus);
      setSuccessMsg(`Subject "${sub.name}" status changed to ${nextStatus}.`);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to change status");
    }
  };

  const handleDeleteSubject = async (sub: SubjectItem) => {
    if (!confirm(`Are you sure you want to delete subject "${sub.name} (${sub.code})"?`)) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.deleteSubject(sub.id);
      setSuccessMsg(`Subject "${sub.name}" was successfully deleted.`);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Deletion prevented: subject is referenced in active records.");
    }
  };

  const handleAssignClassSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.assignSubjectToClass({
        class_id: Number(classAssignForm.class_id),
        subject_id: Number(classAssignForm.subject_id),
        academic_year_id: Number(classAssignForm.academic_year_id),
        teacher_id: classAssignForm.teacher_id ? Number(classAssignForm.teacher_id) : undefined,
        is_compulsory: classAssignForm.is_compulsory,
      });
      setSuccessMsg("Subject curriculum allocation updated.");
      setShowAssignClassModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to assign subject to class");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignTeacherSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.createSubjectAllocation({
        academic_year_id: Number(teacherAssignForm.academic_year_id),
        teacher_id: Number(teacherAssignForm.teacher_id),
        subject_id: Number(teacherAssignForm.subject_id),
        class_id: Number(teacherAssignForm.class_id),
        section_id: teacherAssignForm.section_id ? Number(teacherAssignForm.section_id) : undefined,
        status: "Active",
      });
      setSuccessMsg("Teacher assigned to subject and section successfully.");
      setShowAssignTeacherModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to allocate teacher to subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacherAllocation = async (allocId: number) => {
    if (!confirm("Are you sure you want to remove this teacher-subject allocation?")) return;
    try {
      await api.deleteSubjectAllocation(allocId);
      setSuccessMsg("Allocation removed successfully.");
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to remove allocation");
    }
  };

  // Filtered Subject Catalog
  const filteredSubjects = subjects.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.department && s.department.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesDept = selectedDepartment === "all" || s.department === selectedDepartment;
    const matchesCat = selectedCategory === "all" || s.category === selectedCategory;
    const matchesType = selectedType === "all" || (s.type && s.type.toLowerCase() === selectedType.toLowerCase());
    const matchesStatus = selectedStatus === "all" || (s.status || "Active") === selectedStatus;

    return matchesSearch && matchesDept && matchesCat && matchesType && matchesStatus;
  });

  // Filtered Class Allocations
  const filteredAssignments = assignments.filter((a) => {
    if (filterClassId !== "all" && a.class_id !== Number(filterClassId)) return false;
    return true;
  });

  // Filtered Teacher Allocations
  const filteredTeacherAllocations = teacherAllocations.filter((a) => {
    if (filterTeacherId !== "all" && a.teacher_id !== Number(filterTeacherId)) return false;
    if (filterClassId !== "all" && a.class_id !== Number(filterClassId)) return false;
    return true;
  });

  const departments = Array.from(new Set(subjects.map((s) => s.department).filter(Boolean)));
  const categories = Array.from(new Set(subjects.map((s) => s.category).filter(Boolean)));

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EFEBE7] pb-5">
          <div>
            <div className="flex items-center gap-2 text-sm text-[#795548] font-medium mb-1">
              <BookOpen className="w-4 h-4" />
              <span>Academic Curriculum & Faculty</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4E342E]">Subject Management</h1>
            <p className="text-sm text-[#A1887F]">
              Curriculum catalog, class-subject allocations, and teacher-course faculty assignments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "catalog" && (
              <button
                onClick={() => setShowAddSubjectModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition shadow-sm font-medium text-sm"
              >
                <Plus className="w-4 h-4" />
                Add New Subject
              </button>
            )}
            {activeTab === "class_allocations" && (
              <button
                onClick={() => setShowAssignClassModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition shadow-sm font-medium text-sm"
              >
                <Plus className="w-4 h-4" />
                Assign Class Subject
              </button>
            )}
            {activeTab === "teacher_allocations" && (
              <button
                onClick={() => setShowAssignTeacherModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition shadow-sm font-medium text-sm"
              >
                <Plus className="w-4 h-4" />
                Assign Teacher to Subject
              </button>
            )}
          </div>
        </div>

        {/* Feedback Alerts */}
        {successMsg && (
          <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)}>
              <X className="w-4 h-4 text-emerald-500 hover:text-emerald-700" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center justify-between p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}>
              <X className="w-4 h-4 text-rose-500 hover:text-rose-700" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-[#EFEBE7] bg-[#FAF8F6] p-1.5 rounded-xl gap-2">
          <button
            onClick={() => setActiveTab("catalog")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === "catalog"
                ? "bg-white text-[#4E342E] shadow-sm font-semibold"
                : "text-[#795548] hover:text-[#4E342E] hover:bg-[#EFEBE7]/50"
            }`}
          >
            <BookMarked className="w-4 h-4" />
            Subject Catalog ({subjects.length})
          </button>
          <button
            onClick={() => setActiveTab("class_allocations")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === "class_allocations"
                ? "bg-white text-[#4E342E] shadow-sm font-semibold"
                : "text-[#795548] hover:text-[#4E342E] hover:bg-[#EFEBE7]/50"
            }`}
          >
            <Layers className="w-4 h-4" />
            Class Curriculum Allocations ({assignments.length})
          </button>
          <button
            onClick={() => setActiveTab("teacher_allocations")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === "teacher_allocations"
                ? "bg-white text-[#4E342E] shadow-sm font-semibold"
                : "text-[#795548] hover:text-[#4E342E] hover:bg-[#EFEBE7]/50"
            }`}
          >
            <Users className="w-4 h-4" />
            Teacher-Subject Allocations ({teacherAllocations.length})
          </button>
        </div>

        {/* TAB 1: SUBJECT CATALOG */}
        {activeTab === "catalog" && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="bg-[#FAF8F6] p-4 rounded-xl border border-[#EFEBE7] flex flex-wrap gap-3 items-center justify-between">
              <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-[#EFEBE7] w-full md:w-80 shadow-sm">
                <Search className="w-4 h-4 text-[#A1887F]" />
                <input
                  type="text"
                  placeholder="Search by code or title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-sm outline-none text-[#4E342E] placeholder-[#A1887F]"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")}>
                    <X className="w-3.5 h-3.5 text-[#A1887F]" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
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
                  className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
                >
                  <option value="all">All Types</option>
                  <option value="Core">Core</option>
                  <option value="Elective">Elective</option>
                  <option value="Practical">Practical</option>
                  <option value="Language">Language</option>
                  <option value="Theory">Theory</option>
                  <option value="Theory + Practical">Theory + Practical</option>
                  <option value="Other">Other</option>
                </select>

                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
                >
                  <option value="all">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F6] text-[#4E342E] text-xs uppercase font-semibold border-b border-[#EFEBE7]">
                    <th className="px-5 py-3.5">Code</th>
                    <th className="px-5 py-3.5">Subject Name</th>
                    <th className="px-5 py-3.5">Type / Category</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5 text-center">Credit Hours</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7] text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-[#A1887F]">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#795548]" />
                        Loading curriculum subjects...
                      </td>
                    </tr>
                  ) : filteredSubjects.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-[#A1887F]">
                        <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#795548]" />
                        No subjects found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredSubjects.map((s) => (
                      <tr key={s.id} className="hover:bg-[#FAF8F6]/60 transition">
                        <td className="px-5 py-4 font-mono font-semibold text-[#795548]">{s.code}</td>
                        <td className="px-5 py-4 font-medium text-[#4E342E]">
                          <div>{s.name}</div>
                          {s.description && (
                            <div className="text-xs text-[#A1887F] line-clamp-1">{s.description}</div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#EFEBE7] text-[#4E342E]">
                              {s.type || "Theory"}
                            </span>
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#FAF8F6] border border-[#EFEBE7] text-[#795548]">
                              {s.category || "Core"}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-[#795548]">{s.department || "General"}</td>
                        <td className="px-5 py-4 text-center font-medium text-[#4E342E]">
                          {s.credit_hours || 5} hrs/wk
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                              (s.status || "Active") === "Active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                (s.status || "Active") === "Active" ? "bg-emerald-500" : "bg-zinc-400"
                              }`}
                            />
                            {s.status || "Active"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleStatus(s)}
                              title={s.status === "Active" ? "Deactivate Subject" : "Activate Subject"}
                              className={`p-1.5 rounded-lg border transition ${
                                s.status === "Active"
                                  ? "text-[#795548] border-[#EFEBE7] hover:bg-[#EFEBE7]"
                                  : "text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(s)}
                              title="Edit Subject"
                              className="p-1.5 text-[#795548] hover:bg-[#EFEBE7] border border-[#EFEBE7] rounded-lg transition"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSubject(s)}
                              title="Delete Subject"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CLASS CURRICULUM ALLOCATIONS */}
        {activeTab === "class_allocations" && (
          <div className="space-y-4">
            <div className="bg-[#FAF8F6] p-4 rounded-xl border border-[#EFEBE7] flex flex-wrap gap-3 items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#795548]">Filter by Class:</span>
                <select
                  value={filterClassId}
                  onChange={(e) => setFilterClassId(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
                >
                  <option value="all">All Classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs text-[#A1887F]">
                Showing {filteredAssignments.length} curriculum allocations across all standard grades
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F6] text-[#4E342E] text-xs uppercase font-semibold border-b border-[#EFEBE7]">
                    <th className="px-5 py-3.5">Class / Standard</th>
                    <th className="px-5 py-3.5">Subject Code</th>
                    <th className="px-5 py-3.5">Subject Name</th>
                    <th className="px-5 py-3.5">Faculty Lead</th>
                    <th className="px-5 py-3.5 text-center">Type</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7] text-sm">
                  {filteredAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-[#A1887F]">
                        No class subject allocations found.
                      </td>
                    </tr>
                  ) : (
                    filteredAssignments.map((a) => (
                      <tr key={a.id} className="hover:bg-[#FAF8F6]/60 transition">
                        <td className="px-5 py-4 font-medium text-[#4E342E] flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-[#795548]" />
                          <span>{a.class_name}</span>
                        </td>
                        <td className="px-5 py-4 font-mono text-[#795548] font-semibold">{a.subject_code}</td>
                        <td className="px-5 py-4 font-medium text-[#4E342E]">{a.subject_name}</td>
                        <td className="px-5 py-4 text-[#795548]">
                          {a.teacher_name || <span className="text-[#A1887F] italic">Unassigned</span>}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              a.is_compulsory
                                ? "bg-[#795548] text-white"
                                : "bg-[#FAF8F6] text-[#795548] border border-[#EFEBE7]"
                            }`}
                          >
                            {a.is_compulsory ? "Compulsory" : "Elective"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {a.status || "Active"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: TEACHER-SUBJECT ALLOCATIONS */}
        {activeTab === "teacher_allocations" && (
          <div className="space-y-4">
            <div className="bg-[#FAF8F6] p-4 rounded-xl border border-[#EFEBE7] flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#795548]">Filter Teacher:</span>
                  <select
                    value={filterTeacherId}
                    onChange={(e) => setFilterTeacherId(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
                  >
                    <option value="all">All Teachers</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name} ({t.designation || "Faculty"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#795548]">Class:</span>
                  <select
                    value={filterClassId}
                    onChange={(e) => setFilterClassId(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#EFEBE7] rounded-lg text-sm text-[#4E342E] outline-none shadow-sm"
                  >
                    <option value="all">All Classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs text-[#A1887F]">
                Active teacher course loads and section allocation registry
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F6] text-[#4E342E] text-xs uppercase font-semibold border-b border-[#EFEBE7]">
                    <th className="px-5 py-3.5">Teacher / Faculty</th>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-5 py-3.5">Class & Section</th>
                    <th className="px-5 py-3.5">Academic Session</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBE7] text-sm">
                  {filteredTeacherAllocations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-[#A1887F]">
                        No teacher-subject allocations found. Click "Assign Teacher to Subject" to create one.
                      </td>
                    </tr>
                  ) : (
                    filteredTeacherAllocations.map((a) => (
                      <tr key={a.id} className="hover:bg-[#FAF8F6]/60 transition">
                        <td className="px-5 py-4 font-medium text-[#4E342E]">
                          <div className="flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-[#795548]" />
                            <span>{a.teacher_name}</span>
                          </div>
                          {a.teacher_code && (
                            <div className="text-xs font-mono text-[#A1887F]">{a.teacher_code}</div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-semibold text-[#795548] mr-2">[{a.subject_code}]</span>
                          <span className="text-[#4E342E]">{a.subject_name}</span>
                        </td>
                        <td className="px-5 py-4 text-[#4E342E]">
                          <span className="font-medium">{a.class_name}</span>
                          {a.section_name && (
                            <span className="ml-1 text-xs px-2 py-0.5 rounded bg-[#FAF8F6] border border-[#EFEBE7] text-[#795548]">
                              {a.section_name}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#795548]">
                          {a.academic_year_name || "Current Year"}
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {a.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => handleDeleteTeacherAllocation(a.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition"
                            title="Remove Allocation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL: ADD SUBJECT */}
        {showAddSubjectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#EFEBE7] shadow-xl overflow-hidden animate-in fade-in">
              <div className="px-6 py-4 bg-[#FAF8F6] border-b border-[#EFEBE7] flex items-center justify-between">
                <h3 className="font-semibold text-lg text-[#4E342E] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#795548]" />
                  Add New Subject
                </h3>
                <button
                  onClick={() => setShowAddSubjectModal(false)}
                  className="text-[#A1887F] hover:text-[#4E342E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubject} className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">
                      Subject Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Physics"
                      value={newSubject.name}
                      onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">
                      Subject Code * (Unique)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. PHY-10"
                      value={newSubject.code}
                      onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548] font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Type</label>
                    <select
                      value={newSubject.type}
                      onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    >
                      <option value="Core">Core</option>
                      <option value="Elective">Elective</option>
                      <option value="Practical">Practical</option>
                      <option value="Language">Language</option>
                      <option value="Theory">Theory</option>
                      <option value="Theory + Practical">Theory + Practical</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Category</label>
                    <select
                      value={newSubject.category}
                      onChange={(e) => setNewSubject({ ...newSubject, category: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    >
                      <option value="Core">Core</option>
                      <option value="Elective">Elective</option>
                      <option value="Language">Language</option>
                      <option value="Vocational">Vocational</option>
                      <option value="Co-Curricular">Co-Curricular</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Department</label>
                    <input
                      type="text"
                      placeholder="e.g. Science"
                      value={newSubject.department}
                      onChange={(e) => setNewSubject({ ...newSubject, department: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">
                      Credit Hours / Week
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={newSubject.credit_hours}
                      onChange={(e) => setNewSubject({ ...newSubject, credit_hours: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Description</label>
                  <textarea
                    rows={2}
                    placeholder="Brief description of syllabus or learning outcomes..."
                    value={newSubject.description}
                    onChange={(e) => setNewSubject({ ...newSubject, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFEBE7]">
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectModal(false)}
                    className="px-4 py-2 text-[#795548] hover:bg-[#FAF8F6] rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition flex items-center gap-2 font-medium"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Subject
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: EDIT SUBJECT */}
        {showEditSubjectModal && editingSubject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#EFEBE7] shadow-xl overflow-hidden animate-in fade-in">
              <div className="px-6 py-4 bg-[#FAF8F6] border-b border-[#EFEBE7] flex items-center justify-between">
                <h3 className="font-semibold text-lg text-[#4E342E] flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-[#795548]" />
                  Edit Subject: {editingSubject.name}
                </h3>
                <button
                  onClick={() => setShowEditSubjectModal(false)}
                  className="text-[#A1887F] hover:text-[#4E342E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateSubject} className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Subject Name *</label>
                    <input
                      type="text"
                      required
                      value={editSubjectForm.name}
                      onChange={(e) => setEditSubjectForm({ ...editSubjectForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Subject Code *</label>
                    <input
                      type="text"
                      required
                      value={editSubjectForm.code}
                      onChange={(e) => setEditSubjectForm({ ...editSubjectForm, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548] font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Type</label>
                    <select
                      value={editSubjectForm.type}
                      onChange={(e) => setEditSubjectForm({ ...editSubjectForm, type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    >
                      <option value="Core">Core</option>
                      <option value="Elective">Elective</option>
                      <option value="Practical">Practical</option>
                      <option value="Language">Language</option>
                      <option value="Theory">Theory</option>
                      <option value="Theory + Practical">Theory + Practical</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Status</label>
                    <select
                      value={editSubjectForm.status}
                      onChange={(e) => setEditSubjectForm({ ...editSubjectForm, status: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Department</label>
                    <input
                      type="text"
                      value={editSubjectForm.department}
                      onChange={(e) => setEditSubjectForm({ ...editSubjectForm, department: e.target.value })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Credit Hours</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={editSubjectForm.credit_hours}
                      onChange={(e) => setEditSubjectForm({ ...editSubjectForm, credit_hours: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editSubjectForm.description}
                    onChange={(e) => setEditSubjectForm({ ...editSubjectForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFEBE7]">
                  <button
                    type="button"
                    onClick={() => setShowEditSubjectModal(false)}
                    className="px-4 py-2 text-[#795548] hover:bg-[#FAF8F6] rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition flex items-center gap-2 font-medium"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Update Subject
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ASSIGN CLASS SUBJECT */}
        {showAssignClassModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#EFEBE7] shadow-xl overflow-hidden animate-in fade-in">
              <div className="px-6 py-4 bg-[#FAF8F6] border-b border-[#EFEBE7] flex items-center justify-between">
                <h3 className="font-semibold text-lg text-[#4E342E] flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#795548]" />
                  Class Curriculum Allocation
                </h3>
                <button
                  onClick={() => setShowAssignClassModal(false)}
                  className="text-[#A1887F] hover:text-[#4E342E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAssignClassSubject} className="p-6 space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Class / Standard *</label>
                  <select
                    required
                    value={classAssignForm.class_id}
                    onChange={(e) => setClassAssignForm({ ...classAssignForm, class_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Subject *</label>
                  <select
                    required
                    value={classAssignForm.subject_id}
                    onChange={(e) => setClassAssignForm({ ...classAssignForm, subject_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code}] {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Academic Year</label>
                  <select
                    value={classAssignForm.academic_year_id}
                    onChange={(e) => setClassAssignForm({ ...classAssignForm, academic_year_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    {academicYears.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name} {y.is_current ? "(Current)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Faculty Lead (Optional)</label>
                  <select
                    value={classAssignForm.teacher_id}
                    onChange={(e) => setClassAssignForm({ ...classAssignForm, teacher_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    <option value={0}>-- Unassigned --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name} ({t.designation || "Teacher"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="compulsoryCheck"
                    checked={classAssignForm.is_compulsory}
                    onChange={(e) => setClassAssignForm({ ...classAssignForm, is_compulsory: e.target.checked })}
                    className="rounded text-[#795548] focus:ring-[#795548] h-4 w-4"
                  />
                  <label htmlFor="compulsoryCheck" className="text-sm font-medium text-[#4E342E]">
                    Compulsory Curriculum Subject (uncheck for Elective)
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFEBE7]">
                  <button
                    type="button"
                    onClick={() => setShowAssignClassModal(false)}
                    className="px-4 py-2 text-[#795548] hover:bg-[#FAF8F6] rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition flex items-center gap-2 font-medium"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Allocation
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ASSIGN TEACHER TO SUBJECT */}
        {showAssignTeacherModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#EFEBE7] shadow-xl overflow-hidden animate-in fade-in">
              <div className="px-6 py-4 bg-[#FAF8F6] border-b border-[#EFEBE7] flex items-center justify-between">
                <h3 className="font-semibold text-lg text-[#4E342E] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#795548]" />
                  Teacher-Subject Allocation
                </h3>
                <button
                  onClick={() => setShowAssignTeacherModal(false)}
                  className="text-[#A1887F] hover:text-[#4E342E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAssignTeacherSubject} className="p-6 space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Teacher / Faculty *</label>
                  <select
                    required
                    value={teacherAssignForm.teacher_id}
                    onChange={(e) => setTeacherAssignForm({ ...teacherAssignForm, teacher_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name} ({t.designation || "Teacher"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Subject *</label>
                  <select
                    required
                    value={teacherAssignForm.subject_id}
                    onChange={(e) => setTeacherAssignForm({ ...teacherAssignForm, subject_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code}] {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Class *</label>
                    <select
                      required
                      value={teacherAssignForm.class_id}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        const cls = classes.find((c) => c.id === cid);
                        setTeacherAssignForm({
                          ...teacherAssignForm,
                          class_id: cid,
                          section_id: cls && cls.sections.length > 0 ? cls.sections[0].id : 0,
                        });
                      }}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4E342E] mb-1">Section (Optional)</label>
                    <select
                      value={teacherAssignForm.section_id}
                      onChange={(e) => setTeacherAssignForm({ ...teacherAssignForm, section_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                    >
                      <option value={0}>All Sections</option>
                      {classes
                        .find((c) => c.id === teacherAssignForm.class_id)
                        ?.sections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Section {sec.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4E342E] mb-1">Academic Year</label>
                  <select
                    value={teacherAssignForm.academic_year_id}
                    onChange={(e) => setTeacherAssignForm({ ...teacherAssignForm, academic_year_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#EFEBE7] rounded-lg outline-none focus:border-[#795548]"
                  >
                    {academicYears.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name} {y.is_current ? "(Current)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFEBE7]">
                  <button
                    type="button"
                    onClick={() => setShowAssignTeacherModal(false)}
                    className="px-4 py-2 text-[#795548] hover:bg-[#FAF8F6] rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#795548] text-white rounded-lg hover:bg-[#4E342E] transition flex items-center gap-2 font-medium"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Confirm Allocation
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
