"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ClassItem,
  SectionItem,
  SubjectItem,
  TeacherItem,
  ExaminationItem,
  ExamSubjectItem,
  ExamSubjectMarksSheetData,
  StudentMarkItem,
  ReportCardItem
} from "@/lib/api";
import {
  FileSpreadsheet,
  Plus,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Award,
  BookOpen,
  Printer,
  Sparkles,
  Users,
  Search,
  Eye,
  Send,
  GraduationCap,
  DoorOpen,
  Clock,
  ShieldCheck,
  Check,
  Building
} from "lucide-react";

export default function ExaminationsPage() {
  const [exams, setExams] = useState<ExaminationItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Active view tab: "exams" | "marks" | "report_cards"
  const [activeTab, setActiveTab] = useState<"exams" | "marks" | "report_cards">("exams");

  // Selection states
  const [selectedExamId, setSelectedExamId] = useState<number>(0);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [dateSheet, setDateSheet] = useState<ExamSubjectItem[]>([]);

  // Marks Entry State
  const [selectedExamSubjectId, setSelectedExamSubjectId] = useState<number>(0);
  const [marksSheet, setMarksSheet] = useState<ExamSubjectMarksSheetData | null>(null);
  const [marksRecords, setMarksRecords] = useState<StudentMarkItem[]>([]);
  const [savingMarks, setSavingMarks] = useState(false);

  // Report Cards State
  const [reportCards, setReportCards] = useState<ReportCardItem[]>([]);
  const [selectedReportCard, setSelectedReportCard] = useState<ReportCardItem | null>(null);
  const [generatingCards, setGeneratingCards] = useState(false);

  // Modals
  const [showCreateExamModal, setShowCreateExamModal] = useState(false);
  const [showScheduleSubjectModal, setShowScheduleSubjectModal] = useState(false);
  const [showReportCardModal, setShowReportCardModal] = useState(false);

  // Form states
  const [newExam, setNewExam] = useState({
    name: "",
    exam_type: "Half-Yearly",
    start_date: "",
    end_date: "",
    description: "",
  });

  const [newSchedule, setNewSchedule] = useState({
    class_id: 0,
    subject_id: 0,
    exam_date: "",
    start_time: "09:00",
    end_time: "12:00",
    max_marks: 100,
    pass_marks: 33,
    room_number: "Examination Hall 1",
    invigilator_id: 0,
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load initial data
  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [examList, clsList, subList, tchList] = await Promise.all([
        api.getExaminations(),
        api.getClasses(),
        api.getSubjects(),
        api.getTeachers(),
      ]);
      setExams(examList);
      setClasses(clsList);
      setSubjects(subList);
      setTeachers(tchList);

      if (examList.length > 0) {
        const targetExam = examList.find((e) => e.name.includes("Half-Yearly") || e.subject_count > 0) || examList[0];
        setSelectedExamId(targetExam.id);
        const ds = await api.getExamDateSheet(targetExam.id);
        setDateSheet(ds);
      }

      const c10 = clsList.find((c) => c.name.includes("Class 10")) || clsList[0];
      if (c10) {
        setSelectedClassId(c10.id);
        if (c10.sections.length > 0) {
          setSelectedSectionId(c10.sections[0].id);
        }
      }
    } catch (err: any) {
      console.error("Failed to load examinations data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // When selected exam changes, update date sheet and report cards
  useEffect(() => {
    if (selectedExamId) {
      api.getExamDateSheet(selectedExamId, selectedClassId || undefined)
        .then((ds) => {
          setDateSheet(ds);
          if (ds.length > 0) {
            setSelectedExamSubjectId(ds[0].id);
          }
        })
        .catch(console.error);

      if (selectedSectionId) {
        api.getExamReportCards(selectedExamId, { section_id: selectedSectionId })
          .then((rcs) => setReportCards(rcs))
          .catch(console.error);
      }
    }
  }, [selectedExamId, selectedClassId, selectedSectionId]);

  // Load marks sheet when selected exam subject changes
  useEffect(() => {
    if (selectedExamSubjectId) {
      api.getExamSubjectMarksSheet(selectedExamSubjectId, selectedSectionId || undefined)
        .then((data) => {
          setMarksSheet(data);
          setMarksRecords(data.records);
        })
        .catch(console.error);
    }
  }, [selectedExamSubjectId, selectedSectionId]);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await api.createExamination(newExam);
      setSuccessMsg(`Examination "${created.name}" created successfully.`);
      setShowCreateExamModal(false);
      setNewExam({ name: "", exam_type: "Half-Yearly", start_date: "", end_date: "", description: "" });
      const updatedExams = await api.getExaminations();
      setExams(updatedExams);
      setSelectedExamId(created.id);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create examination");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishExam = async () => {
    if (!selectedExamId) return;
    try {
      const res = await api.publishExamination(selectedExamId);
      setSuccessMsg(res.message);
      const updatedExams = await api.getExaminations();
      setExams(updatedExams);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to publish examination results");
    }
  };

  const handleScheduleSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.scheduleExamSubject(selectedExamId, {
        class_id: Number(newSchedule.class_id || selectedClassId),
        subject_id: Number(newSchedule.subject_id),
        exam_date: newSchedule.exam_date,
        start_time: newSchedule.start_time,
        end_time: newSchedule.end_time,
        max_marks: Number(newSchedule.max_marks),
        pass_marks: Number(newSchedule.pass_marks),
        room_number: newSchedule.room_number || undefined,
        invigilator_id: newSchedule.invigilator_id ? Number(newSchedule.invigilator_id) : undefined,
      });
      setSuccessMsg("Subject paper successfully added to exam date sheet.");
      setShowScheduleSubjectModal(false);
      const ds = await api.getExamDateSheet(selectedExamId, selectedClassId || undefined);
      setDateSheet(ds);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to schedule subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkChange = (studentId: number, marksVal: number | undefined) => {
    setMarksRecords((prev) =>
      prev.map((r) => {
        if (r.student_id === studentId) {
          const maxMarks = marksSheet?.max_marks || 100;
          let grade = "D";
          let grade_point = 4.0;
          if (marksVal !== undefined) {
            const pct = (marksVal / maxMarks) * 100;
            if (pct >= 91) { grade = "A1"; grade_point = 10.0; }
            else if (pct >= 81) { grade = "A2"; grade_point = 9.0; }
            else if (pct >= 71) { grade = "B1"; grade_point = 8.0; }
            else if (pct >= 61) { grade = "B2"; grade_point = 7.0; }
            else if (pct >= 51) { grade = "C1"; grade_point = 6.0; }
            else if (pct >= 41) { grade = "C2"; grade_point = 5.0; }
            else if (pct >= 33) { grade = "D"; grade_point = 4.0; }
            else { grade = "E1"; grade_point = 0.0; }
          }
          return {
            ...r,
            marks_obtained: marksVal,
            is_absent: false,
            grade,
            grade_point,
          };
        }
        return r;
      })
    );
  };

  const handleAbsentToggle = (studentId: number, isAbsent: boolean) => {
    setMarksRecords((prev) =>
      prev.map((r) => {
        if (r.student_id === studentId) {
          return {
            ...r,
            is_absent: isAbsent,
            marks_obtained: isAbsent ? undefined : 0,
            grade: isAbsent ? "AB" : "E2",
            grade_point: 0.0,
          };
        }
        return r;
      })
    );
  };

  const handleSaveMarks = async () => {
    if (!selectedExamSubjectId) return;
    setSavingMarks(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const recordsToSave = marksRecords.map((r) => ({
        student_id: r.student_id,
        marks_obtained: r.is_absent ? undefined : r.marks_obtained,
        is_absent: r.is_absent,
        remarks: r.remarks || undefined,
      }));

      await api.saveExamSubjectMarks(selectedExamSubjectId, recordsToSave);
      setSuccessMsg(`Marks ledger successfully updated for ${recordsToSave.length} students.`);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save marks");
    } finally {
      setSavingMarks(false);
    }
  };

  const handleGenerateReportCards = async () => {
    if (!selectedExamId || !selectedClassId || !selectedSectionId) return;
    setGeneratingCards(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.generateReportCards(selectedExamId, {
        class_id: selectedClassId,
        section_id: selectedSectionId,
      });
      setSuccessMsg(res.message);
      const updated = await api.getExamReportCards(selectedExamId, { section_id: selectedSectionId });
      setReportCards(updated);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to generate report cards");
    } finally {
      setGeneratingCards(false);
    }
  };

  const handleViewReportCard = async (reportCardId: number) => {
    try {
      const detailed = await api.getReportCardDetails(reportCardId);
      setSelectedReportCard(detailed);
      setShowReportCardModal(true);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load report card details");
    }
  };

  const currentExam = exams.find((e) => e.id === selectedExamId);
  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentSection = currentClass?.sections.find((s) => s.id === selectedSectionId);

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
              <span className="text-[#6F4E37] font-semibold">Examinations & Results</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Examination & Results Hub</h1>
            <p className="text-sm text-[#766B63]">
              Date sheets, CBSE 9-point grading ledger, and official digital report cards
            </p>
          </div>

          <div className="flex items-center gap-3">
            {currentExam && !currentExam.is_published && (
              <button
                onClick={handlePublishExam}
                className="px-4 py-2 border border-[#387A54] text-[#387A54] hover:bg-[#387A54]/10 rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
              >
                <Send className="w-4 h-4" />
                Publish Results
              </button>
            )}
            <button
              onClick={() => setShowCreateExamModal(true)}
              className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Create Exam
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

        {/* Executive Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Active Exams</p>
              <p className="text-2xl font-bold text-[#4A3325]">{exams.length}</p>
              <p className="text-[11px] text-[#766B63]">Current session</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Date Sheet Papers</p>
              <p className="text-2xl font-bold text-[#4A3325]">{dateSheet.length}</p>
              <p className="text-[11px] text-[#766B63]">Papers scheduled</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#B08968]">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">CBSE 9-Point Scale</p>
              <p className="text-2xl font-bold text-[#4A3325]">A1 to E2</p>
              <p className="text-[11px] text-[#766B63]">Automated GP conversion</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Report Cards</p>
              <p className="text-2xl font-bold text-[#4A3325]">{reportCards.length}</p>
              <p className="text-[11px] text-[#766B63]">Section 10-A verified</p>
            </div>
          </div>
        </div>

        {/* Tab Switcher & Filters */}
        <div className="bg-white rounded-xl border border-[#E7DED5] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E7DED5] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FAF8F5]">
            {/* View Tabs */}
            <div className="flex items-center gap-2 border border-[#E7DED5] rounded-lg p-1 bg-white">
              <button
                onClick={() => setActiveTab("exams")}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "exams"
                    ? "bg-[#6F4E37] text-white shadow-xs"
                    : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Examinations & Date Sheets
              </button>
              <button
                onClick={() => setActiveTab("marks")}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "marks"
                    ? "bg-[#6F4E37] text-white shadow-xs"
                    : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Marks Ledger & Grading
              </button>
              <button
                onClick={() => setActiveTab("report_cards")}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "report_cards"
                    ? "bg-[#6F4E37] text-white shadow-xs"
                    : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Report Cards Hub ({reportCards.length})
              </button>
            </div>

            {/* Global Examination Selector */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#766B63]">Select Exam:</span>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(Number(e.target.value))}
                  className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} ({ex.exam_type}) {ex.is_published ? "— Published" : "— Draft"}
                    </option>
                  ))}
                </select>
              </div>

              {activeTab !== "exams" && (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#766B63]">Class:</span>
                    <select
                      value={selectedClassId}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        setSelectedClassId(cid);
                        const c = classes.find((cls) => cls.id === cid);
                        if (c && c.sections.length > 0) {
                          setSelectedSectionId(c.sections[0].id);
                        }
                      }}
                      className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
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
                      onChange={(e) => setSelectedSectionId(Number(e.target.value))}
                      className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {currentClass?.sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          Section {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* TAB 1: Examinations & Date Sheets */}
          {activeTab === "exams" && (
            <div className="p-5 space-y-6">
              {/* Date Sheet Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#6F4E37]" />
                    Date Sheet & Schedule — {currentExam?.name || "Examination"}
                  </h3>
                  <p className="text-xs text-[#766B63]">
                    {currentExam?.start_date} to {currentExam?.end_date} • {currentExam?.description}
                  </p>
                </div>
                <button
                  onClick={() => setShowScheduleSubjectModal(true)}
                  className="px-3 py-1.5 border border-[#6F4E37] text-[#6F4E37] hover:bg-[#FAF8F5] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all self-start"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Schedule Exam Paper
                </button>
              </div>

              {/* Date Sheet Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Date & Timing</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Subject</th>
                      <th className="py-3 px-4">Max / Pass</th>
                      <th className="py-3 px-4">Exam Hall</th>
                      <th className="py-3 px-4">Invigilator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-xs">
                    {dateSheet.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#766B63]">
                          No exam papers scheduled for this examination yet. Click "Schedule Exam Paper".
                        </td>
                      </tr>
                    ) : (
                      dateSheet.map((ds) => (
                        <tr key={ds.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[#4A3325]">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-[#6F4E37]" />
                              <span>{ds.exam_date}</span>
                            </div>
                            <div className="text-[11px] text-[#766B63] font-normal pl-6">
                              {ds.start_time} - {ds.end_time}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#29231F]">{ds.class_name}</td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-[#29231F]">{ds.subject_name}</span>
                            <span className="ml-2 font-mono text-[10px] text-[#6F4E37] bg-[#FAF8F5] px-1.5 py-0.5 rounded border border-[#E7DED5]">
                              {ds.subject_code}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#4A3325]">
                            <span className="font-bold text-[#387A54]">{ds.max_marks}</span> / Pass: {ds.pass_marks}
                          </td>
                          <td className="py-3.5 px-4 text-[#766B63] flex items-center gap-1.5">
                            <DoorOpen className="w-3.5 h-3.5 text-[#B08968]" />
                            {ds.room_number || "Exam Hall"}
                          </td>
                          <td className="py-3.5 px-4 text-[#29231F]">
                            {ds.invigilator_name ? (
                              <span className="flex items-center gap-1.5 font-medium text-[#4A3325]">
                                <Users className="w-3.5 h-3.5 text-[#B08968]" />
                                {ds.invigilator_name}
                              </span>
                            ) : (
                              <span className="text-amber-600 italic">Unassigned</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Marks Ledger & Grading */}
          {activeTab === "marks" && (
            <div className="p-5 space-y-6">
              {/* Subject Paper Selector & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-[#766B63]">Select Exam Subject:</span>
                  <select
                    value={selectedExamSubjectId}
                    onChange={(e) => setSelectedExamSubjectId(Number(e.target.value))}
                    className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    {dateSheet.map((ds) => (
                      <option key={ds.id} value={ds.id}>
                        {ds.subject_name} ({ds.subject_code}) — {ds.exam_date}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#766B63]">
                    Max Marks: <strong>{marksSheet?.max_marks || 100}</strong> • Passing:{" "}
                    <strong>{marksSheet?.pass_marks || 33}</strong>
                  </span>
                  <button
                    onClick={handleSaveMarks}
                    disabled={savingMarks || marksRecords.length === 0}
                    className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    {savingMarks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Save Marks Sheet
                  </button>
                </div>
              </div>

              {/* Marks Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4 w-16 text-center">Roll</th>
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Admission No</th>
                      <th className="py-3 px-4 w-36">Marks (Max {marksSheet?.max_marks || 100})</th>
                      <th className="py-3 px-4 text-center">Absent?</th>
                      <th className="py-3 px-4 text-center">CBSE Grade</th>
                      <th className="py-3 px-4 text-center">Grade Point</th>
                      <th className="py-3 px-4">Teacher Remark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-xs">
                    {marksRecords.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-[#766B63]">
                          No students enrolled in this section.
                        </td>
                      </tr>
                    ) : (
                      marksRecords.map((st) => (
                        <tr key={st.student_id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                          <td className="py-3.5 px-4 text-center font-mono font-bold text-[#6F4E37]">
                            <span className="w-7 h-7 rounded-full bg-[#FAF8F5] border border-[#E7DED5] inline-flex items-center justify-center">
                              {st.roll_number || "-"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#29231F]">{st.full_name}</td>
                          <td className="py-3.5 px-4 font-mono text-[#766B63]">{st.student_code}</td>
                          <td className="py-3.5 px-4">
                            <input
                              type="number"
                              min="0"
                              max={marksSheet?.max_marks || 100}
                              disabled={st.is_absent}
                              value={st.marks_obtained !== undefined ? st.marks_obtained : ""}
                              onChange={(e) =>
                                handleMarkChange(
                                  st.student_id,
                                  e.target.value === "" ? undefined : Number(e.target.value)
                                )
                              }
                              placeholder="0-100"
                              className="w-24 px-3 py-1.5 bg-white border border-[#E7DED5] rounded-md text-xs font-bold text-[#29231F] focus:outline-none focus:border-[#6F4E37] disabled:bg-gray-100"
                            />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <input
                              type="checkbox"
                              checked={st.is_absent}
                              onChange={(e) => handleAbsentToggle(st.student_id, e.target.checked)}
                              className="rounded border-[#E7DED5] text-[#B54747] focus:ring-[#B54747]"
                            />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded text-xs font-bold ${
                                st.is_absent
                                  ? "bg-[#B54747]/10 text-[#B54747]"
                                  : st.grade?.startsWith("A")
                                  ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/30"
                                  : st.grade?.startsWith("B")
                                  ? "bg-[#567A9B]/10 text-[#567A9B] border border-[#567A9B]/30"
                                  : "bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/30"
                              }`}
                            >
                              {st.grade || "-"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-[#4A3325]">
                            {st.grade_point !== undefined ? st.grade_point.toFixed(1) : "-"}
                          </td>
                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              value={st.remarks || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMarksRecords((prev) =>
                                  prev.map((r) => (r.student_id === st.student_id ? { ...r, remarks: val } : r))
                                );
                              }}
                              placeholder="Optional remarks"
                              className="w-full px-3 py-1.5 bg-[#FAF8F5]/80 border border-[#E7DED5] rounded-md text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Report Cards Hub */}
          {activeTab === "report_cards" && (
            <div className="p-5 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#E7DED5] bg-[#FAF8F5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325] flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#6F4E37]" />
                    Summative Report Cards — {currentClass?.name} {currentSection?.name}
                  </h3>
                  <p className="text-xs text-[#766B63]">
                    Aggregated marks, CBSE grades, actual attendance %, and official promotional status
                  </p>
                </div>
                <button
                  onClick={handleGenerateReportCards}
                  disabled={generatingCards}
                  className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {generatingCards ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Generate / Sync Report Cards
                </button>
              </div>

              {/* Report Cards Roster */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Admission No</th>
                      <th className="py-3 px-4">Total Score</th>
                      <th className="py-3 px-4">Percentage</th>
                      <th className="py-3 px-4 text-center">CBSE Grade</th>
                      <th className="py-3 px-4 text-center">CGPA</th>
                      <th className="py-3 px-4 text-center">Attendance</th>
                      <th className="py-3 px-4">Decision</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-xs">
                    {reportCards.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-[#766B63]">
                          No report cards generated yet. Click "Generate / Sync Report Cards" above.
                        </td>
                      </tr>
                    ) : (
                      reportCards.map((rc) => (
                        <tr key={rc.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[#29231F] flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-[#6F4E37]" />
                            {rc.student_name}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#766B63]">{rc.student_code}</td>
                          <td className="py-3.5 px-4 font-bold text-[#4A3325]">
                            {rc.total_marks_obtained} / {rc.total_max_marks}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#29231F]">{rc.percentage}%</td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/30">
                              {rc.overall_grade}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-[#4A3325]">{rc.overall_cgpa}</td>
                          <td className="py-3.5 px-4 text-center font-medium text-[#766B63]">
                            {rc.attendance_percentage}%
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                rc.promotion_status === "Promoted"
                                  ? "bg-[#387A54]/10 text-[#387A54]"
                                  : "bg-[#B7791F]/10 text-[#B7791F]"
                              }`}
                            >
                              {rc.promotion_status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleViewReportCard(rc.id)}
                              className="px-3 py-1 bg-white hover:bg-[#FAF8F5] border border-[#6F4E37] text-[#6F4E37] rounded-md text-xs font-semibold flex items-center gap-1.5 mx-auto transition-all shadow-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Card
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
        </div>

        {/* Modal 1: Create Examination */}
        {showCreateExamModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-[#E7DED5] shadow-xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <FileSpreadsheet className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base">Create New Examination</h3>
                </div>
                <button
                  onClick={() => setShowCreateExamModal(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateExam} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">Exam Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Final Examination 2027"
                    value={newExam.name}
                    onChange={(e) => setNewExam({ ...newExam, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Exam Type *</label>
                    <select
                      value={newExam.exam_type}
                      onChange={(e) => setNewExam({ ...newExam, exam_type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Unit Test">Unit Test</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Half-Yearly">Half-Yearly</option>
                      <option value="Final">Final Term</option>
                      <option value="Practical">Practical Examination</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Start Date *</label>
                    <input
                      type="date"
                      required
                      value={newExam.start_date}
                      onChange={(e) => setNewExam({ ...newExam, start_date: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={newExam.end_date}
                    onChange={(e) => setNewExam({ ...newExam, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">Description / Instructions</label>
                  <textarea
                    rows={2}
                    placeholder="CBSE summative guidelines and hall protocols..."
                    value={newExam.description}
                    onChange={(e) => setNewExam({ ...newExam, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCreateExamModal(false)}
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
                    Create Examination
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal 2: Schedule Exam Paper */}
        {showScheduleSubjectModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-[#E7DED5] shadow-xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <Calendar className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base">Schedule Exam Paper</h3>
                </div>
                <button
                  onClick={() => setShowScheduleSubjectModal(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleScheduleSubject} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Class *</label>
                    <select
                      value={newSchedule.class_id || selectedClassId}
                      onChange={(e) => setNewSchedule({ ...newSchedule, class_id: Number(e.target.value) })}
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
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Subject *</label>
                    <select
                      value={newSchedule.subject_id}
                      onChange={(e) => setNewSchedule({ ...newSchedule, subject_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value={0}>-- Select Subject --</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          [{s.code}] {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Exam Date *</label>
                    <input
                      type="date"
                      required
                      value={newSchedule.exam_date}
                      onChange={(e) => setNewSchedule({ ...newSchedule, exam_date: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Start Time</label>
                    <input
                      type="time"
                      value={newSchedule.start_time}
                      onChange={(e) => setNewSchedule({ ...newSchedule, start_time: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">End Time</label>
                    <input
                      type="time"
                      value={newSchedule.end_time}
                      onChange={(e) => setNewSchedule({ ...newSchedule, end_time: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Maximum Marks *</label>
                    <input
                      type="number"
                      required
                      value={newSchedule.max_marks}
                      onChange={(e) => setNewSchedule({ ...newSchedule, max_marks: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Passing Marks *</label>
                    <input
                      type="number"
                      required
                      value={newSchedule.pass_marks}
                      onChange={(e) => setNewSchedule({ ...newSchedule, pass_marks: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Hall / Room Number</label>
                    <input
                      type="text"
                      value={newSchedule.room_number}
                      onChange={(e) => setNewSchedule({ ...newSchedule, room_number: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">Invigilator Faculty</label>
                    <select
                      value={newSchedule.invigilator_id}
                      onChange={(e) => setNewSchedule({ ...newSchedule, invigilator_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value={0}>-- Assign Faculty --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.designation})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowScheduleSubjectModal(false)}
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
                    Save to Date Sheet
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal 3: Official Printable Report Card View */}
        {showReportCardModal && selectedReportCard && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-3xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95">
              {/* Modal Bar */}
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5] print:hidden">
                <span className="text-xs font-bold text-[#4A3325] uppercase tracking-wider">
                  Official Academic Transcript Preview
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Transcript
                  </button>
                  <button
                    onClick={() => setShowReportCardModal(false)}
                    className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Official Document */}
              <div className="p-8 space-y-6 bg-white font-sans text-[#29231F]">
                {/* School Crest & Institutional Header */}
                <div className="text-center border-b-2 border-[#6F4E37] pb-5">
                  <div className="w-14 h-14 mx-auto rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-2xl shadow-sm mb-2">
                    <Building className="w-8 h-8 text-[#FAF8F5]" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#4A3325] uppercase">
                    Delhi Public International School
                  </h2>
                  <p className="text-xs font-medium text-[#766B63] tracking-wide">
                    Affiliated to CBSE, New Delhi • Affiliation No: 2730124 • School Code: 88021
                  </p>
                  <p className="text-[11px] text-[#766B63]">
                    Sector 5, Institutional Area, Rohini, New Delhi - 110075 • info@delhischool.edu
                  </p>
                  <div className="mt-2 inline-block px-4 py-1 rounded-full bg-[#FAF8F5] border border-[#E7DED5] text-xs font-bold text-[#6F4E37] tracking-wider uppercase">
                    Continuous & Comprehensive Evaluation Report Card
                  </div>
                </div>

                {/* Student Demographics Table */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] text-xs">
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Student Name</span>
                    <strong className="text-[#4A3325] text-sm">{selectedReportCard.student_name}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Admission / ID</span>
                    <span className="font-mono font-bold text-[#6F4E37]">{selectedReportCard.student_code}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Class & Section</span>
                    <strong>{selectedReportCard.class_name} — Section {selectedReportCard.section_name || "A"}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Roll Number</span>
                    <strong className="font-mono text-[#4A3325]">{selectedReportCard.roll_number || "1"}</strong>
                  </div>
                </div>

                {/* Scholastic Marks Table */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] mb-2">
                    Part 1: Scholastic Performance
                  </h4>
                  <table className="w-full border-collapse border border-[#E7DED5] text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#4A3325]">
                        <th className="border border-[#E7DED5] py-2 px-3 text-left">Subject Code</th>
                        <th className="border border-[#E7DED5] py-2 px-3 text-left">Subject Title</th>
                        <th className="border border-[#E7DED5] py-2 px-3 text-center">Max Marks</th>
                        <th className="border border-[#E7DED5] py-2 px-3 text-center">Pass Marks</th>
                        <th className="border border-[#E7DED5] py-2 px-3 text-center">Marks Scored</th>
                        <th className="border border-[#E7DED5] py-2 px-3 text-center">Grade</th>
                        <th className="border border-[#E7DED5] py-2 px-3 text-center">Grade Point</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedReportCard.subjects.map((sub, idx) => (
                        <tr key={idx} className="hover:bg-[#FAF8F5]/40">
                          <td className="border border-[#E7DED5] py-2 px-3 font-mono font-medium text-[#766B63]">
                            {sub.subject_code}
                          </td>
                          <td className="border border-[#E7DED5] py-2 px-3 font-semibold text-[#29231F]">
                            {sub.subject_name}
                          </td>
                          <td className="border border-[#E7DED5] py-2 px-3 text-center">{sub.max_marks}</td>
                          <td className="border border-[#E7DED5] py-2 px-3 text-center text-[#766B63]">
                            {sub.pass_marks}
                          </td>
                          <td className="border border-[#E7DED5] py-2 px-3 text-center font-bold text-[#4A3325]">
                            {sub.is_absent ? <span className="text-[#B54747]">AB</span> : sub.marks_obtained}
                          </td>
                          <td className="border border-[#E7DED5] py-2 px-3 text-center font-bold text-[#387A54]">
                            {sub.grade}
                          </td>
                          <td className="border border-[#E7DED5] py-2 px-3 text-center font-semibold">
                            {sub.grade_point.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#FAF8F5] font-bold text-xs text-[#4A3325]">
                        <td colSpan={2} className="border border-[#E7DED5] py-2 px-3 text-right">
                          Grand Total & Summary
                        </td>
                        <td className="border border-[#E7DED5] py-2 px-3 text-center">
                          {selectedReportCard.total_max_marks}
                        </td>
                        <td className="border border-[#E7DED5] py-2 px-3 text-center">-</td>
                        <td className="border border-[#E7DED5] py-2 px-3 text-center text-[#6F4E37] text-sm">
                          {selectedReportCard.total_marks_obtained}
                        </td>
                        <td className="border border-[#E7DED5] py-2 px-3 text-center text-[#387A54] text-sm">
                          {selectedReportCard.overall_grade}
                        </td>
                        <td className="border border-[#E7DED5] py-2 px-3 text-center text-sm">
                          {selectedReportCard.overall_cgpa}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Aggregate Indicators */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg border border-[#E7DED5] bg-[#FAF8F5]">
                    <span className="text-[10px] uppercase font-bold text-[#766B63] block">Aggregate Percentage</span>
                    <strong className="text-xl font-bold text-[#6F4E37]">{selectedReportCard.percentage}%</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-[#E7DED5] bg-[#FAF8F5]">
                    <span className="text-[10px] uppercase font-bold text-[#766B63] block">Attendance Record</span>
                    <strong className="text-xl font-bold text-[#4A3325]">
                      {selectedReportCard.attendance_percentage}%
                    </strong>
                  </div>
                  <div className="p-3 rounded-lg border border-[#E7DED5] bg-[#FAF8F5]">
                    <span className="text-[10px] uppercase font-bold text-[#766B63] block">Promotion Status</span>
                    <strong className="text-xl font-bold text-[#387A54]">
                      {selectedReportCard.promotion_status}
                    </strong>
                  </div>
                </div>

                {/* Co-Scholastic & Institutional Remarks */}
                <div className="p-4 rounded-lg border border-[#E7DED5] bg-[#FAF8F5] space-y-3 text-xs">
                  <div>
                    <strong className="text-[#4A3325] block font-semibold mb-0.5">Class Teacher's Remarks:</strong>
                    <p className="text-[#766B63] italic">
                      "{selectedReportCard.teacher_remarks || "Exemplary diligence and disciplined participation."}"
                    </p>
                  </div>
                  <div>
                    <strong className="text-[#4A3325] block font-semibold mb-0.5">Principal's Observations:</strong>
                    <p className="text-[#766B63] italic">
                      "{selectedReportCard.principal_remarks || "Outstanding performance. Promoted with distinction."}"
                    </p>
                  </div>
                </div>

                {/* Institutional Signatures */}
                <div className="pt-8 flex items-center justify-between text-xs text-[#766B63] border-t border-[#E7DED5]">
                  <div className="text-center">
                    <div className="h-10"></div>
                    <div className="border-t border-[#766B63] pt-1 w-36 font-semibold text-[#4A3325]">
                      Class Teacher
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full border border-[#6F4E37]/30 flex items-center justify-center text-[10px] text-[#6F4E37] font-bold mx-auto mb-1">
                      SEAL
                    </div>
                    <span className="text-[10px]">Institution Seal</span>
                  </div>

                  <div className="text-center">
                    <div className="h-10"></div>
                    <div className="border-t border-[#766B63] pt-1 w-36 font-semibold text-[#4A3325]">
                      Principal / Head
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
