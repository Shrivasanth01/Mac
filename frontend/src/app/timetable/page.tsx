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
  TimetableEntryItem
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
  Filter
} from "lucide-react";

export default function TimetablePage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriodItem[]>([]);
  const [gridData, setGridData] = useState<WeeklyTimetableGridData | null>(null);
  const [loading, setLoading] = useState(true);

  // View mode: class vs teacher
  const [viewMode, setViewMode] = useState<"class" | "teacher">("class");
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number>(0);

  // Modal state
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [allocateForm, setAllocateForm] = useState({
    academic_year_id: 1,
    class_id: 0,
    section_id: 0,
    day_of_week: "Monday",
    period_id: 0,
    subject_id: 0,
    teacher_id: 0,
    room_number: "Room 101",
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initial load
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

        // Find Class 10 or first class with sections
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
      } catch (err: any) {
        console.error("Failed to initialize timetable:", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadGrid = async (params: { sectionId?: number; teacherId?: number }) => {
    try {
      const grid = await api.getTimetableGrid({
        section_id: params.sectionId,
        teacher_id: params.teacherId,
      });
      setGridData(grid);
    } catch (err: any) {
      console.error("Failed to load timetable grid:", err);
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

  const handleOpenAllocateModal = (day?: string, periodId?: number) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setAllocateForm({
      academic_year_id: 1,
      class_id: selectedClassId || (classes[0]?.id || 1),
      section_id: selectedSectionId || (classes[0]?.sections?.[0]?.id || 1),
      day_of_week: day || "Monday",
      period_id: periodId || (periods.find((p) => !p.is_break)?.id || 1),
      subject_id: subjects[0]?.id || 1,
      teacher_id: teachers[0]?.id || 1,
      room_number: "Room 101",
    });
    setShowAllocateModal(true);
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.createTimetableEntry({
        academic_year_id: 1,
        class_id: Number(allocateForm.class_id),
        section_id: Number(allocateForm.section_id),
        day_of_week: allocateForm.day_of_week,
        period_id: Number(allocateForm.period_id),
        subject_id: Number(allocateForm.subject_id),
        teacher_id: Number(allocateForm.teacher_id),
        room_number: allocateForm.room_number || undefined,
      });

      setSuccessMsg("Period successfully scheduled without conflicts.");
      setShowAllocateModal(false);

      if (viewMode === "class" && selectedSectionId) {
        loadGrid({ sectionId: selectedSectionId });
      } else if (viewMode === "teacher" && selectedTeacherId) {
        loadGrid({ teacherId: selectedTeacherId });
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to schedule period");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entryId: number) => {
    if (!confirm("Are you sure you want to remove this timetable allocation?")) return;
    try {
      await api.deleteTimetableEntry(entryId);
      setSuccessMsg("Period allocation removed.");
      if (viewMode === "class" && selectedSectionId) {
        loadGrid({ sectionId: selectedSectionId });
      } else if (viewMode === "teacher" && selectedTeacherId) {
        loadGrid({ teacherId: selectedTeacherId });
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to remove entry");
    }
  };

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentSection = currentClass?.sections.find((s) => s.id === selectedSectionId);
  const currentTeacher = teachers.find((t) => t.id === selectedTeacherId);

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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
              <span className="text-[#6F4E37] font-semibold">Timetable Management</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Weekly Timetable Matrix</h1>
            <p className="text-sm text-[#766B63]">
              Clash-free class & faculty schedule with automated room availability validation
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleOpenAllocateModal()}
              className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Allocate Period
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

        {/* View Switcher & Selection Bar */}
        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 border border-[#E7DED5] rounded-lg p-1 bg-[#FAF8F5]">
            <button
              onClick={() => {
                setViewMode("class");
                if (selectedSectionId) loadGrid({ sectionId: selectedSectionId });
              }}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-all ${
                viewMode === "class"
                  ? "bg-[#6F4E37] text-white shadow-xs"
                  : "text-[#766B63] hover:text-[#4A3325]"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Class Section View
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
              className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-all ${
                viewMode === "teacher"
                  ? "bg-[#6F4E37] text-white shadow-xs"
                  : "text-[#766B63] hover:text-[#4A3325]"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Faculty View
            </button>
          </div>

          {/* Dynamic Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            {viewMode === "class" ? (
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
                        Section {s.name} ({s.room_number || "No Room"})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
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
          </div>
        </div>

        {/* Timetable Matrix Grid */}
        <div className="bg-white rounded-xl border border-[#E7DED5] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E7DED5] flex items-center justify-between bg-[#FAF8F5]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#6F4E37]" />
              <h2 className="text-sm font-bold text-[#4A3325]">
                {viewMode === "class"
                  ? `${currentClass?.name || "Class"} — Section ${currentSection?.name || "A"} Schedule`
                  : `Teaching Schedule: ${currentTeacher?.full_name || "Faculty"}`}
              </h2>
            </div>
            <div className="text-xs text-[#766B63] flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6F4E37]" /> Core Lecture
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E8DCCF]" /> Recess / Break
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-[#E7DED5] bg-[#FAF8F5]/80 text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                  <th className="py-3 px-3 w-28 text-left border-r border-[#E7DED5]">Day</th>
                  {periods.map((p) => (
                    <th
                      key={p.id}
                      className={`py-3 px-2 text-center border-r border-[#E7DED5] last:border-r-0 ${
                        p.is_break ? "bg-[#E8DCCF]/20 text-[#766B63] w-24" : "min-w-[130px]"
                      }`}
                    >
                      <div className="font-bold text-[#4A3325]">{p.name}</div>
                      <div className="text-[10px] text-[#766B63] font-normal">
                        {p.start_time} - {p.end_time}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={periods.length + 1} className="py-12 text-center text-[#766B63]">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                      Loading timetable matrix...
                    </td>
                  </tr>
                ) : (
                  days.map((day) => (
                    <tr key={day} className="hover:bg-[#FAF8F5]/40 transition-colors">
                      {/* Day Label */}
                      <td className="py-3 px-3 font-bold text-[#4A3325] border-r border-[#E7DED5] bg-[#FAF8F5]/40">
                        {day}
                      </td>

                      {/* Period Cells */}
                      {periods.map((p) => {
                        if (p.is_break) {
                          return (
                            <td
                              key={p.id}
                              className="py-2 px-2 text-center border-r border-[#E7DED5] bg-[#FAF8F5]/60 text-[#766B63] italic"
                            >
                              <div className="flex flex-col items-center justify-center gap-1 text-[10px]">
                                <Coffee className="w-3.5 h-3.5 text-[#B08968]" />
                                <span>{p.name}</span>
                              </div>
                            </td>
                          );
                        }

                        const entry = gridData?.schedule?.[day]?.[p.id];

                        return (
                          <td
                            key={p.id}
                            className="p-1.5 border-r border-[#E7DED5] last:border-r-0 align-top h-24"
                          >
                            {entry ? (
                              <div className="group relative h-full bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] rounded-lg p-2 transition-all flex flex-col justify-between shadow-xs">
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-mono text-[10px] font-bold text-[#6F4E37] bg-white px-1.5 py-0.5 rounded border border-[#E7DED5]">
                                      {entry.subject_code}
                                    </span>
                                    <span className="text-[10px] text-[#766B63] font-medium flex items-center gap-1">
                                      <DoorOpen className="w-3 h-3 text-[#B08968]" />
                                      {entry.room_number || "R-101"}
                                    </span>
                                  </div>
                                  <p className="font-semibold text-xs text-[#29231F] leading-tight line-clamp-1">
                                    {entry.subject_name}
                                  </p>
                                </div>

                                <div className="mt-2 pt-1 border-t border-[#E7DED5]/60 flex items-center justify-between">
                                  <span className="text-[11px] text-[#766B63] flex items-center gap-1 truncate">
                                    <Users className="w-3 h-3 text-[#B08968] shrink-0" />
                                    {viewMode === "class" ? entry.teacher_name : `${entry.class_name} (${entry.section_name})`}
                                  </span>
                                  <button
                                    onClick={() => handleDeleteEntry(entry.id)}
                                    title="Remove Period"
                                    className="opacity-0 group-hover:opacity-100 text-[#B54747] hover:bg-[#B54747]/10 p-1 rounded transition-all"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleOpenAllocateModal(day, p.id)}
                                className="w-full h-full min-h-[70px] border border-dashed border-[#E7DED5] hover:border-[#6F4E37] rounded-lg flex flex-col items-center justify-center text-[#766B63]/60 hover:text-[#6F4E37] hover:bg-[#FAF8F5]/80 transition-all group"
                              >
                                <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                <span className="text-[10px] mt-1 font-medium">Add Slot</span>
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Allocate Period Modal */}
        {showAllocateModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-[#E7DED5] shadow-xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <Clock className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base">Allocate Period Slot</h3>
                </div>
                <button
                  onClick={() => setShowAllocateModal(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAllocateSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Day of Week *
                    </label>
                    <select
                      value={allocateForm.day_of_week}
                      onChange={(e) => setAllocateForm({ ...allocateForm, day_of_week: e.target.value })}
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
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Period Slot *
                    </label>
                    <select
                      value={allocateForm.period_id}
                      onChange={(e) => setAllocateForm({ ...allocateForm, period_id: Number(e.target.value) })}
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
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Class Level *
                    </label>
                    <select
                      value={allocateForm.class_id}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        const c = classes.find((cls) => cls.id === cid);
                        setAllocateForm({
                          ...allocateForm,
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
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Section *
                    </label>
                    <select
                      value={allocateForm.section_id}
                      onChange={(e) => setAllocateForm({ ...allocateForm, section_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {classes
                        .find((c) => c.id === Number(allocateForm.class_id))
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
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Subject *
                    </label>
                    <select
                      value={allocateForm.subject_id}
                      onChange={(e) => setAllocateForm({ ...allocateForm, subject_id: Number(e.target.value) })}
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
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                      Faculty / Teacher *
                    </label>
                    <select
                      value={allocateForm.teacher_id}
                      onChange={(e) => setAllocateForm({ ...allocateForm, teacher_id: Number(e.target.value) })}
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

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Room / Laboratory Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Room 201 or Physics Lab 1"
                    value={allocateForm.room_number}
                    onChange={(e) => setAllocateForm({ ...allocateForm, room_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                  <p className="text-[11px] text-[#766B63] mt-1">
                    Automated conflict checks prevent assigning the same faculty or room to another section simultaneously.
                  </p>
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAllocateModal(false)}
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
                    Confirm Slot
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
