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
  ReportCardItem,
  StudentEligibilityItem,
  GradingScaleItem,
  ResultCorrectionItem,
  ExaminationAnalyticsData,
  ScheduleConflictCheckResult,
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
  Building,
  RotateCcw,
  Sliders,
  TrendingUp,
  FileText,
  AlertTriangle,
  Download,
  Filter,
  CheckSquare,
  Square,
  Lock,
  Edit3,
  BarChart3,
  HelpCircle,
  ChevronRight
} from "lucide-react";

export default function ExaminationsPage() {
  const [exams, setExams] = useState<ExaminationItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);

  // 7 Main Operational Tabs:
  // "exams" | "datesheet" | "eligibility" | "marks" | "grading" | "report_cards" | "analytics"
  const [activeTab, setActiveTab] = useState<
    "exams" | "datesheet" | "eligibility" | "marks" | "grading" | "report_cards" | "analytics"
  >("exams");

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
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("");

  // Student Eligibility State
  const [eligibilityList, setEligibilityList] = useState<StudentEligibilityItem[]>([]);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [savingEligibility, setSavingEligibility] = useState(false);

  // Grading Scales State
  const [gradingScales, setGradingScales] = useState<GradingScaleItem[]>([]);
  const [showAddScaleModal, setShowAddScaleModal] = useState(false);
  const [newScale, setNewScale] = useState({
    name: "",
    code: "",
    scale_type: "Percentage",
    description: "",
    rules: [
      { grade: "A1", min_percentage: 91, max_percentage: 100, grade_point: 10, is_passing: true, is_distinction: true },
      { grade: "A2", min_percentage: 81, max_percentage: 90, grade_point: 9, is_passing: true, is_distinction: true },
      { grade: "B1", min_percentage: 71, max_percentage: 80, grade_point: 8, is_passing: true, is_distinction: false },
      { grade: "B2", min_percentage: 61, max_percentage: 70, grade_point: 7, is_passing: true, is_distinction: false },
      { grade: "C1", min_percentage: 51, max_percentage: 60, grade_point: 6, is_passing: true, is_distinction: false },
      { grade: "C2", min_percentage: 41, max_percentage: 50, grade_point: 5, is_passing: true, is_distinction: false },
      { grade: "D", min_percentage: 33, max_percentage: 40, grade_point: 4, is_passing: true, is_distinction: false },
      { grade: "E", min_percentage: 0, max_percentage: 32, grade_point: 0, is_passing: false, is_distinction: false },
    ],
  });

  // Report Cards & Results State
  const [reportCards, setReportCards] = useState<ReportCardItem[]>([]);
  const [selectedReportCard, setSelectedReportCard] = useState<ReportCardItem | null>(null);
  const [generatingCards, setGeneratingCards] = useState(false);
  const [showReportCardModal, setShowReportCardModal] = useState(false);
  const [calculateParams, setCalculateParams] = useState({
    teacher_remarks: "Consistent academic diligence and exemplary classroom conduct.",
    principal_remarks: "Promoted to the next academic level with honors.",
  });
  const [showCalculateModal, setShowCalculateModal] = useState(false);

  // Result Correction Workflow State
  const [corrections, setCorrections] = useState<ResultCorrectionItem[]>([]);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState<{
    student_id: number;
    student_name: string;
    exam_subject_id: number;
    subject_name: string;
    current_marks: number;
  } | null>(null);
  const [correctionForm, setCorrectionForm] = useState({
    new_marks_obtained: 0,
    reason: "",
  });

  // Analytics State
  const [analytics, setAnalytics] = useState<ExaminationAnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Exam Lifecycle & Status Management Modals
  const [showCreateExamModal, setShowCreateExamModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [targetStatus, setTargetStatus] = useState<string>("Draft");
  const [cancellationReason, setCancellationReason] = useState("");

  // Schedule Subject & Live Conflict Detection Modals
  const [showScheduleSubjectModal, setShowScheduleSubjectModal] = useState(false);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [checkingConflict, setCheckingConflict] = useState(false);

  // Form states
  const [newExam, setNewExam] = useState({
    name: "",
    exam_type: "Half-Yearly",
    start_date: "",
    end_date: "",
    marks_submission_deadline: "",
    marks_published_date: "",
    description: "",
  });

  const [newSchedule, setNewSchedule] = useState({
    class_id: 0,
    section_id: 0,
    subject_id: 0,
    exam_date: "",
    start_time: "09:00",
    end_time: "12:00",
    max_theory_marks: 80,
    max_practical_marks: 20,
    max_internal_marks: 0,
    max_marks: 100,
    pass_marks: 33,
    room_number: "Examination Hall 1",
    invigilator_id: 0,
    instructions: "Please arrive 15 minutes before exam commencement.",
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load initial master data
  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [examList, clsList, subList, tchList, scales] = await Promise.all([
        api.getExaminations(),
        api.getClasses(),
        api.getSubjects(),
        api.getTeachers(),
        api.getGradingScales().catch(() => []),
      ]);
      setExams(examList);
      setClasses(clsList);
      setSubjects(subList);
      setTeachers(tchList);
      setGradingScales(scales);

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
      setErrorMsg("Failed to initialize examination center.");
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
        api.getExamReportCards(selectedExamId, { section_id: selectedSectionId, class_id: selectedClassId })
          .then((rcs) => setReportCards(rcs))
          .catch(console.error);
      }

      // Load corrections for this exam
      api.getResultCorrections({ examination_id: selectedExamId })
        .then((corrs) => setCorrections(corrs))
        .catch(() => {});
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

  // Load eligibility when tab is eligibility
  useEffect(() => {
    if (activeTab === "eligibility" && selectedExamId) {
      setLoadingEligibility(true);
      api.getExamEligibleStudents(selectedExamId, {
        class_id: selectedClassId || undefined,
        section_id: selectedSectionId || undefined,
      })
        .then((res) => setEligibilityList(res))
        .catch((err) => setErrorMsg(err.message || "Failed to load eligibility list"))
        .finally(() => setLoadingEligibility(false));
    }
  }, [activeTab, selectedExamId, selectedClassId, selectedSectionId]);

  // Load analytics when tab is analytics
  useEffect(() => {
    if (activeTab === "analytics" && selectedExamId) {
      setLoadingAnalytics(true);
      api.getExaminationAnalytics(selectedExamId, {
        class_id: selectedClassId || undefined,
        section_id: selectedSectionId || undefined,
      })
        .then((data) => setAnalytics(data))
        .catch((err) => setErrorMsg(err.message || "Failed to load performance analytics"))
        .finally(() => setLoadingAnalytics(false));
    }
  }, [activeTab, selectedExamId, selectedClassId, selectedSectionId]);

  // Handle Exam Creation
  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (newExam.start_date && newExam.end_date && newExam.start_date > newExam.end_date) {
        throw new Error("Examination start date cannot be after end date.");
      }
      const created = await api.createExamination(newExam);
      setSuccessMsg(`Examination "${created.name}" created successfully.`);
      setShowCreateExamModal(false);
      setNewExam({
        name: "",
        exam_type: "Half-Yearly",
        start_date: "",
        end_date: "",
        marks_submission_deadline: "",
        marks_published_date: "",
        description: "",
      });
      const updatedExams = await api.getExaminations();
      setExams(updatedExams);
      setSelectedExamId(created.id);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create examination");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Exam Status Transition
  const handleUpdateStatus = async () => {
    if (!selectedExamId) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (targetStatus === "Cancelled" && !cancellationReason.trim()) {
        throw new Error("A recorded reason is required to cancel an examination.");
      }
      const res = await api.updateExaminationStatus(selectedExamId, targetStatus, cancellationReason || undefined);
      setSuccessMsg(res.message);
      setShowStatusModal(false);
      setCancellationReason("");
      const updatedExams = await api.getExaminations();
      setExams(updatedExams);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update examination status");
    } finally {
      setSubmitting(false);
    }
  };

  // Conflict Pre-Check for Scheduling
  const handleCheckScheduleConflict = async () => {
    if (!newSchedule.exam_date || !newSchedule.start_time || !newSchedule.end_time) return;
    setCheckingConflict(true);
    setConflictWarning(null);
    try {
      const res = await api.validateScheduleConflict({
        examination_id: selectedExamId,
        exam_date: newSchedule.exam_date,
        start_time: newSchedule.start_time,
        end_time: newSchedule.end_time,
        room_number: newSchedule.room_number || undefined,
        invigilator_id: newSchedule.invigilator_id ? Number(newSchedule.invigilator_id) : undefined,
        class_id: Number(newSchedule.class_id || selectedClassId),
        section_id: newSchedule.section_id ? Number(newSchedule.section_id) : undefined,
        subject_id: newSchedule.subject_id ? Number(newSchedule.subject_id) : undefined,
      });
      if (res.has_conflict) {
        setConflictWarning(res.conflicts.map((c) => c.message).join(" | "));
      } else {
        setConflictWarning(null);
      }
    } catch (err) {
      console.error("Conflict check error:", err);
    } finally {
      setCheckingConflict(false);
    }
  };

  // Handle Scheduling Subject with validation
  const handleScheduleSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const theory = Number(newSchedule.max_theory_marks) || 0;
      const practical = Number(newSchedule.max_practical_marks) || 0;
      const internal = Number(newSchedule.max_internal_marks) || 0;
      const totalMax = theory + practical + internal || Number(newSchedule.max_marks);
      const passMarks = Number(newSchedule.pass_marks);

      if (passMarks > totalMax) {
        throw new Error("Passing marks cannot exceed total maximum marks.");
      }

      await api.scheduleExamSubject(selectedExamId, {
        class_id: Number(newSchedule.class_id || selectedClassId),
        subject_id: Number(newSchedule.subject_id),
        exam_date: newSchedule.exam_date,
        start_time: newSchedule.start_time,
        end_time: newSchedule.end_time,
        max_marks: totalMax,
        pass_marks: passMarks,
        room_number: newSchedule.room_number || undefined,
        invigilator_id: newSchedule.invigilator_id ? Number(newSchedule.invigilator_id) : undefined,
      });

      setSuccessMsg("Subject paper successfully added to exam date sheet.");
      setShowScheduleSubjectModal(false);
      setConflictWarning(null);
      const ds = await api.getExamDateSheet(selectedExamId, selectedClassId || undefined);
      setDateSheet(ds);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to schedule subject");
    } finally {
      setSubmitting(false);
    }
  };

  // Numeric Marks Input Validation & Calculation
  const handleComponentMarkChange = (
    studentId: number,
    field: "theory_marks" | "practical_marks" | "internal_marks",
    val: number | undefined
  ) => {
    setMarksRecords((prev) =>
      prev.map((r) => {
        if (r.student_id === studentId) {
          const updated = { ...r, [field]: val, is_absent: false, is_exempt: false };
          const theory = updated.theory_marks ?? 0;
          const practical = updated.practical_marks ?? 0;
          const internal = updated.internal_marks ?? 0;
          const total = (updated.theory_marks !== undefined || updated.practical_marks !== undefined || updated.internal_marks !== undefined)
            ? (theory + practical + internal)
            : undefined;

          const maxMarks = marksSheet?.max_marks || 100;
          let grade = "D";
          let grade_point = 4.0;
          if (total !== undefined) {
            const pct = (total / maxMarks) * 100;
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
            ...updated,
            marks_obtained: total,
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
            is_exempt: false,
            theory_marks: undefined,
            practical_marks: undefined,
            internal_marks: undefined,
            marks_obtained: undefined,
            grade: isAbsent ? "AB" : "E2",
            grade_point: 0.0,
          };
        }
        return r;
      })
    );
  };

  const handleExemptToggle = (studentId: number, isExempt: boolean) => {
    setMarksRecords((prev) =>
      prev.map((r) => {
        if (r.student_id === studentId) {
          return {
            ...r,
            is_exempt: isExempt,
            is_absent: false,
            theory_marks: undefined,
            practical_marks: undefined,
            internal_marks: undefined,
            marks_obtained: undefined,
            grade: isExempt ? "EX" : "D",
            grade_point: 0.0,
          };
        }
        return r;
      })
    );
  };

  // Save Marks (Draft vs Submit for Review)
  const handleSaveMarks = async (submitForReview: boolean = false) => {
    if (!selectedExamSubjectId) return;
    setSavingMarks(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const recordsToSave = marksRecords.map((r) => ({
        student_id: r.student_id,
        theory_marks: r.theory_marks,
        practical_marks: r.practical_marks,
        internal_marks: r.internal_marks,
        marks_obtained: (r.is_absent || r.is_exempt) ? undefined : r.marks_obtained,
        is_absent: r.is_absent,
        is_exempt: r.is_exempt,
        remarks: r.remarks || undefined,
      }));

      await api.saveBulkMarks(selectedExamSubjectId, recordsToSave, submitForReview);
      setSuccessMsg(
        submitForReview
          ? `Marks successfully submitted for administrative review (${recordsToSave.length} students).`
          : `Marks draft saved securely for ${recordsToSave.length} students.`
      );
      // Reload sheet
      const updatedSheet = await api.getExamSubjectMarksSheet(selectedExamSubjectId, selectedSectionId || undefined);
      setMarksSheet(updatedSheet);
      setMarksRecords(updatedSheet.records);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to record marks ledger");
    } finally {
      setSavingMarks(false);
    }
  };

  // Reviewer: Approve Marks
  const handleApproveMarks = async () => {
    if (!selectedExamSubjectId) return;
    try {
      const res = await api.approveExamMarks(selectedExamSubjectId, "Approved by Examination Cell.");
      setSuccessMsg(res.message);
      const updatedSheet = await api.getExamSubjectMarksSheet(selectedExamSubjectId, selectedSectionId || undefined);
      setMarksSheet(updatedSheet);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to approve marks");
    }
  };

  // Reviewer: Return Marks with Remarks
  const handleReturnMarks = async () => {
    if (!selectedExamSubjectId || !returnReason.trim()) return;
    try {
      const res = await api.returnExamMarks(selectedExamSubjectId, returnReason);
      setSuccessMsg(res.message);
      setShowReturnModal(false);
      setReturnReason("");
      const updatedSheet = await api.getExamSubjectMarksSheet(selectedExamSubjectId, selectedSectionId || undefined);
      setMarksSheet(updatedSheet);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to return marks");
    }
  };

  // Batch Save Student Eligibility
  const handleSaveEligibility = async () => {
    if (!selectedExamId) return;
    setSavingEligibility(true);
    setErrorMsg(null);
    try {
      const payload = eligibilityList.map((st) => ({
        student_id: st.student_id,
        is_eligible: st.is_eligible,
        ineligibility_reason: st.ineligibility_reason || undefined,
        is_exempt: st.is_exempt,
      }));
      const res = await api.updateExamEligibleStudents(selectedExamId, payload);
      setSuccessMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update eligibility roster");
    } finally {
      setSavingEligibility(false);
    }
  };

  // Calculate Results using Backend Engine
  const handleCalculateResults = async () => {
    if (!selectedExamId || !selectedClassId || !selectedSectionId) return;
    setGeneratingCards(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.calculateExaminationResults(selectedExamId, {
        class_id: selectedClassId,
        section_id: selectedSectionId,
        teacher_remarks: calculateParams.teacher_remarks,
        principal_remarks: calculateParams.principal_remarks,
      });
      setSuccessMsg(`Results calculated: ${res.count} student report cards processed with official ranks.`);
      setShowCalculateModal(false);
      const updated = await api.getExamReportCards(selectedExamId, { section_id: selectedSectionId, class_id: selectedClassId });
      setReportCards(updated);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to execute backend calculation engine");
    } finally {
      setGeneratingCards(false);
    }
  };

  // Publish Examination Results (Locks entries)
  const handlePublishExam = async () => {
    if (!selectedExamId) return;
    if (!window.confirm("Publish official results? Marks will be locked against further direct modifications.")) return;
    try {
      const res = await api.publishExaminationResults(selectedExamId, selectedClassId || undefined);
      setSuccessMsg(`Examination results successfully published! ${res.published_report_cards_count} report cards now available.`);
      const updatedExams = await api.getExaminations();
      setExams(updatedExams);
      const updatedCards = await api.getExamReportCards(selectedExamId, { section_id: selectedSectionId, class_id: selectedClassId });
      setReportCards(updatedCards);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to publish examination results");
    }
  };

  // Post-Publication Result Correction Request
  const handleRequestCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await api.requestResultCorrection({
        examination_id: selectedExamId,
        student_id: correctionTarget.student_id,
        exam_subject_id: correctionTarget.exam_subject_id,
        new_marks_obtained: Number(correctionForm.new_marks_obtained),
        reason: correctionForm.reason,
      });
      setSuccessMsg(`Result correction requested for ${correctionTarget.student_name}. Status: ${created.status}`);
      setShowCorrectionModal(false);
      setCorrectionForm({ new_marks_obtained: 0, reason: "" });
      const corrs = await api.getResultCorrections({ examination_id: selectedExamId });
      setCorrections(corrs);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to request correction");
    } finally {
      setSubmitting(false);
    }
  };

  // View Report Card Modal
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
              <span className="text-[#6F4E37] font-semibold">Institutional Examination Center</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Examination & Performance Management</h1>
            <p className="text-sm text-[#766B63]">
              Assessment design, conflict-free scheduling, marks approval lifecycle, and academic performance analytics
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {currentExam && currentExam.status !== "Published" && (
              <button
                onClick={handlePublishExam}
                className="px-4 py-2 border border-[#387A54] text-[#387A54] hover:bg-[#387A54]/10 rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
              >
                <Lock className="w-4 h-4" />
                Publish Results & Lock
              </button>
            )}

            {currentExam && (
              <button
                onClick={() => {
                  setTargetStatus(currentExam.status);
                  setShowStatusModal(true);
                }}
                className="px-3.5 py-2 border border-[#E7DED5] bg-white text-[#4A3325] hover:bg-[#FAF8F5] rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
              >
                <Sliders className="w-4 h-4 text-[#6F4E37]" />
                Status: {currentExam.status}
              </button>
            )}

            <button
              onClick={() => setShowCreateExamModal(true)}
              className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New Examination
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

        {/* Institutional Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Active Examinations</p>
              <p className="text-2xl font-bold text-[#4A3325]">{exams.length}</p>
              <p className="text-[11px] text-[#766B63]">
                {exams.filter((e) => e.status === "Published").length} Published • {exams.filter((e) => e.status === "Scheduled").length} Scheduled
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Scheduled Papers</p>
              <p className="text-2xl font-bold text-[#4A3325]">{dateSheet.length}</p>
              <p className="text-[11px] text-[#766B63]">Conflict-verified sessions</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#B08968]">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Grading Scales</p>
              <p className="text-2xl font-bold text-[#4A3325]">{gradingScales.length || 1}</p>
              <p className="text-[11px] text-[#766B63]">CBSE Standard 9-Point Scale</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-center text-[#6F4E37]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">Generated Cards</p>
              <p className="text-2xl font-bold text-[#4A3325]">{reportCards.length}</p>
              <p className="text-[11px] text-[#766B63]">{corrections.length} correction requests</p>
            </div>
          </div>
        </div>

        {/* Global Selectors & 7 Navigation Tabs */}
        <div className="bg-white rounded-xl border border-[#E7DED5] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E7DED5] flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-[#FAF8F5]">
            {/* 7 Operational Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border border-[#E7DED5] rounded-lg p-1 bg-white">
              <button
                onClick={() => setActiveTab("exams")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "exams" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Examinations
              </button>
              <button
                onClick={() => setActiveTab("datesheet")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "datesheet" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Timetable & Date Sheet
              </button>
              <button
                onClick={() => setActiveTab("eligibility")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "eligibility" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Student Eligibility
              </button>
              <button
                onClick={() => setActiveTab("marks")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "marks" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Marks Entry & Review
              </button>
              <button
                onClick={() => setActiveTab("grading")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "grading" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Grading Scales
              </button>
              <button
                onClick={() => setActiveTab("report_cards")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "report_cards" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Report Cards ({reportCards.length})
              </button>
              <button
                onClick={() => setActiveTab("analytics")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "analytics" ? "bg-[#6F4E37] text-white shadow-xs" : "text-[#766B63] hover:text-[#4A3325]"
                }`}
              >
                Performance Analytics
              </button>
            </div>

            {/* Scope Selectors */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#766B63]">Exam:</span>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} [{ex.status}]
                    </option>
                  ))}
                </select>
              </div>

              {activeTab !== "exams" && activeTab !== "grading" && (
                <>
                  <div className="flex items-center gap-1.5">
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
                      className="px-2.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#766B63]">Section:</span>
                    <select
                      value={selectedSectionId}
                      onChange={(e) => setSelectedSectionId(Number(e.target.value))}
                      className="px-2.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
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

          {/* TAB 1: EXAMINATIONS LIFECYCLE */}
          {activeTab === "exams" && (
            <div className="p-5 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325]">Institutional Examination Registry</h3>
                  <p className="text-xs text-[#766B63]">Manage examination codes, scheduled windows, and approval statuses</p>
                </div>
                <button
                  onClick={() => setShowCreateExamModal(true)}
                  className="px-3 py-1.5 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Examination
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                      <th className="py-2.5 px-3">Exam Code</th>
                      <th className="py-2.5 px-3">Examination Name</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Date Window</th>
                      <th className="py-2.5 px-3">Submission Deadline</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]">
                    {exams.map((ex) => (
                      <tr key={ex.id} className="hover:bg-[#FAF8F5]/50">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#6F4E37]">{ex.exam_code || `EX-${ex.id}`}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#29231F]">
                          {ex.name}
                          {ex.cancellation_reason && (
                            <span className="block text-[10px] text-[#B54747] italic">Reason: {ex.cancellation_reason}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[#4A3325] font-medium">{ex.exam_type}</td>
                        <td className="py-2.5 px-3 text-[#766B63]">{ex.start_date} to {ex.end_date}</td>
                        <td className="py-2.5 px-3 text-[#766B63]">{ex.marks_submission_deadline || "Not set"}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              ex.status === "Published"
                                ? "bg-[#387A54]/15 text-[#387A54]"
                                : ex.status === "Completed"
                                ? "bg-[#B08968]/20 text-[#4A3325]"
                                : ex.status === "Cancelled"
                                ? "bg-[#B54747]/15 text-[#B54747]"
                                : "bg-[#FAF8F5] text-[#766B63] border border-[#E7DED5]"
                            }`}
                          >
                            {ex.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedExamId(ex.id);
                              setTargetStatus(ex.status);
                              setShowStatusModal(true);
                            }}
                            className="px-2.5 py-1 text-xs rounded border border-[#E7DED5] text-[#4A3325] hover:bg-[#FAF8F5]"
                          >
                            Change Status
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: DATE SHEET & TIMETABLE SCHEDULING */}
          {activeTab === "datesheet" && (
            <div className="p-5 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#6F4E37]" />
                    Date Sheet & Conflict-Free Schedule — {currentExam?.name}
                  </h3>
                  <p className="text-xs text-[#766B63]">
                    Assessment weights, theory/practical breakdown, room allotment, and invigilator assignment
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#4A3325] hover:bg-[#FAF8F5] flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#6F4E37]" />
                    Print Date Sheet
                  </button>
                  <button
                    onClick={() => {
                      setNewSchedule((prev) => ({ ...prev, class_id: selectedClassId, section_id: selectedSectionId }));
                      setShowScheduleSubjectModal(true);
                    }}
                    className="px-3 py-1.5 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Schedule Subject Paper
                  </button>
                </div>
              </div>

              {dateSheet.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-[#E7DED5] rounded-xl bg-[#FAF8F5]">
                  <Calendar className="w-10 h-10 text-[#A1887F] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#4A3325]">No subjects scheduled yet for this examination.</p>
                  <p className="text-xs text-[#766B63] mt-0.5">Click "Schedule Subject Paper" to configure assessment dates, theory/practical marks, and rooms.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Subject</th>
                        <th className="py-2.5 px-3">Class</th>
                        <th className="py-2.5 px-3">Timing</th>
                        <th className="py-2.5 px-3 text-center">Theory</th>
                        <th className="py-2.5 px-3 text-center">Practical</th>
                        <th className="py-2.5 px-3 text-center">Internal</th>
                        <th className="py-2.5 px-3 text-center font-bold">Total Max</th>
                        <th className="py-2.5 px-3 text-center">Pass Marks</th>
                        <th className="py-2.5 px-3">Room</th>
                        <th className="py-2.5 px-3">Invigilator</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7DED5]">
                      {dateSheet.map((ds) => (
                        <tr key={ds.id} className="hover:bg-[#FAF8F5]/50">
                          <td className="py-2.5 px-3 font-semibold text-[#29231F]">{ds.exam_date}</td>
                          <td className="py-2.5 px-3 font-medium text-[#4A3325]">
                            {ds.subject_name} <span className="font-mono text-[10px] text-[#766B63]">({ds.subject_code})</span>
                          </td>
                          <td className="py-2.5 px-3 text-[#766B63]">{ds.class_name} {ds.section_name ? `(${ds.section_name})` : ""}</td>
                          <td className="py-2.5 px-3 text-[#766B63] font-mono">{ds.start_time} - {ds.end_time}</td>
                          <td className="py-2.5 px-3 text-center text-[#4A3325]">{ds.max_theory_marks ?? "-"}</td>
                          <td className="py-2.5 px-3 text-center text-[#4A3325]">{ds.max_practical_marks ?? "-"}</td>
                          <td className="py-2.5 px-3 text-center text-[#4A3325]">{ds.max_internal_marks ?? "-"}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-[#6F4E37]">{ds.max_marks}</td>
                          <td className="py-2.5 px-3 text-center font-semibold text-[#387A54]">{ds.pass_marks}</td>
                          <td className="py-2.5 px-3 text-[#766B63]">{ds.room_number || "Hall A"}</td>
                          <td className="py-2.5 px-3 text-[#766B63]">{ds.invigilator_name || "Assigned Teacher"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STUDENT ELIGIBILITY & REGISTRATION */}
          {activeTab === "eligibility" && (
            <div className="p-5 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#6F4E37]" />
                    Student Eligibility & Examination Registration
                  </h3>
                  <p className="text-xs text-[#766B63]">
                    Evaluates enrolled students against attendance threshold (minimum 60%) and records approved exceptions
                  </p>
                </div>
                <button
                  onClick={handleSaveEligibility}
                  disabled={savingEligibility}
                  className="px-4 py-2 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm"
                >
                  {savingEligibility ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Save Eligibility Exceptions
                </button>
              </div>

              {loadingEligibility ? (
                <div className="py-12 text-center text-xs text-[#766B63]">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#6F4E37]" />
                  Loading enrollment records and evaluating attendance...
                </div>
              ) : eligibilityList.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#766B63] bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                  No enrolled students found for the selected class and section.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                        <th className="py-2.5 px-3">Roll #</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Admission #</th>
                        <th className="py-2.5 px-3">Class & Section</th>
                        <th className="py-2.5 px-3 text-center">Attendance %</th>
                        <th className="py-2.5 px-3 text-center">Eligibility Status</th>
                        <th className="py-2.5 px-3">Ineligibility / Exception Reason</th>
                        <th className="py-2.5 px-3 text-center">Exempt from Exam</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7DED5]">
                      {eligibilityList.map((st, idx) => (
                        <tr key={st.student_id} className="hover:bg-[#FAF8F5]/50">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#4A3325]">{st.roll_number ?? idx + 1}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#29231F]">{st.full_name}</td>
                          <td className="py-2.5 px-3 font-mono text-[#766B63]">{st.admission_number}</td>
                          <td className="py-2.5 px-3 text-[#766B63]">{st.class_name} {st.section_name ? `Section ${st.section_name}` : ""}</td>
                          <td className="py-2.5 px-3 text-center font-semibold">
                            <span className={st.attendance_percentage < 60 ? "text-[#B54747]" : "text-[#387A54]"}>
                              {st.attendance_percentage.toFixed(1)}%
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              onClick={() => {
                                setEligibilityList((prev) =>
                                  prev.map((item) =>
                                    item.student_id === st.student_id
                                      ? { ...item, is_eligible: !item.is_eligible, ineligibility_reason: item.is_eligible ? "Administrative Hold" : undefined }
                                      : item
                                  )
                                );
                              }}
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                                st.is_eligible ? "bg-[#387A54]/15 text-[#387A54]" : "bg-[#B54747]/15 text-[#B54747]"
                              }`}
                            >
                              {st.is_eligible ? "Eligible" : "Ineligible"}
                            </button>
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={st.ineligibility_reason || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEligibilityList((prev) =>
                                  prev.map((item) =>
                                    item.student_id === st.student_id
                                      ? { ...item, ineligibility_reason: val }
                                      : item
                                  )
                                );
                              }}
                              placeholder={st.is_eligible ? "None" : "Reason for ineligibility"}
                              className="w-full px-2 py-1 text-xs border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37]"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={st.is_exempt}
                              onChange={(e) => {
                                const chk = e.target.checked;
                                setEligibilityList((prev) =>
                                  prev.map((item) =>
                                    item.student_id === st.student_id
                                      ? { ...item, is_exempt: chk }
                                      : item
                                  )
                                );
                              }}
                              className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MARKS ENTRY & REVIEW WORKFLOW */}
          {activeTab === "marks" && (
            <div className="p-5 space-y-6">
              {/* Paper Selector & Status Banner */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl border border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#766B63]">Subject Paper:</span>
                    <select
                      value={selectedExamSubjectId}
                      onChange={(e) => setSelectedExamSubjectId(Number(e.target.value))}
                      className="px-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      {dateSheet.map((ds) => (
                        <option key={ds.id} value={ds.id}>
                          {ds.subject_name} ({ds.class_name}) — Max: {ds.max_marks}
                        </option>
                      ))}
                    </select>
                  </div>

                  {marksSheet && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded bg-white border border-[#E7DED5] font-semibold text-[#4A3325]">
                        Theory: {marksSheet.max_theory_marks ?? "-"} • Practical: {marksSheet.max_practical_marks ?? "-"} • Total: {marksSheet.max_marks}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          marksSheet.submission_status === "Approved"
                            ? "bg-[#387A54]/15 text-[#387A54]"
                            : marksSheet.submission_status === "Submitted"
                            ? "bg-[#B08968]/20 text-[#4A3325]"
                            : marksSheet.submission_status === "Returned"
                            ? "bg-[#B54747]/15 text-[#B54747]"
                            : "bg-white border border-[#E7DED5] text-[#766B63]"
                        }`}
                      >
                        Workflow Status: {marksSheet.submission_status}
                      </span>
                    </div>
                  )}
                </div>

                {/* Workflow Action Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSaveMarks(false)}
                    disabled={savingMarks}
                    className="px-3 py-1.5 border border-[#E7DED5] bg-white text-[#4A3325] hover:bg-[#FAF8F5] rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    {savingMarks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Edit3 className="w-3.5 h-3.5 text-[#6F4E37]" />}
                    Save Draft
                  </button>

                  <button
                    onClick={() => handleSaveMarks(true)}
                    disabled={savingMarks}
                    className="px-3.5 py-1.5 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Submit for Review
                  </button>

                  {/* Reviewer Controls for School Admin / Principal */}
                  <button
                    onClick={() => setShowReturnModal(true)}
                    className="px-3 py-1.5 border border-[#B54747] text-[#B54747] hover:bg-[#B54747]/10 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Return for Correction
                  </button>

                  <button
                    onClick={handleApproveMarks}
                    className="px-3 py-1.5 border border-[#387A54] text-[#387A54] hover:bg-[#387A54]/10 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve Marks
                  </button>
                </div>
              </div>

              {/* Returned Remarks Alert if applicable */}
              {marksRecords.some((r) => r.return_reason) && (
                <div className="p-3 bg-[#B54747]/10 border border-[#B54747]/30 rounded-lg text-xs text-[#B54747] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Reviewer Comments:</strong> {marksRecords.find((r) => r.return_reason)?.return_reason}
                  </span>
                </div>
              )}

              {/* Marks Ledger Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                      <th className="py-2.5 px-3">Roll #</th>
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Admission #</th>
                      <th className="py-2.5 px-3 text-center">Theory ({marksSheet?.max_theory_marks ?? "-"})</th>
                      <th className="py-2.5 px-3 text-center">Practical ({marksSheet?.max_practical_marks ?? "-"})</th>
                      <th className="py-2.5 px-3 text-center">Internal ({marksSheet?.max_internal_marks ?? "-"})</th>
                      <th className="py-2.5 px-3 text-center font-bold">Total Scored</th>
                      <th className="py-2.5 px-3 text-center">Grade & GP</th>
                      <th className="py-2.5 px-3 text-center">Absent</th>
                      <th className="py-2.5 px-3 text-center">Exempt</th>
                      <th className="py-2.5 px-3">Teacher Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]">
                    {marksRecords.map((r, idx) => (
                      <tr key={r.student_id} className="hover:bg-[#FAF8F5]/50">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#4A3325]">{r.roll_number ?? idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#29231F]">{r.full_name}</td>
                        <td className="py-2.5 px-3 font-mono text-[#766B63]">{r.student_code}</td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max={marksSheet?.max_theory_marks ?? 100}
                            disabled={r.is_absent || r.is_exempt}
                            value={r.theory_marks !== undefined ? r.theory_marks : ""}
                            onChange={(e) => {
                              const val = e.target.value === "" ? undefined : Number(e.target.value);
                              handleComponentMarkChange(r.student_id, "theory_marks", val);
                            }}
                            className="w-16 px-2 py-1 text-center text-xs border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37] disabled:bg-[#FAF8F5] disabled:text-[#A1887F]"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max={marksSheet?.max_practical_marks ?? 100}
                            disabled={r.is_absent || r.is_exempt}
                            value={r.practical_marks !== undefined ? r.practical_marks : ""}
                            onChange={(e) => {
                              const val = e.target.value === "" ? undefined : Number(e.target.value);
                              handleComponentMarkChange(r.student_id, "practical_marks", val);
                            }}
                            className="w-16 px-2 py-1 text-center text-xs border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37] disabled:bg-[#FAF8F5] disabled:text-[#A1887F]"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max={marksSheet?.max_internal_marks ?? 100}
                            disabled={r.is_absent || r.is_exempt}
                            value={r.internal_marks !== undefined ? r.internal_marks : ""}
                            onChange={(e) => {
                              const val = e.target.value === "" ? undefined : Number(e.target.value);
                              handleComponentMarkChange(r.student_id, "internal_marks", val);
                            }}
                            className="w-16 px-2 py-1 text-center text-xs border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37] disabled:bg-[#FAF8F5] disabled:text-[#A1887F]"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#6F4E37] text-sm">
                          {r.is_absent ? (
                            <span className="text-[#B54747]">AB</span>
                          ) : r.is_exempt ? (
                            <span className="text-[#B08968]">EX</span>
                          ) : (
                            r.marks_obtained ?? "-"
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#387A54]">
                          {r.grade || "-"} {r.grade_point !== undefined ? `(${r.grade_point.toFixed(1)})` : ""}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.is_absent}
                            onChange={(e) => handleAbsentToggle(r.student_id, e.target.checked)}
                            className="rounded border-[#E7DED5] text-[#B54747] focus:ring-[#B54747]"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.is_exempt || false}
                            onChange={(e) => handleExemptToggle(r.student_id, e.target.checked)}
                            className="rounded border-[#E7DED5] text-[#B08968] focus:ring-[#B08968]"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={r.remarks || ""}
                            onChange={(e) => {
                              const rem = e.target.value;
                              setMarksRecords((prev) =>
                                prev.map((item) =>
                                  item.student_id === r.student_id ? { ...item, remarks: rem } : item
                                )
                              );
                            }}
                            placeholder="Performance observations"
                            className="w-full px-2 py-1 text-xs border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: CONFIGURABLE GRADING SCALES */}
          {activeTab === "grading" && (
            <div className="p-5 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325]">Institutional Grading Scales</h3>
                  <p className="text-xs text-[#766B63]">
                    Configurable boundary conditions, grade points, pass/fail status, and distinction classifications
                  </p>
                </div>
                <button
                  onClick={() => setShowAddScaleModal(true)}
                  className="px-3.5 py-1.5 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Define Grading Scale
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {gradingScales.map((scale) => (
                  <div key={scale.id} className="p-5 rounded-xl border border-[#E7DED5] bg-white shadow-xs">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E7DED5]">
                      <div>
                        <h4 className="font-bold text-sm text-[#4A3325]">{scale.name}</h4>
                        <span className="font-mono text-[10px] text-[#766B63] uppercase">Code: {scale.code} • Type: {scale.scale_type}</span>
                      </div>
                      {scale.is_default && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#387A54]/15 text-[#387A54]">
                          Default Scale
                        </span>
                      )}
                    </div>

                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63]">
                          <th className="py-1.5 px-2">Grade</th>
                          <th className="py-1.5 px-2">Percentage Boundary</th>
                          <th className="py-1.5 px-2 text-center">Grade Point</th>
                          <th className="py-1.5 px-2 text-center">Passing</th>
                          <th className="py-1.5 px-2 text-center">Distinction</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {scale.rules.map((rule, idx) => (
                          <tr key={idx} className="hover:bg-[#FAF8F5]/40">
                            <td className="py-1.5 px-2 font-bold text-[#4A3325]">{rule.grade}</td>
                            <td className="py-1.5 px-2 font-mono text-[#766B63]">{rule.min_percentage}% - {rule.max_percentage}%</td>
                            <td className="py-1.5 px-2 text-center font-bold text-[#6F4E37]">{rule.grade_point.toFixed(1)}</td>
                            <td className="py-1.5 px-2 text-center">
                              {rule.is_passing ? <Check className="w-3.5 h-3.5 text-[#387A54] mx-auto" /> : <X className="w-3.5 h-3.5 text-[#B54747] mx-auto" />}
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              {rule.is_distinction ? <Award className="w-3.5 h-3.5 text-[#B08968] mx-auto" /> : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: RESULTS & REPORT CARDS */}
          {activeTab === "report_cards" && (
            <div className="p-5 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325] flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#6F4E37]" />
                    Official Report Cards & Result Snapshots
                  </h3>
                  <p className="text-xs text-[#766B63]">
                    Deterministic backend calculations, official rank determination, and post-publication corrections
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowCalculateModal(true)}
                    disabled={generatingCards}
                    className="px-3.5 py-1.5 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    {generatingCards ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Calculate Official Results
                  </button>
                </div>
              </div>

              {/* Report Cards Table */}
              {reportCards.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-[#E7DED5] rounded-xl bg-[#FAF8F5]">
                  <GraduationCap className="w-10 h-10 text-[#A1887F] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#4A3325]">No calculated results found for this selection.</p>
                  <p className="text-xs text-[#766B63] mt-0.5">Click "Calculate Official Results" to process marks and generate immutable report cards.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                        <th className="py-2.5 px-3">Rank</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Admission #</th>
                        <th className="py-2.5 px-3 text-center">Grand Total</th>
                        <th className="py-2.5 px-3 text-center">Percentage</th>
                        <th className="py-2.5 px-3 text-center">Grade</th>
                        <th className="py-2.5 px-3 text-center">CGPA</th>
                        <th className="py-2.5 px-3 text-center">Promotion</th>
                        <th className="py-2.5 px-3 text-center">Publication</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7DED5]">
                      {reportCards.map((rc) => (
                        <tr key={rc.id} className="hover:bg-[#FAF8F5]/50">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#6F4E37]">
                            {rc.class_rank ? `#${rc.class_rank}` : "-"}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#29231F]">{rc.student_name}</td>
                          <td className="py-2.5 px-3 font-mono text-[#766B63]">{rc.admission_number}</td>
                          <td className="py-2.5 px-3 text-center font-semibold text-[#4A3325]">
                            {rc.total_marks_obtained} / {rc.total_max_marks}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-[#6F4E37] text-sm">
                            {rc.percentage.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-[#387A54]">{rc.overall_grade}</td>
                          <td className="py-2.5 px-3 text-center font-semibold">{rc.overall_cgpa.toFixed(1)}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#387A54]/15 text-[#387A54]">
                              {rc.promotion_status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${rc.is_published ? "bg-[#387A54]/15 text-[#387A54]" : "bg-[#FAF8F5] text-[#766B63] border border-[#E7DED5]"}`}>
                              {rc.is_published ? "Published" : "Draft"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right space-x-1.5">
                            <button
                              onClick={() => handleViewReportCard(rc.id)}
                              className="px-2 py-1 text-xs rounded border border-[#E7DED5] text-[#4A3325] hover:bg-[#FAF8F5] inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3 text-[#6F4E37]" />
                              View A4
                            </button>
                            <a
                              href={api.getReportCardPdfUrl(rc.id)}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 text-xs rounded border border-[#6F4E37] text-[#6F4E37] hover:bg-[#6F4E37]/10 inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              PDF
                            </a>
                            <button
                              onClick={() => {
                                if (rc.subjects && rc.subjects.length > 0) {
                                  const firstSub = rc.subjects[0];
                                  setCorrectionTarget({
                                    student_id: rc.student_id,
                                    student_name: rc.student_name,
                                    exam_subject_id: dateSheet[0]?.id || 1,
                                    subject_name: firstSub.subject_name,
                                    current_marks: firstSub.marks_obtained || 0,
                                  });
                                  setCorrectionForm({
                                    new_marks_obtained: firstSub.marks_obtained || 0,
                                    reason: "",
                                  });
                                  setShowCorrectionModal(true);
                                }
                              }}
                              className="px-2 py-1 text-xs rounded border border-[#B08968] text-[#B08968] hover:bg-[#FAF8F5] inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              Correction
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: ACADEMIC PERFORMANCE ANALYTICS */}
          {activeTab === "analytics" && (
            <div className="p-5 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <div>
                  <h3 className="font-bold text-sm text-[#4A3325] flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#6F4E37]" />
                    Academic Performance Analytics Dashboard
                  </h3>
                  <p className="text-xs text-[#766B63]">Real database analytics computed from official results records</p>
                </div>
              </div>

              {loadingAnalytics ? (
                <div className="py-12 text-center text-xs text-[#766B63]">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#6F4E37]" />
                  Aggregating academic performance statistics...
                </div>
              ) : !analytics ? (
                <div className="p-8 text-center text-xs text-[#766B63] bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                  No analytics data available for this selection.
                </div>
              ) : (
                <div className="space-y-6">
                  {/* KPI Stat Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    <div className="p-4 rounded-xl border border-[#E7DED5] bg-white">
                      <span className="text-[10px] uppercase font-bold text-[#766B63] block">Eligible</span>
                      <strong className="text-xl font-bold text-[#4A3325]">{analytics.total_eligible_students}</strong>
                    </div>
                    <div className="p-4 rounded-xl border border-[#E7DED5] bg-white">
                      <span className="text-[10px] uppercase font-bold text-[#766B63] block">Appeared</span>
                      <strong className="text-xl font-bold text-[#4A3325]">{analytics.total_appeared_students}</strong>
                    </div>
                    <div className="p-4 rounded-xl border border-[#E7DED5] bg-white">
                      <span className="text-[10px] uppercase font-bold text-[#766B63] block">Passed</span>
                      <strong className="text-xl font-bold text-[#387A54]">{analytics.total_passed_students}</strong>
                    </div>
                    <div className="p-4 rounded-xl border border-[#E7DED5] bg-white">
                      <span className="text-[10px] uppercase font-bold text-[#766B63] block">Failed</span>
                      <strong className="text-xl font-bold text-[#B54747]">{analytics.total_failed_students}</strong>
                    </div>
                    <div className="p-4 rounded-xl border border-[#E7DED5] bg-white">
                      <span className="text-[10px] uppercase font-bold text-[#766B63] block">Pass Rate</span>
                      <strong className="text-xl font-bold text-[#6F4E37]">{analytics.overall_pass_percentage.toFixed(1)}%</strong>
                    </div>
                    <div className="p-4 rounded-xl border border-[#E7DED5] bg-white">
                      <span className="text-[10px] uppercase font-bold text-[#766B63] block">Average Score</span>
                      <strong className="text-xl font-bold text-[#4A3325]">{analytics.overall_average_percentage.toFixed(1)}%</strong>
                    </div>
                  </div>

                  {/* Grade Distribution Bar */}
                  <div className="p-5 rounded-xl border border-[#E7DED5] bg-white shadow-xs">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#4A3325] mb-3">
                      Grade Distribution Breakdown
                    </h4>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {Object.entries(analytics.grade_distribution || {}).map(([grd, count]) => (
                        <div key={grd} className="p-2.5 rounded-lg border border-[#E7DED5] bg-[#FAF8F5] text-center">
                          <span className="text-xs font-bold text-[#6F4E37] block">{grd}</span>
                          <strong className="text-base text-[#4A3325]">{count}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Subject-Wise Performance Table */}
                  <div className="p-5 rounded-xl border border-[#E7DED5] bg-white shadow-xs">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#4A3325] mb-3">
                      Subject-Wise Academic Metrics
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                            <th className="py-2 px-3">Subject</th>
                            <th className="py-2 px-3 text-center">Students</th>
                            <th className="py-2 px-3 text-center">Passed</th>
                            <th className="py-2 px-3 text-center">Failed</th>
                            <th className="py-2 px-3 text-center">Pass %</th>
                            <th className="py-2 px-3 text-center font-bold">Average Marks</th>
                            <th className="py-2 px-3 text-center">Highest</th>
                            <th className="py-2 px-3 text-center">Lowest</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E7DED5]">
                          {analytics.subject_wise_analytics.map((sub) => (
                            <tr key={sub.exam_subject_id} className="hover:bg-[#FAF8F5]/40">
                              <td className="py-2 px-3 font-semibold text-[#4A3325]">
                                {sub.subject_name} <span className="font-mono text-[10px] text-[#766B63]">({sub.subject_code})</span>
                              </td>
                              <td className="py-2 px-3 text-center">{sub.total_students}</td>
                              <td className="py-2 px-3 text-center text-[#387A54] font-semibold">{sub.passed_students}</td>
                              <td className="py-2 px-3 text-center text-[#B54747] font-semibold">{sub.failed_students}</td>
                              <td className="py-2 px-3 text-center font-bold text-[#6F4E37]">{sub.pass_percentage.toFixed(1)}%</td>
                              <td className="py-2 px-3 text-center font-bold text-[#4A3325]">{sub.average_marks.toFixed(1)} / {sub.max_marks}</td>
                              <td className="py-2 px-3 text-center text-[#387A54] font-semibold">{sub.highest_marks}</td>
                              <td className="py-2 px-3 text-center text-[#B54747] font-semibold">{sub.lowest_marks}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Academic Support Watchlist */}
                  <div className="p-5 rounded-xl border border-[#B54747]/20 bg-[#FAF8F5] shadow-xs">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#B54747] mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-[#B54747]" />
                      Students Requiring Academic Intervention / Remedial Support
                    </h4>
                    <p className="text-xs text-[#766B63] mb-3">
                      List of students with aggregate scores below 40% or failing in one or more core subjects
                    </p>
                    {analytics.academic_support_students.length === 0 ? (
                      <p className="text-xs text-[#387A54] font-semibold">No students in this cohort require remedial intervention.</p>
                    ) : (
                      <div className="overflow-x-auto bg-white rounded-lg border border-[#E7DED5]">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-[#FAF8F5] text-[11px] font-semibold text-[#766B63]">
                              <th className="py-2 px-3">Student Name</th>
                              <th className="py-2 px-3">Admission #</th>
                              <th className="py-2 px-3">Class</th>
                              <th className="py-2 px-3 text-center">Score %</th>
                              <th className="py-2 px-3 text-center">Grade</th>
                              <th className="py-2 px-3 text-center">Failed Subjects</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {analytics.academic_support_students.map((st) => (
                              <tr key={st.student_id}>
                                <td className="py-2 px-3 font-semibold text-[#4A3325]">{st.student_name}</td>
                                <td className="py-2 px-3 font-mono text-[#766B63]">{st.admission_number}</td>
                                <td className="py-2 px-3 text-[#766B63]">{st.class_name}</td>
                                <td className="py-2 px-3 text-center font-bold text-[#B54747]">{st.percentage.toFixed(1)}%</td>
                                <td className="py-2 px-3 text-center font-bold text-[#B54747]">{st.overall_grade}</td>
                                <td className="py-2 px-3 text-center font-bold text-[#B54747]">{st.failed_subjects_count}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* MODAL 1: CREATE EXAMINATION */}
        {showCreateExamModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-lg w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <h3 className="font-bold text-base text-[#4A3325]">Create New Examination</h3>
                <button onClick={() => setShowCreateExamModal(false)}>
                  <X className="w-5 h-5 text-[#766B63]" />
                </button>
              </div>

              <form onSubmit={handleCreateExam} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                    Examination Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newExam.name}
                    onChange={(e) => setNewExam({ ...newExam, name: e.target.value })}
                    placeholder="e.g. Annual Assessment 2026-27"
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Exam Type *</label>
                    <select
                      value={newExam.exam_type}
                      onChange={(e) => setNewExam({ ...newExam, exam_type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Unit Test">Unit Test</option>
                      <option value="Monthly Test">Monthly Test</option>
                      <option value="Quarterly">Quarterly Examination</option>
                      <option value="Half-Yearly">Half-Yearly Examination</option>
                      <option value="Midterm">Midterm Examination</option>
                      <option value="Annual">Annual Examination</option>
                      <option value="Practical">Practical Examination</option>
                      <option value="Final">Final Examination</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Start Date *</label>
                    <input
                      type="date"
                      required
                      value={newExam.start_date}
                      onChange={(e) => setNewExam({ ...newExam, start_date: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">End Date *</label>
                    <input
                      type="date"
                      required
                      value={newExam.end_date}
                      onChange={(e) => setNewExam({ ...newExam, end_date: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Marks Deadline</label>
                    <input
                      type="date"
                      value={newExam.marks_submission_deadline}
                      onChange={(e) => setNewExam({ ...newExam, marks_submission_deadline: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={newExam.description}
                    onChange={(e) => setNewExam({ ...newExam, description: e.target.value })}
                    placeholder="Assessment scope, grading guidelines, and circular references"
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCreateExamModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] rounded-lg font-medium text-[#766B63] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Create Examination
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: SCHEDULE SUBJECT WITH LIVE CONFLICT DETECTION */}
        {showScheduleSubjectModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-xl w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <h3 className="font-bold text-base text-[#4A3325]">Schedule Subject Paper & Check Conflicts</h3>
                <button onClick={() => setShowScheduleSubjectModal(false)}>
                  <X className="w-5 h-5 text-[#766B63]" />
                </button>
              </div>

              {conflictWarning && (
                <div className="p-3 bg-[#B54747]/10 border border-[#B54747]/30 rounded-lg text-xs text-[#B54747] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Schedule Conflict Detected:</strong> {conflictWarning}
                  </span>
                </div>
              )}

              <form onSubmit={handleScheduleSubject} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Class *</label>
                    <select
                      value={newSchedule.class_id || selectedClassId}
                      onChange={(e) => setNewSchedule({ ...newSchedule, class_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Subject *</label>
                    <select
                      value={newSchedule.subject_id}
                      onChange={(e) => setNewSchedule({ ...newSchedule, subject_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                      required
                    >
                      <option value="">-- Choose Subject --</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Exam Date *</label>
                    <input
                      type="date"
                      required
                      value={newSchedule.exam_date}
                      onChange={(e) => {
                        setNewSchedule({ ...newSchedule, exam_date: e.target.value });
                      }}
                      onBlur={handleCheckScheduleConflict}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Start Time *</label>
                    <input
                      type="time"
                      required
                      value={newSchedule.start_time}
                      onChange={(e) => setNewSchedule({ ...newSchedule, start_time: e.target.value })}
                      onBlur={handleCheckScheduleConflict}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">End Time *</label>
                    <input
                      type="time"
                      required
                      value={newSchedule.end_time}
                      onChange={(e) => setNewSchedule({ ...newSchedule, end_time: e.target.value })}
                      onBlur={handleCheckScheduleConflict}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 bg-[#FAF8F5] p-3 rounded-lg border border-[#E7DED5]">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#766B63] uppercase mb-1">Theory Max</label>
                    <input
                      type="number"
                      value={newSchedule.max_theory_marks}
                      onChange={(e) => setNewSchedule({ ...newSchedule, max_theory_marks: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-center border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#766B63] uppercase mb-1">Practical Max</label>
                    <input
                      type="number"
                      value={newSchedule.max_practical_marks}
                      onChange={(e) => setNewSchedule({ ...newSchedule, max_practical_marks: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-center border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#766B63] uppercase mb-1">Internal Max</label>
                    <input
                      type="number"
                      value={newSchedule.max_internal_marks}
                      onChange={(e) => setNewSchedule({ ...newSchedule, max_internal_marks: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-center border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#766B63] uppercase mb-1">Pass Marks</label>
                    <input
                      type="number"
                      value={newSchedule.pass_marks}
                      onChange={(e) => setNewSchedule({ ...newSchedule, pass_marks: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-center border border-[#E7DED5] rounded focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Room / Hall</label>
                    <input
                      type="text"
                      value={newSchedule.room_number}
                      onChange={(e) => setNewSchedule({ ...newSchedule, room_number: e.target.value })}
                      onBlur={handleCheckScheduleConflict}
                      placeholder="Examination Hall 1"
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Invigilator</label>
                    <select
                      value={newSchedule.invigilator_id}
                      onChange={(e) => setNewSchedule({ ...newSchedule, invigilator_id: Number(e.target.value) })}
                      onBlur={handleCheckScheduleConflict}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value={0}>-- Assign Invigilator --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.employee_id})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowScheduleSubjectModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] rounded-lg font-medium text-[#766B63] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || checkingConflict}
                    className="px-4 py-2 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Confirm Schedule
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 3: EXAM STATUS TRANSITION & CANCELLATION */}
        {showStatusModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <h3 className="font-bold text-base text-[#4A3325]">Change Examination Status</h3>
                <button onClick={() => setShowStatusModal(false)}>
                  <X className="w-5 h-5 text-[#766B63]" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">Target Status</label>
                  <select
                    value={targetStatus}
                    onChange={(e) => setTargetStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Results Processing">Results Processing</option>
                    <option value="Published">Published (Locks Marks)</option>
                    <option value="Archived">Archived</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                {targetStatus === "Cancelled" && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#B54747] uppercase mb-1">
                      Cancellation Reason * (Audit Logged)
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={cancellationReason}
                      onChange={(e) => setCancellationReason(e.target.value)}
                      placeholder="Specify reason for cancelling this examination session"
                      className="w-full px-3 py-2 border border-[#B54747] rounded-lg focus:outline-none focus:border-[#B54747]"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowStatusModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] rounded-lg font-medium text-[#766B63] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpdateStatus}
                    disabled={submitting}
                    className="px-4 py-2 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Update Status
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 4: RETURN FOR CORRECTION REMARKS */}
        {showReturnModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <h3 className="font-bold text-base text-[#B54747] flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" />
                  Return Marks for Correction
                </h3>
                <button onClick={() => setShowReturnModal(false)}>
                  <X className="w-5 h-5 text-[#766B63]" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <p className="text-[#766B63]">
                  Provide detailed reviewer comments so the assigned teacher can rectify discrepancy in the marks ledger:
                </p>
                <textarea
                  rows={4}
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="e.g. Please re-verify roll numbers 12 and 14 practical marks against attendance sheet."
                  className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#B54747]"
                />

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowReturnModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] rounded-lg font-medium text-[#766B63] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReturnMarks}
                    className="px-4 py-2 bg-[#B54747] text-white hover:bg-[#8F3333] rounded-lg font-semibold"
                  >
                    Confirm Return
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 5: CALCULATE OFFICIAL RESULTS */}
        {showCalculateModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-lg w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <h3 className="font-bold text-base text-[#4A3325] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#6F4E37]" />
                  Execute Backend Result Calculation Engine
                </h3>
                <button onClick={() => setShowCalculateModal(false)}>
                  <X className="w-5 h-5 text-[#766B63]" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <p className="text-[#766B63]">
                  Calculates subject totals, applies CBSE 9-point grading rules, determines class ranks, and attaches institutional remarks:
                </p>

                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                    Standard Teacher Remarks Template
                  </label>
                  <input
                    type="text"
                    value={calculateParams.teacher_remarks}
                    onChange={(e) => setCalculateParams({ ...calculateParams, teacher_remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                    Principal Observation Template
                  </label>
                  <input
                    type="text"
                    value={calculateParams.principal_remarks}
                    onChange={(e) => setCalculateParams({ ...calculateParams, principal_remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCalculateModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] rounded-lg font-medium text-[#766B63] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCalculateResults}
                    disabled={generatingCards}
                    className="px-4 py-2 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    {generatingCards ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Process Results
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 6: RESULT CORRECTION REQUEST */}
        {showCorrectionModal && correctionTarget && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <h3 className="font-bold text-base text-[#4A3325] flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#6F4E37]" />
                  Result Correction Request
                </h3>
                <button onClick={() => setShowCorrectionModal(false)}>
                  <X className="w-5 h-5 text-[#766B63]" />
                </button>
              </div>

              <form onSubmit={handleRequestCorrection} className="space-y-4 text-xs">
                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg">
                  <div className="font-bold text-[#4A3325]">{correctionTarget.student_name}</div>
                  <div className="text-[11px] text-[#766B63]">
                    Subject: {correctionTarget.subject_name} • Current Scored Marks: <strong>{correctionTarget.current_marks}</strong>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                    Rectified Marks Obtained *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={correctionForm.new_marks_obtained}
                    onChange={(e) => setCorrectionForm({ ...correctionForm, new_marks_obtained: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                    Justification / Correction Reason *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={correctionForm.reason}
                    onChange={(e) => setCorrectionForm({ ...correctionForm, reason: e.target.value })}
                    placeholder="Specify re-evaluation, recount discrepancy, or clerical error justification"
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCorrectionModal(false)}
                    className="px-4 py-2 border border-[#E7DED5] rounded-lg font-medium text-[#766B63] hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Submit Correction Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 7: FULL A4 PRINTABLE REPORT CARD PREVIEW */}
        {showReportCardModal && selectedReportCard && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in overflow-y-auto">
            <div className="bg-white rounded-xl border border-[#E7DED5] max-w-3xl w-full p-6 shadow-2xl space-y-6 my-8">
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5]">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#6F4E37]" />
                  <span className="font-bold text-sm text-[#4A3325]">
                    Official Report Card — {selectedReportCard.student_name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={api.getReportCardPdfUrl(selectedReportCard.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 border border-[#6F4E37] text-[#6F4E37] hover:bg-[#6F4E37]/10 rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </a>
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-[#6F4E37] text-white hover:bg-[#4A3325] rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print A4 Record
                  </button>
                  <button onClick={() => setShowReportCardModal(false)}>
                    <X className="w-5 h-5 text-[#766B63]" />
                  </button>
                </div>
              </div>

              {/* Printable A4 CCE Container */}
              <div className="p-6 bg-white border-2 border-[#795548] rounded-xl shadow-xs space-y-5">
                {/* Header Banner */}
                <div className="text-center border-b-2 border-[#795548] pb-4">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#795548] text-white flex items-center justify-center font-bold text-xl shadow-sm mb-1.5">
                    <Building className="w-6 h-6 text-[#FAF8F5]" />
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-[#4E342E] uppercase">
                    Delhi Public International School
                  </h2>
                  <p className="text-xs font-medium text-[#766B63]">
                    Affiliated to CBSE, New Delhi • Affiliation No: 2730124 • School Code: 88021
                  </p>
                  <div className="mt-2 inline-block px-4 py-1 rounded-full bg-[#795548] text-white text-xs font-bold uppercase tracking-wider">
                    Continuous & Comprehensive Evaluation Report Card
                  </div>
                </div>

                {/* Demographics Box */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg bg-[#FAF8F6] border border-[#EFEBE7] text-xs">
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Student Name</span>
                    <strong className="text-[#4E342E] text-sm">{selectedReportCard.student_name}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Admission / ID</span>
                    <span className="font-mono font-bold text-[#795548]">{selectedReportCard.student_code}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Class & Section</span>
                    <strong>{selectedReportCard.class_name} {selectedReportCard.section_name ? `— Sec ${selectedReportCard.section_name}` : ""}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#766B63] uppercase block font-semibold">Roll Number</span>
                    <strong className="font-mono text-[#4E342E]">{selectedReportCard.roll_number || "1"}</strong>
                  </div>
                </div>

                {/* Scholastic Table */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#795548] mb-2">
                    Part 1: Scholastic Performance
                  </h4>
                  <table className="w-full border-collapse border border-[#EFEBE7] text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F6] text-[11px] font-semibold text-[#4E342E]">
                        <th className="border border-[#EFEBE7] py-2 px-3 text-left">Subject Code</th>
                        <th className="border border-[#EFEBE7] py-2 px-3 text-left">Subject Title</th>
                        <th className="border border-[#EFEBE7] py-2 px-3 text-center">Max Marks</th>
                        <th className="border border-[#EFEBE7] py-2 px-3 text-center">Marks Scored</th>
                        <th className="border border-[#EFEBE7] py-2 px-3 text-center">Grade</th>
                        <th className="border border-[#EFEBE7] py-2 px-3 text-center">Grade Point</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedReportCard.subjects.map((sub, idx) => (
                        <tr key={idx} className="hover:bg-[#FAF8F6]/40">
                          <td className="border border-[#EFEBE7] py-2 px-3 font-mono font-medium text-[#766B63]">{sub.subject_code}</td>
                          <td className="border border-[#EFEBE7] py-2 px-3 font-semibold text-[#29231F]">{sub.subject_name}</td>
                          <td className="border border-[#EFEBE7] py-2 px-3 text-center">{sub.max_marks}</td>
                          <td className="border border-[#EFEBE7] py-2 px-3 text-center font-bold text-[#4E342E]">
                            {sub.is_absent ? <span className="text-[#B54747]">AB</span> : sub.marks_obtained}
                          </td>
                          <td className="border border-[#EFEBE7] py-2 px-3 text-center font-bold text-[#795548]">{sub.grade}</td>
                          <td className="border border-[#EFEBE7] py-2 px-3 text-center font-semibold">{sub.grade_point.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#FAF8F6] font-bold text-xs text-[#4E342E]">
                        <td colSpan={2} className="border border-[#EFEBE7] py-2 px-3 text-right">Grand Total & Summary</td>
                        <td className="border border-[#EFEBE7] py-2 px-3 text-center">{selectedReportCard.total_max_marks}</td>
                        <td className="border border-[#EFEBE7] py-2 px-3 text-center text-[#795548] text-sm">{selectedReportCard.total_marks_obtained}</td>
                        <td className="border border-[#EFEBE7] py-2 px-3 text-center text-[#795548] text-sm">{selectedReportCard.overall_grade}</td>
                        <td className="border border-[#EFEBE7] py-2 px-3 text-center text-sm">{selectedReportCard.overall_cgpa.toFixed(1)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Aggregate Summary */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg border border-[#EFEBE7] bg-[#FAF8F6]">
                    <span className="text-[10px] uppercase font-bold text-[#766B63] block">Aggregate Percentage</span>
                    <strong className="text-xl font-bold text-[#795548]">{selectedReportCard.percentage.toFixed(1)}%</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-[#EFEBE7] bg-[#FAF8F6]">
                    <span className="text-[10px] uppercase font-bold text-[#766B63] block">Class Rank</span>
                    <strong className="text-xl font-bold text-[#4E342E]">#{selectedReportCard.class_rank || "1"}</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-[#EFEBE7] bg-[#FAF8F6]">
                    <span className="text-[10px] uppercase font-bold text-[#766B63] block">Promotion Status</span>
                    <strong className="text-xl font-bold text-[#387A54]">{selectedReportCard.promotion_status}</strong>
                  </div>
                </div>

                {/* Remarks & Signatures */}
                <div className="p-3.5 rounded-lg border border-[#EFEBE7] bg-[#FAF8F6] space-y-2 text-xs">
                  <div>
                    <strong className="text-[#4E342E] block font-semibold mb-0.5">Teacher's Observations:</strong>
                    <p className="text-[#766B63] italic">"{selectedReportCard.teacher_remarks || "Exemplary academic determination."}"</p>
                  </div>
                  <div>
                    <strong className="text-[#4E342E] block font-semibold mb-0.5">Principal's Remarks:</strong>
                    <p className="text-[#766B63] italic">"{selectedReportCard.principal_remarks || "Outstanding performance. Promoted with honors."}"</p>
                  </div>
                </div>

                <div className="pt-6 flex items-center justify-between text-xs text-[#766B63] border-t border-[#EFEBE7]">
                  <div className="text-center">
                    <div className="h-8"></div>
                    <div className="border-t border-[#766B63] pt-1 w-32 font-semibold text-[#4E342E]">Class Teacher</div>
                  </div>
                  <div className="text-center">
                    <div className="w-14 h-14 rounded-full border border-[#795548]/30 flex items-center justify-center text-[10px] text-[#795548] font-bold mx-auto mb-1">
                      SEAL
                    </div>
                    <span className="text-[10px]">Institution Seal</span>
                  </div>
                  <div className="text-center">
                    <div className="h-8"></div>
                    <div className="border-t border-[#766B63] pt-1 w-32 font-semibold text-[#4E342E]">Principal / Head</div>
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
