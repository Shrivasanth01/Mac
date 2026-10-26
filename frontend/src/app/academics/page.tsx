"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, ClassItem, TeacherItem, AcademicYearData, SectionItem } from "@/lib/api";
import {
  Calendar,
  Plus,
  Users,
  DoorOpen,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Layers,
  GraduationCap,
  Sparkles,
  Check,
  Clock,
  Trash2,
  AlertTriangle
} from "lucide-react";

export default function AcademicsPage() {
  const [activeTab, setActiveTab] = useState<"classes" | "academic-years">("classes");
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [showAssignTeacherModal, setShowAssignTeacherModal] = useState(false);
  const [targetClassForSection, setTargetClassForSection] = useState<ClassItem | null>(null);
  const [targetSectionForTeacher, setTargetSectionForTeacher] = useState<SectionItem | null>(null);

  // Form states
  const [newClass, setNewClass] = useState({
    name: "",
    code: "",
    stage: "Secondary",
    order_index: 10,
    display_order: 10,
    description: "",
  });

  const [newSection, setNewSection] = useState({
    name: "C",
    room_number: "Room 103",
    capacity: 40,
    class_teacher_id: undefined as number | undefined,
  });

  const [newYear, setNewYear] = useState({
    name: "2026-2027",
    start_date: "2026-04-01",
    end_date: "2027-03-31",
    is_current: false,
    description: "Academic Session 2026-2027",
  });

  const [assignedTeacherId, setAssignedTeacherId] = useState<number | undefined>(undefined);

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [clsData, tchData, ayData] = await Promise.all([
        api.getClasses(),
        api.getTeachers(),
        api.getAcademicYears(),
      ]);
      setClasses(clsData);
      setTeachers(tchData);
      setAcademicYears(ayData);
    } catch (err: any) {
      console.error("Failed to load academic data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await api.createClass(newClass);
      setSuccessMsg(`Grade level "${created.name}" created successfully.`);
      setShowAddClassModal(false);
      setNewClass({ name: "", code: "", stage: "Secondary", order_index: 10, display_order: 10, description: "" });
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create class");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClassForSection) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.createSection({
        class_id: targetClassForSection.id,
        name: newSection.name,
        room_number: newSection.room_number,
        capacity: Number(newSection.capacity),
        class_teacher_id: newSection.class_teacher_id ? Number(newSection.class_teacher_id) : undefined,
      });
      setSuccessMsg(`Section "${newSection.name}" added to ${targetClassForSection.name}.`);
      setShowAddSectionModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to add section");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAcademicYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (new Date(newYear.start_date) >= new Date(newYear.end_date)) {
        throw new Error("Academic year start date must precede end date.");
      }
      const created = await api.createAcademicYear(newYear);
      setSuccessMsg(`Academic session "${created.name}" created successfully.`);
      setShowAddYearModal(false);
      setNewYear({
        name: "",
        start_date: "",
        end_date: "",
        is_current: false,
        description: "",
      });
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create academic year");
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivateYear = async (yearId: number) => {
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await api.activateAcademicYear(yearId);
      setSuccessMsg(`Academic year "${updated.name}" is now the active academic session.`);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to set active academic year");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteYear = async (yearId: number, yearName: string) => {
    if (!confirm(`Are you sure you want to delete academic year "${yearName}"?`)) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.deleteAcademicYear(yearId);
      setSuccessMsg(`Academic year "${yearName}" deleted successfully.`);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Cannot delete academic year (students or records may be linked)");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSectionForTeacher) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.updateSectionClassTeacher(targetSectionForTeacher.id, assignedTeacherId || null);
      setSuccessMsg(`Class teacher mentor updated for Section ${targetSectionForTeacher.name}.`);
      setShowAssignTeacherModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update class teacher");
    } finally {
      setSubmitting(false);
    }
  };

  const stages = ["Primary", "Middle", "Secondary", "Senior Secondary"];
  const currentYear = academicYears.find((y) => y.is_current);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Academic Hierarchy & Sessions
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Configure grade levels, classroom sections, mentor teachers, capacity constraints, and academic sessions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "classes" ? (
              <button
                onClick={() => setShowAddClassModal(true)}
                className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Grade Level</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAddYearModal(true)}
                className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Academic Year</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-3 border-b border-[#E7DED5] pb-1">
          <button
            onClick={() => setActiveTab("classes")}
            className={`px-4 py-2 text-xs font-bold rounded-t-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "classes"
                ? "bg-[#6F4E37] text-white shadow-xs"
                : "text-[#766B63] hover:text-[#29231F] hover:bg-[#FAF8F5]"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Grade Levels & Sections</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === "classes" ? "bg-white/20" : "bg-[#E8DCCF]"}`}>
              {classes.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("academic-years")}
            className={`px-4 py-2 text-xs font-bold rounded-t-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "academic-years"
                ? "bg-[#6F4E37] text-white shadow-xs"
                : "text-[#766B63] hover:text-[#29231F] hover:bg-[#FAF8F5]"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Academic Years</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === "academic-years" ? "bg-white/20" : "bg-[#E8DCCF]"}`}>
              {academicYears.length}
            </span>
          </button>
        </div>

        {/* Alert Feedback */}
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

        {/* Active Session Highlight Banner */}
        {currentYear && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-[#FAF8F5] via-[#F5EFEB] to-[#FAF8F5] border border-[#E7DED5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold shadow-xs">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#29231F]">Active Session: {currentYear.name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#387A54]/15 text-[#387A54]">
                    Active
                  </span>
                </div>
                <p className="text-xs text-[#766B63] mt-0.5">
                  Term Period: {currentYear.start_date} to {currentYear.end_date} {currentYear.description ? `• ${currentYear.description}` : ""}
                </p>
              </div>
            </div>
            <div className="text-xs text-[#766B63]">
              All student enrollments and fee billing currently anchor to this session.
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
            <p className="text-xs text-[#766B63]">Synchronizing academic hierarchy...</p>
          </div>
        ) : activeTab === "classes" ? (
          /* TAB 1: Classes & Sections */
          <div className="space-y-6">
            {stages.map((stage) => {
              const stageClasses = classes.filter((c) => c.stage === stage);
              if (stageClasses.length === 0) return null;

              return (
                <div key={stage} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E7DED5] pb-2">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#6F4E37]" />
                      <h2 className="text-sm font-bold uppercase tracking-wider text-[#4A3325]">
                        {stage} Stage
                      </h2>
                    </div>
                    <span className="text-xs font-medium text-[#766B63]">
                      {stageClasses.length} Grade Level{stageClasses.length > 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stageClasses.map((c) => (
                      <div key={c.id} className="card-premium p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between pb-2 border-b border-[#E7DED5] mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-[#6F4E37] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                                {c.name.replace("Class ", "")}
                              </div>
                              <div>
                                <h3 className="font-bold text-xs text-[#29231F]">{c.name}</h3>
                                <p className="text-[10px] text-[#766B63] font-mono">{c.code}</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-[#6F4E37] bg-[#E8DCCF]/40 px-2 py-0.5 rounded">
                              {c.total_students} Students
                            </span>
                          </div>

                          {/* Sections */}
                          <div className="space-y-2 mb-3">
                            {c.sections.length === 0 ? (
                              <p className="text-xs text-[#766B63] italic py-2 text-center">
                                No sections created yet.
                              </p>
                            ) : (
                              c.sections.map((s) => {
                                const isFull = s.student_count >= s.capacity;
                                const isNearFull = s.student_count >= s.capacity * 0.9 && !isFull;

                                return (
                                  <div
                                    key={s.id}
                                    className={`p-2.5 rounded-lg border text-xs flex flex-col gap-1.5 transition-all ${
                                      isFull
                                        ? "bg-[#B54747]/5 border-[#B54747]/30"
                                        : "bg-[#FAF8F5] border-[#E7DED5]"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <span className="font-bold text-[#29231F]">Section {s.name}</span>
                                        {s.room_number && (
                                          <span className="text-[10px] text-[#766B63] flex items-center gap-1">
                                            <DoorOpen className="w-3 h-3 text-[#6F4E37]" />
                                            {s.room_number}
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-1.5">
                                        {isFull && (
                                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#B54747]/15 text-[#B54747] flex items-center gap-0.5">
                                            <AlertTriangle className="w-2.5 h-2.5" />
                                            FULL
                                          </span>
                                        )}
                                        {isNearFull && (
                                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#B7791F]/15 text-[#B7791F]">
                                            90%+
                                          </span>
                                        )}
                                        <span className="text-[11px] font-semibold text-[#29231F]">
                                          {s.student_count}/{s.capacity}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Capacity Progress Bar */}
                                    <div className="w-full bg-[#E7DED5] h-1.5 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all ${
                                          isFull ? "bg-[#B54747]" : isNearFull ? "bg-[#B7791F]" : "bg-[#6F4E37]"
                                        }`}
                                        style={{ width: `${Math.min(100, (s.student_count / s.capacity) * 100)}%` }}
                                      />
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <p className="text-[10px] text-[#766B63] flex items-center gap-1">
                                        <UserCheck className="w-3 h-3 text-[#6F4E37]" />
                                        <span>Mentor: <strong>{s.class_teacher_name || "Unassigned"}</strong></span>
                                      </p>
                                      <button
                                        onClick={() => {
                                          setTargetSectionForTeacher(s);
                                          setAssignedTeacherId(s.class_teacher_id);
                                          setShowAssignTeacherModal(true);
                                        }}
                                        className="text-[10px] text-[#6F4E37] hover:underline font-semibold cursor-pointer"
                                      >
                                        Change
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E7DED5] flex justify-end">
                          <button
                            onClick={() => {
                              setTargetClassForSection(c);
                              setShowAddSectionModal(true);
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#6F4E37] hover:bg-[#E8DCCF]/30 rounded transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Section</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* TAB 2: Academic Years Management */
          <div className="card-premium overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                  <th className="p-3.5">Session Name</th>
                  <th className="p-3.5">Start Date</th>
                  <th className="p-3.5">End Date</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Current Active</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5]">
                {academicYears.map((ay) => (
                  <tr key={ay.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                    <td className="p-3.5 font-bold text-[#29231F] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#6F4E37]" />
                      <span>{ay.name}</span>
                    </td>
                    <td className="p-3.5 font-mono text-[#766B63]">{ay.start_date}</td>
                    <td className="p-3.5 font-mono text-[#766B63]">{ay.end_date}</td>
                    <td className="p-3.5 text-[#766B63]">{ay.description || "—"}</td>
                    <td className="p-3.5">
                      {ay.is_current ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#387A54]/15 text-[#387A54]">
                          <Check className="w-3 h-3" />
                          Current Active
                        </span>
                      ) : (
                        <button
                          onClick={() => handleActivateYear(ay.id)}
                          className="px-2 py-0.5 bg-white hover:bg-[#FAF8F5] text-[#6F4E37] border border-[#E7DED5] rounded text-[10px] font-semibold transition-colors cursor-pointer"
                        >
                          Set as Active
                        </button>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8DCCF]/50 text-[#4A3325]">
                        {ay.status || "active"}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {!ay.is_current && (
                        <button
                          onClick={() => handleDeleteYear(ay.id, ay.name)}
                          className="p-1.5 text-[#B54747] hover:bg-[#B54747]/10 rounded transition-colors cursor-pointer"
                          title="Delete academic year"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal: Create Class */}
        {showAddClassModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Create Academic Grade Level</h3>
                <button
                  onClick={() => setShowAddClassModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateClass} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Class Name * (e.g. Class 11)</label>
                  <input
                    type="text"
                    value={newClass.name}
                    onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Class Code * (e.g. CLS-11)</label>
                  <input
                    type="text"
                    value={newClass.code}
                    onChange={(e) => setNewClass({ ...newClass, code: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Academic Stage</label>
                  <select
                    value={newClass.stage}
                    onChange={(e) => setNewClass({ ...newClass, stage: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="Primary">Primary (1 - 5)</option>
                    <option value="Middle">Middle (6 - 8)</option>
                    <option value="Secondary">Secondary (9 - 10)</option>
                    <option value="Senior Secondary">Senior Secondary (11 - 12)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Display Order / Sort Index</label>
                  <input
                    type="number"
                    value={newClass.display_order}
                    onChange={(e) => setNewClass({ ...newClass, display_order: Number(e.target.value), order_index: Number(e.target.value) })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddClassModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Creating..." : "Create Grade Level"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Add Section */}
        {showAddSectionModal && targetClassForSection && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Add Section to {targetClassForSection.name}
                </h3>
                <button
                  onClick={() => setShowAddSectionModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSection} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Section Identifier * (e.g. A, B, C)</label>
                  <input
                    type="text"
                    value={newSection.name}
                    onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Classroom / Room Number</label>
                  <input
                    type="text"
                    value={newSection.room_number}
                    onChange={(e) => setNewSection({ ...newSection, room_number: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Student Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    value={newSection.capacity}
                    onChange={(e) => setNewSection({ ...newSection, capacity: Number(e.target.value) })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Class Teacher Mentor</label>
                  <select
                    value={newSection.class_teacher_id || ""}
                    onChange={(e) =>
                      setNewSection({ ...newSection, class_teacher_id: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="">No Class Teacher Assigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.designation})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddSectionModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Saving..." : "Save Section"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Create Academic Year */}
        {showAddYearModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Create Academic Year Session</h3>
                <button
                  onClick={() => setShowAddYearModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateAcademicYear} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Academic Session Name * (e.g. 2026-2027)</label>
                  <input
                    type="text"
                    value={newYear.name}
                    onChange={(e) => setNewYear({ ...newYear, name: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="2026-2027"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">Start Date *</label>
                    <input
                      type="date"
                      value={newYear.start_date}
                      onChange={(e) => setNewYear({ ...newYear, start_date: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1 text-[#29231F]">End Date *</label>
                    <input
                      type="date"
                      value={newYear.end_date}
                      onChange={(e) => setNewYear({ ...newYear, end_date: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Description</label>
                  <input
                    type="text"
                    value={newYear.description}
                    onChange={(e) => setNewYear({ ...newYear, description: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="Regular Academic Year"
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="is_current"
                    checked={newYear.is_current}
                    onChange={(e) => setNewYear({ ...newYear, is_current: e.target.checked })}
                    className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                  />
                  <label htmlFor="is_current" className="font-semibold text-[#29231F] cursor-pointer">
                    Set as active/current academic year immediately
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAddYearModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Creating..." : "Save Academic Session"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Assign Class Teacher */}
        {showAssignTeacherModal && targetSectionForTeacher && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-sm w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Assign Mentor: Section {targetSectionForTeacher.name}
                </h3>
                <button
                  onClick={() => setShowAssignTeacherModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAssignTeacher} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Faculty Member</label>
                  <select
                    value={assignedTeacherId || ""}
                    onChange={(e) => setAssignedTeacherId(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="">No Class Mentor Assigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.designation})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAssignTeacherModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Updating..." : "Update Mentor"}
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
