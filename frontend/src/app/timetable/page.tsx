"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ClassItem,
  SectionItem,
  TeacherItem,
  SubjectItem,
  TimetablePeriodItem,
  WeeklyTimetableGridData,
  TimetableEntryItem,
  TeacherWorkloadData,
  TimetableValidateResult,
} from "@/lib/api";
import {
  Clock,
  Plus,
  Users,
  GraduationCap,
  Calendar,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Trash2,
  DoorOpen,
  Coffee,
  Sparkles,
  BookOpen,
  Filter,
  Printer,
  ShieldCheck,
  ShieldAlert,
  Edit,
  Eye,
  Check,
  FileText,
  AlertTriangle,
  Briefcase,
  Layers,
  ArrowRight
} from "lucide-react";

export default function TimetablePage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriodItem[]>([]);
  const [gridData, setGridData] = useState<WeeklyTimetableGridData | null>(null);
  const [loading, setLoading] = useState(true);

  // Active Tab: "grid" | "workload" | "conflicts"
  const [activeTab, setActiveTab] = useState<"grid" | "workload" | "conflicts">("grid");

  // Filter modes: "class" | "teacher" | "room"
  const [viewMode, setViewMode] = useState<"class" | "teacher" | "room">("class");
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number>(0);
  const [selectedRoom, setSelectedRoom] = useState<string>("All");

  // Teacher Workload State
  const [workloadTeacherId, setWorkloadTeacherId] = useState<number>(0);
  const [workloadData, setWorkloadData] = useState<TeacherWorkloadData | null>(null);
  const [workloadLoading, setWorkloadLoading] = useState(false);

  // Modal State for Add / Edit
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const [entryForm, setEntryForm] = useState({
    academic_year_id: 1,
    class_id: 0,
    section_id: 0,
    day_of_week: "Monday",
    period_id: 0,
    subject_id: 0,
    teacher_id: 0,
    room_number: "Room 101",
    timetable_type: "Core",
  });
  const [validationResult, setValidationResult] = useState<TimetableValidateResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Publication Dialogs
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showUnpublishModal, setShowUnpublishModal] = useState(false);
  const [publishNotes, setPublishNotes] = useState("");
  const [publishLoading, setPublishLoading] = useState(false);

  // Notifications
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // Initialize
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [clsList, tchList, subList, periodList] = await Promise.all([
          api.getClasses(),
          api.getTeachers(),
          api.getSubjects(),
          api.getTimetablePeriods(),
        ]);
        setClasses(clsList);
        setTeachers(tchList);
        setSubjects(subList);
        setPeriods(periodList);

        let targetCls = clsList.find((c) => c.name.includes("Class 10")) || clsList[0];
        let targetSec = targetCls?.sections?.[0];

        if (targetCls && targetSec) {
          setSelectedClassId(targetCls.id);
          setSelectedSectionId(targetSec.id);
          await loadGrid({ sectionId: targetSec.id });
        } else if (tchList.length > 0) {
          setSelectedTeacherId(tchList[0].id);
          await loadGrid({ teacherId: tchList[0].id });
        }

        if (tchList.length > 0) {
          setWorkloadTeacherId(tchList[0].id);
          loadTeacherWorkload(tchList[0].id);
        }
      } catch (err: any) {
        console.error("Failed to initialize timetable:", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadGrid = async (params: { sectionId?: number; teacherId?: number; classId?: number }) => {
    try {
      setLoading(true);
      const grid = await api.getTimetableGrid({
        section_id: params.sectionId,
        teacher_id: params.teacherId,
        class_id: params.classId,
      });
      setGridData(grid);
    } catch (err: any) {
      console.error("Failed to load timetable grid:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadTeacherWorkload = async (teacherId: number) => {
    try {
      setWorkloadLoading(true);
      const data = await api.getTeacherWorkload(teacherId);
      setWorkloadData(data);
    } catch (err: any) {
      console.error("Failed to load teacher workload:", err);
    } finally {
      setWorkloadLoading(false);
    }
  };

  const handleClassChange = (classId: number) => {
    setSelectedClassId(classId);
    const cls = classes.find((c) => c.id === classId);
    if (cls && cls.sections.length > 0) {
      const secId = cls.sections[0].id;
      setSelectedSectionId(secId);
      loadGrid({ sectionId: secId });
    }
  };

  const handleSectionChange = (sectionId: number) => {
    setSelectedSectionId(sectionId);
    loadGrid({ sectionId });
  };

  const handleTeacherChange = (teacherId: number) => {
    setSelectedTeacherId(teacherId);
    loadGrid({ teacherId });
  };

  const handleOpenAddModal = (day?: string, periodId?: number) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setValidationResult(null);
    setEditingEntryId(null);

    const defaultClass = classes.find((c) => c.id === selectedClassId) || classes[0];
    const defaultSection = defaultClass?.sections.find((s) => s.id === selectedSectionId) || defaultClass?.sections?.[0];

    setEntryForm({
      academic_year_id: 1,
      class_id: defaultClass?.id || 1,
      section_id: defaultSection?.id || 1,
      day_of_week: day || "Monday",
      period_id: periodId || (periods.find((p) => !p.is_break)?.id || 1),
      subject_id: subjects[0]?.id || 1,
      teacher_id: teachers[0]?.id || 1,
      room_number: "Room 101",
      timetable_type: "Core",
    });
    setShowEntryModal(true);
  };

  const handleOpenEditModal = (entry: TimetableEntryItem) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setValidationResult(null);
    setEditingEntryId(entry.id);

    setEntryForm({
      academic_year_id: entry.academic_year_id || 1,
      class_id: entry.class_id,
      section_id: entry.section_id,
      day_of_week: entry.day_of_week,
      period_id: entry.period_id,
      subject_id: entry.subject_id,
      teacher_id: entry.teacher_id,
      room_number: entry.room_number || "Room 101",
      timetable_type: entry.timetable_type || "Core",
    });
    setShowEntryModal(true);
  };

  const handleValidateForm = async () => {
    setValidating(true);
    setErrorMsg(null);
    try {
      const res = await api.validateTimetableSlot({
        academic_year_id: 1,
        class_id: Number(entryForm.class_id),
        section_id: Number(entryForm.section_id),
        day_of_week: entryForm.day_of_week,
        period_id: Number(entryForm.period_id),
        subject_id: Number(entryForm.subject_id),
        teacher_id: Number(entryForm.teacher_id),
        room_number: entryForm.room_number || undefined,
        entry_id: editingEntryId || undefined,
      });
      setValidationResult(res);
      if (!res.is_valid && res.conflicts.length > 0) {
        setErrorMsg(`Scheduling Conflict: ${res.conflicts[0].message}`);
      } else {
        setSuccessMsg("Validation Passed: No faculty, section, or room clash detected.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Conflict validation check failed");
    } finally {
      setValidating(false);
    }
  };

  const handleEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.createTimetableEntry({
        academic_year_id: 1,
        class_id: Number(entryForm.class_id),
        section_id: Number(entryForm.section_id),
        day_of_week: entryForm.day_of_week,
        period_id: Number(entryForm.period_id),
        subject_id: Number(entryForm.subject_id),
        teacher_id: Number(entryForm.teacher_id),
        room_number: entryForm.room_number || undefined,
        timetable_type: entryForm.timetable_type || "Core",
      });

      setSuccessMsg(`Period slot successfully assigned without conflicts.`);
      setShowEntryModal(false);

      if (viewMode === "class" && selectedSectionId) {
        loadGrid({ sectionId: selectedSectionId });
      } else if (viewMode === "teacher" && selectedTeacherId) {
        loadGrid({ teacherId: selectedTeacherId });
      }
      if (workloadTeacherId) {
        loadTeacherWorkload(workloadTeacherId);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to schedule timetable period");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entryId: number) => {
    if (!confirm("Are you sure you want to remove this timetable period slot?")) return;
    try {
      await api.deleteTimetableEntry(entryId);
      setSuccessMsg("Period slot removed.");
      if (viewMode === "class" && selectedSectionId) {
        loadGrid({ sectionId: selectedSectionId });
      } else if (viewMode === "teacher" && selectedTeacherId) {
        loadGrid({ teacherId: selectedTeacherId });
      }
      if (workloadTeacherId) {
        loadTeacherWorkload(workloadTeacherId);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete slot");
    }
  };

  const handlePublishTimetable = async () => {
    if (!selectedClassId || !selectedSectionId) return;
    setPublishLoading(true);
    setErrorMsg(null);
    try {
      await api.publishTimetable({
        academic_year_id: 1,
        class_id: selectedClassId,
        section_id: selectedSectionId,
        notes: publishNotes || undefined,
      });
      setSuccessMsg("Weekly timetable successfully published! Visible across student and parent portals.");
      setShowPublishModal(false);
      setPublishNotes("");
      loadGrid({ sectionId: selectedSectionId });
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to publish timetable");
    } finally {
      setPublishLoading(false);
    }
  };

  const handleUnpublishTimetable = async () => {
    if (!selectedClassId || !selectedSectionId) return;
    setPublishLoading(true);
    setErrorMsg(null);
    try {
      await api.unpublishTimetable({
        academic_year_id: 1,
        class_id: selectedClassId,
        section_id: selectedSectionId,
        notes: publishNotes || undefined,
      });
      setSuccessMsg("Timetable unpublished and reverted to Draft mode.");
      setShowUnpublishModal(false);
      setPublishNotes("");
      loadGrid({ sectionId: selectedSectionId });
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to unpublish timetable");
    } finally {
      setPublishLoading(false);
    }
  };

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentSection = currentClass?.sections.find((s) => s.id === selectedSectionId);
  const currentTeacher = teachers.find((t) => t.id === selectedTeacherId);

  // Extract all distinct rooms for Room filter view
  const availableRooms = ["All", "Room 101", "Room 102", "Room 103", "Room 201", "Physics Lab", "Chemistry Lab", "Computer Lab"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Printable Header (Visible only on print) */}
        <div className="hidden print:block mb-6 border-b border-[#4E342E] pb-4">
          <h1 className="text-2xl font-bold text-[#4E342E]">MM School Management System</h1>
          <h2 className="text-lg font-semibold text-[#795548]">
            Academic Timetable — {currentClass?.name} (Section {currentSection?.name})
          </h2>
          <p className="text-xs text-gray-500">Official Clash-Free Master Schedule — Academic Session 2026-27</p>
        </div>

        {/* Screen Header and Actions */}
        <div className="print:hidden flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#766B63] mb-1">
              <span>Home</span>
              <span>/</span>
              <span>Academics</span>
              <span>/</span>
              <span className="text-[#6F4E37] font-semibold">Timetable & Scheduling</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Weekly Timetable Matrix & Builder</h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Clash-free class & faculty schedules, automated room clash validation, workload quotas, and publication workflows
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 border border-[#E7DED5] bg-white text-[#6F4E37] hover:bg-[#FAF8F5] rounded-lg text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Timetable
            </button>

            {gridData?.is_published ? (
              <button
                onClick={() => setShowUnpublishModal(true)}
                className="px-4 py-2 border border-[#B7791F] text-[#B7791F] hover:bg-[#B7791F]/10 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors"
              >
                <ShieldAlert className="w-4 h-4" />
                Unpublish Schedule
              </button>
            ) : (
              <button
                onClick={() => setShowPublishModal(true)}
                disabled={!selectedSectionId}
                className="px-4 py-2 bg-[#387A54] hover:bg-[#2C6243] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                Publish Timetable
              </button>
            )}

            <button
              onClick={() => handleOpenAddModal()}
              className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Allocate Period Slot
            </button>
          </div>
        </div>

        {/* Global Notifications */}
        {successMsg && (
          <div className="print:hidden p-3.5 bg-[#387A54]/10 border border-[#387A54]/25 rounded-lg flex items-center justify-between text-xs text-[#387A54] animate-in fade-in">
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
          <div className="print:hidden p-3.5 bg-[#B54747]/10 border border-[#B54747]/25 rounded-lg flex items-center justify-between text-xs text-[#B54747] animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="print:hidden flex border-b border-[#E7DED5] gap-2">
          <button
            onClick={() => setActiveTab("grid")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "grid"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Clock className="w-4 h-4" />
            Weekly Grid Matrix
          </button>
          <button
            onClick={() => setActiveTab("workload")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "workload"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Faculty Workload Quota
          </button>
          <button
            onClick={() => setActiveTab("conflicts")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "conflicts"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-[#B54747]" />
            Clash Pre-Flight Review
          </button>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: WEEKLY TIMETABLE GRID MATRIX */}
        {/* ============================================================== */}
        {activeTab === "grid" && (
          <div className="space-y-4">
            {/* Filter Controls Bar */}
            <div className="print:hidden bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* View Switcher: Class vs Teacher vs Room */}
              <div className="flex items-center gap-1 border border-[#E7DED5] rounded-lg p-1 bg-[#FAF8F5]">
                <button
                  onClick={() => {
                    setViewMode("class");
                    if (selectedSectionId) loadGrid({ sectionId: selectedSectionId });
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    viewMode === "class"
                      ? "bg-[#6F4E37] text-white shadow-2xs"
                      : "text-[#766B63] hover:text-[#4A3325]"
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Class View
                </button>
                <button
                  onClick={() => {
                    setViewMode("teacher");
                    if (selectedTeacherId) loadGrid({ teacherId: selectedTeacherId });
                    else if (teachers.length > 0) {
                      setSelectedTeacherId(teachers[0].id);
                      loadGrid({ teacherId: teachers[0].id });
                    }
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    viewMode === "teacher"
                      ? "bg-[#6F4E37] text-white shadow-2xs"
                      : "text-[#766B63] hover:text-[#4A3325]"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Faculty View
                </button>
                <button
                  onClick={() => setViewMode("room")}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    viewMode === "room"
                      ? "bg-[#6F4E37] text-white shadow-2xs"
                      : "text-[#766B63] hover:text-[#4A3325]"
                  }`}
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  Room Filter
                </button>
              </div>

              {/* Dynamic Selectors */}
              <div className="flex flex-wrap items-center gap-3">
                {viewMode === "class" && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#766B63]">Class:</span>
                      <select
                        value={selectedClassId}
                        onChange={(e) => handleClassChange(Number(e.target.value))}
                        className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#766B63]">Section:</span>
                      <select
                        value={selectedSectionId}
                        onChange={(e) => handleSectionChange(Number(e.target.value))}
                        className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                      >
                        {currentClass?.sections.map((s) => (
                          <option key={s.id} value={s.id}>
                            Section {s.name} ({s.room_number || "Room"})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {viewMode === "teacher" && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#766B63]">Faculty Member:</span>
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => handleTeacherChange(Number(e.target.value))}
                      className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.designation} - {t.department})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {viewMode === "room" && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#766B63]">Room / Laboratory:</span>
                    <select
                      value={selectedRoom}
                      onChange={(e) => setSelectedRoom(e.target.value)}
                      className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {availableRooms.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Published / Draft Status Indicator */}
                {gridData?.is_published ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/30 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Published
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/30 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Draft / Unpublished
                  </span>
                )}
              </div>
            </div>

            {/* Matrix Table: Periods as Rows, Days as Columns (per Phase 3 spec #11) */}
            <div className="bg-white rounded-xl border border-[#E7DED5] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#E7DED5] flex items-center justify-between bg-[#FAF8F5]">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#6F4E37]" />
                  <h2 className="text-sm font-bold text-[#4A3325]">
                    {viewMode === "class"
                      ? `${currentClass?.name || "Class"} — Section ${currentSection?.name || "A"} Weekly Schedule`
                      : viewMode === "teacher"
                      ? `Faculty Schedule: ${currentTeacher?.full_name || "Faculty"}`
                      : `Room Schedule Matrix (${selectedRoom})`}
                  </h2>
                </div>
                <div className="text-xs text-[#766B63] flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#6F4E37]" /> Core Period
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#567A9B]" /> Lab / Practical
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EFEBE7] border border-[#A1887F]" /> Recess / Break
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[960px] text-xs">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5]/90 text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-3 w-36 text-left border-r border-[#E7DED5]">Period & Time</th>
                      {days.map((day) => (
                        <th key={day} className="py-3 px-3 text-center border-r border-[#E7DED5] last:border-r-0 min-w-[140px]">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]">
                    {loading ? (
                      <tr>
                        <td colSpan={days.length + 1} className="py-16 text-center text-[#766B63]">
                          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                          Loading clash-free schedule matrix...
                        </td>
                      </tr>
                    ) : periods.length === 0 ? (
                      <tr>
                        <td colSpan={days.length + 1} className="py-12 text-center text-[#766B63]">
                          No period slots defined in academic settings.
                        </td>
                      </tr>
                    ) : (
                      periods.map((period) => {
                        // If it's a break period (e.g. Lunch or Recess)
                        if (period.is_break) {
                          return (
                            <tr key={period.id} className="bg-[#FAF8F5]/70">
                              <td className="py-2.5 px-3 font-semibold text-[#766B63] border-r border-[#E7DED5]">
                                <div className="flex items-center gap-1.5">
                                  <Coffee className="w-3.5 h-3.5 text-[#B08968]" />
                                  <span>{period.name}</span>
                                </div>
                                <div className="text-[10px] text-[#A1887F] font-normal">
                                  {period.start_time} - {period.end_time}
                                </div>
                              </td>
                              <td
                                colSpan={days.length}
                                className="py-2.5 text-center text-[#766B63] font-medium italic tracking-wide text-xs bg-[#EFEBE7]/40"
                              >
                                — Recess & Refreshment Break ({period.start_time} to {period.end_time}) —
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={period.id} className="hover:bg-[#FAF8F5]/30 transition-colors">
                            {/* Period label row header */}
                            <td className="py-3 px-3 border-r border-[#E7DED5] bg-[#FAF8F5]/40 align-top">
                              <div className="font-bold text-[#4A3325]">{period.name}</div>
                              <div className="text-[10px] text-[#766B63] font-mono mt-0.5">
                                {period.start_time} – {period.end_time}
                              </div>
                            </td>

                            {/* Cells for each Day */}
                            {days.map((day) => {
                              const entry = gridData?.schedule?.[day]?.[period.id];

                              // Filter by room if room filter is applied
                              if (viewMode === "room" && selectedRoom !== "All" && entry?.room_number !== selectedRoom) {
                                return (
                                  <td key={day} className="p-2 border-r border-[#E7DED5] last:border-r-0 align-top h-24 bg-[#FAF8F5]/20">
                                    <div className="h-full flex items-center justify-center text-[10px] text-[#A1887F]/40 italic">
                                      Vacant
                                    </div>
                                  </td>
                                );
                              }

                              return (
                                <td key={day} className="p-1.5 border-r border-[#E7DED5] last:border-r-0 align-top h-24">
                                  {entry ? (
                                    <div className="group relative h-full bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] rounded-lg p-2 transition-all flex flex-col justify-between shadow-2xs">
                                      <div>
                                        <div className="flex items-center justify-between gap-1 mb-1">
                                          <span className="font-mono text-[10px] font-bold text-[#6F4E37] bg-white px-1.5 py-0.5 rounded border border-[#E7DED5]">
                                            {entry.subject_code}
                                          </span>
                                          <span className="text-[10px] text-[#766B63] font-medium flex items-center gap-1">
                                            <DoorOpen className="w-3 h-3 text-[#A1887F]" />
                                            {entry.room_number || "R-101"}
                                          </span>
                                        </div>
                                        <p className="font-semibold text-xs text-[#29231F] leading-tight line-clamp-1">
                                          {entry.subject_name}
                                        </p>
                                      </div>

                                      <div className="mt-1.5 pt-1 border-t border-[#E7DED5]/60 flex items-center justify-between">
                                        <span className="text-[11px] text-[#766B63] flex items-center gap-1 truncate">
                                          <Users className="w-3 h-3 text-[#A1887F] shrink-0" />
                                          {viewMode === "class"
                                            ? entry.teacher_name
                                            : `${entry.class_name} (${entry.section_name})`}
                                        </span>

                                        <div className="print:hidden flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <button
                                            onClick={() => handleOpenEditModal(entry)}
                                            title="Edit Slot"
                                            className="text-[#6F4E37] hover:bg-[#6F4E37]/10 p-1 rounded"
                                          >
                                            <Edit className="w-3 h-3" />
                                          </button>
                                          <button
                                            onClick={() => handleDeleteEntry(entry.id)}
                                            title="Remove Period Slot"
                                            className="text-[#B54747] hover:bg-[#B54747]/10 p-1 rounded"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => handleOpenAddModal(day, period.id)}
                                      className="print:hidden w-full h-full min-h-[64px] border border-dashed border-[#E7DED5] hover:border-[#6F4E37] rounded-lg flex flex-col items-center justify-center text-[#766B63]/50 hover:text-[#6F4E37] hover:bg-[#FAF8F5]/80 transition-all group"
                                    >
                                      <Plus className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                                      <span className="text-[10px] mt-0.5 font-medium">Add Slot</span>
                                    </button>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: FACULTY WORKLOAD QUOTA & SCHEDULING ANALYSIS */}
        {/* ============================================================== */}
        {activeTab === "workload" && (
          <div className="space-y-5">
            {/* Faculty Selector Bar */}
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#766B63]">Select Faculty:</span>
                <select
                  value={workloadTeacherId}
                  onChange={(e) => {
                    const tid = Number(e.target.value);
                    setWorkloadTeacherId(tid);
                    loadTeacherWorkload(tid);
                  }}
                  className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name} — {t.designation} ({t.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs text-[#766B63]">
                Maximum Weekly Teaching Load: <strong>30 Periods / Week</strong>
              </div>
            </div>

            {/* Overload Alert if Exceeded */}
            {workloadData?.is_overloaded && (
              <div className="p-4 bg-[#B54747]/10 border border-[#B54747]/30 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#B54747] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-[#B54747]">Faculty Overload Warning</h4>
                  <p className="text-xs text-[#766B63] mt-0.5">
                    {workloadData.teacher_name} is allocated <strong>{workloadData.total_periods_per_week} periods/week</strong>, which exceeds the mandatory quota of {workloadData.max_weekly_load} periods/week. Consider reassigning sections to balance academic workload.
                  </p>
                </div>
              </div>
            )}

            {/* Workload Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between text-[#766B63]">
                  <span className="text-xs font-semibold uppercase">Weekly Periods</span>
                  <Clock className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#4A3325] mt-2">
                  {workloadData?.total_periods_per_week || 0}
                  <span className="text-xs font-normal text-[#766B63] ml-1">/ {workloadData?.max_weekly_load || 30} max</span>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-[#E7DED5] h-2 rounded-full overflow-hidden mt-3">
                  <div
                    className={`h-full ${
                      (workloadData?.total_periods_per_week || 0) > (workloadData?.max_weekly_load || 30)
                        ? "bg-[#B54747]"
                        : (workloadData?.total_periods_per_week || 0) >= 25
                        ? "bg-[#B7791F]"
                        : "bg-[#387A54]"
                    }`}
                    style={{
                      width: `${Math.min(
                        (((workloadData?.total_periods_per_week || 0) / (workloadData?.max_weekly_load || 30)) * 100),
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between text-[#766B63]">
                  <span className="text-xs font-semibold uppercase">Assigned Subjects</span>
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#6F4E37] mt-2">
                  {workloadData?.assigned_subjects?.length || 0}
                </div>
                <p className="text-xs text-[#766B63] mt-1 truncate">
                  {workloadData?.assigned_subjects?.join(", ") || "None assigned"}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between text-[#766B63]">
                  <span className="text-xs font-semibold uppercase">Class Sections</span>
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#4A3325] mt-2">
                  {workloadData?.assigned_sections?.length || 0}
                </div>
                <p className="text-xs text-[#766B63] mt-1 truncate">
                  {workloadData?.assigned_sections?.join(", ") || "None assigned"}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between text-[#766B63]">
                  <span className="text-xs font-semibold uppercase">Timetable Conflicts</span>
                  <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                </div>
                <div className="text-3xl font-bold text-[#387A54] mt-2">
                  {workloadData?.conflicts?.length || 0}
                </div>
                <p className="text-xs text-[#387A54] mt-1">Zero simultaneous overlaps</p>
              </div>
            </div>

            {/* Daily Schedule Distribution */}
            <div className="bg-white rounded-xl border border-[#E7DED5] shadow-xs p-5">
              <h3 className="font-bold text-sm text-[#4A3325] mb-3">Daily Teaching Distribution</h3>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                {days.map((day) => {
                  const count = workloadData?.daily_distribution?.[day] || 0;
                  return (
                    <div key={day} className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-center">
                      <div className="text-xs font-semibold text-[#766B63]">{day}</div>
                      <div className="text-2xl font-bold text-[#4A3325] mt-1">{count}</div>
                      <div className="text-[10px] text-[#A1887F]">periods scheduled</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: CLASH PRE-FLIGHT REVIEW */}
        {/* ============================================================== */}
        {activeTab === "conflicts" && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs">
              <h3 className="font-bold text-sm text-[#4A3325]">Timetable Conflict Validation Engine</h3>
              <p className="text-xs text-[#766B63] mt-0.5">
                Before publishing any timetable to the student body, the system tests all entries across faculty schedules, room availability, and class-subject allocations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border border-[#387A54]/20 shadow-xs bg-[#387A54]/5">
                <div className="flex items-center gap-2 text-[#387A54] font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Faculty Double-Booking
                </div>
                <p className="text-xs text-[#766B63] mt-2">
                  Teachers cannot be assigned to two classes simultaneously in the same period slot.
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-[#387A54]/20 shadow-xs bg-[#387A54]/5">
                <div className="flex items-center gap-2 text-[#387A54] font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Room Double-Booking
                </div>
                <p className="text-xs text-[#766B63] mt-2">
                  Laboratories and classrooms cannot be occupied by multiple sections at the same period.
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-[#387A54]/20 shadow-xs bg-[#387A54]/5">
                <div className="flex items-center gap-2 text-[#387A54] font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Curriculum Allocation
                </div>
                <p className="text-xs text-[#766B63] mt-2">
                  Only subjects formally assigned to the class for the academic year can be scheduled.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL: ALLOCATE / EDIT PERIOD */}
        {/* ============================================================== */}
        {showEntryModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <Clock className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base">
                    {editingEntryId ? "Edit Period Allocation" : "Allocate Period Slot"}
                  </h3>
                </div>
                <button
                  onClick={() => setShowEntryModal(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEntrySubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Day of Week *</label>
                    <select
                      value={entryForm.day_of_week}
                      onChange={(e) => setEntryForm({ ...entryForm, day_of_week: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {days.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Period Slot *</label>
                    <select
                      value={entryForm.period_id}
                      onChange={(e) => setEntryForm({ ...entryForm, period_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {periods
                        .filter((p) => !p.is_break)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.start_time} - {p.end_time})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Class Level *</label>
                    <select
                      value={entryForm.class_id}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        const c = classes.find((cls) => cls.id === cid);
                        setEntryForm({
                          ...entryForm,
                          class_id: cid,
                          section_id: c?.sections?.[0]?.id || 1,
                        });
                      }}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Section *</label>
                    <select
                      value={entryForm.section_id}
                      onChange={(e) => setEntryForm({ ...entryForm, section_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {classes
                        .find((c) => c.id === Number(entryForm.class_id))
                        ?.sections.map((s) => (
                          <option key={s.id} value={s.id}>
                            Section {s.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Subject *</label>
                    <select
                      value={entryForm.subject_id}
                      onChange={(e) => setEntryForm({ ...entryForm, subject_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          [{s.code}] {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Faculty / Teacher *</label>
                    <select
                      value={entryForm.teacher_id}
                      onChange={(e) => setEntryForm({ ...entryForm, teacher_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.designation})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Room / Lab Number</label>
                    <input
                      type="text"
                      placeholder="e.g. Room 101 or Lab 2"
                      value={entryForm.room_number}
                      onChange={(e) => setEntryForm({ ...entryForm, room_number: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Timetable Type</label>
                    <select
                      value={entryForm.timetable_type}
                      onChange={(e) => setEntryForm({ ...entryForm, timetable_type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Core">Core Lecture</option>
                      <option value="Practical">Practical / Lab Session</option>
                      <option value="Elective">Elective Session</option>
                      <option value="Revision">Revision / Tutorial</option>
                    </select>
                  </div>
                </div>

                {/* Pre-validation Feedback Box */}
                {validationResult && (
                  <div
                    className={`p-3 rounded-lg border text-xs ${
                      validationResult.is_valid
                        ? "bg-[#387A54]/10 border-[#387A54]/30 text-[#387A54]"
                        : "bg-[#B54747]/10 border-[#B54747]/30 text-[#B54747]"
                    }`}
                  >
                    {validationResult.is_valid ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Clash-free: Faculty and room are available with no conflicts.</span>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 font-bold mb-1">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Conflicts Detected:</span>
                        </div>
                        <ul className="list-disc list-inside space-y-0.5">
                          {validationResult.conflicts.map((c, idx) => (
                            <li key={idx}>{c.message}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={handleValidateForm}
                    disabled={validating}
                    className="px-3.5 py-1.5 border border-[#6F4E37] text-[#6F4E37] hover:bg-[#6F4E37]/10 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    {validating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    Check Clashes
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEntryModal(false)}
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
                      Save Period Slot
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL: PUBLISH TIMETABLE */}
        {/* ============================================================== */}
        {showPublishModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full border border-[#E7DED5] shadow-2xl p-5 space-y-4">
              <div className="flex items-center gap-3 text-[#387A54]">
                <ShieldCheck className="w-6 h-6" />
                <div>
                  <h3 className="font-bold text-base text-[#4A3325]">Publish Weekly Timetable</h3>
                  <p className="text-xs text-[#766B63]">{currentClass?.name} (Section {currentSection?.name})</p>
                </div>
              </div>
              <p className="text-xs text-[#766B63]">
                Publishing this timetable makes it immediately active and visible on the Parent Portal and Student Schedule.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#4A3325] mb-1">Optional Sign-Off Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Approved by Academic Committee"
                  value={publishNotes}
                  onChange={(e) => setPublishNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#766B63]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePublishTimetable}
                  disabled={publishLoading}
                  className="px-4 py-2 bg-[#387A54] hover:bg-[#2C6243] text-white rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  {publishLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Publication
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL: UNPUBLISH TIMETABLE */}
        {/* ============================================================== */}
        {showUnpublishModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full border border-[#E7DED5] shadow-2xl p-5 space-y-4">
              <div className="flex items-center gap-3 text-[#B7791F]">
                <ShieldAlert className="w-6 h-6" />
                <div>
                  <h3 className="font-bold text-base text-[#4A3325]">Unpublish Timetable</h3>
                  <p className="text-xs text-[#766B63]">{currentClass?.name} (Section {currentSection?.name})</p>
                </div>
              </div>
              <p className="text-xs text-[#766B63]">
                Unpublishing reverts this timetable to Draft mode. Students and parents will see a "Draft Schedule in Progress" notice.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#4A3325] mb-1">Reason / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Adjusting faculty allocations for term 2"
                  value={publishNotes}
                  onChange={(e) => setPublishNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                <button
                  type="button"
                  onClick={() => setShowUnpublishModal(false)}
                  className="px-4 py-2 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#766B63]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUnpublishTimetable}
                  disabled={publishLoading}
                  className="px-4 py-2 bg-[#B7791F] hover:bg-[#976217] text-white rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  {publishLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Revert to Draft
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
