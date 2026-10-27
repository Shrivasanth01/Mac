"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ClassItem,
  SectionItem,
  StudentAttendanceSheetData,
  StudentAttendanceSheetItem,
  AttendanceAlertRecord,
  AttendanceAnalyticsData,
  StudentAttendanceDetailItem,
} from "@/lib/api";
import {
  CheckSquare,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Clock,
  UserCheck,
  UserX,
  PhoneCall,
  Save,
  Lock,
  Unlock,
  History,
  TrendingUp,
  ShieldAlert,
  FileText,
  Filter,
  Check,
  Search,
  Sparkles,
  Award,
  ChevronRight,
  Info
} from "lucide-react";

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  // Active Tab: "daily" | "analytics" | "alerts" | "reports"
  const [activeTab, setActiveTab] = useState<"daily" | "analytics" | "alerts" | "reports">("daily");

  // Sheet state
  const [sheet, setSheet] = useState<StudentAttendanceSheetData | null>(null);
  const [records, setRecords] = useState<StudentAttendanceSheetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Messages
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Analytics state
  const [analytics, setAnalytics] = useState<AttendanceAnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Alerts state
  const [alerts, setAlerts] = useState<AttendanceAlertRecord[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<AttendanceAlertRecord | null>(null);
  const [showAlertModal, setShowAlertModal] = useState<"ack" | "resolve" | null>(null);
  const [alertNote, setAlertNote] = useState("");

  // Correction Modal state
  const [correctionStudent, setCorrectionStudent] = useState<StudentAttendanceSheetItem | null>(null);
  const [correctionNewStatus, setCorrectionNewStatus] = useState("Present");
  const [correctionReason, setCorrectionReason] = useState("");
  const [correctionLoading, setCorrectionLoading] = useState(false);
  const [correctionHistory, setCorrectionHistory] = useState<any[]>([]);

  // Finalize / Reopen Dialogs
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [finalizeNotes, setFinalizeNotes] = useState("");
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Reports state
  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return d.toISOString().split("T")[0];
  });
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Initialize
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const clsList = await api.getClasses();
        setClasses(clsList);

        let targetCls = clsList.find((c) => c.name.includes("Class 10")) || clsList[0];
        let targetSec = targetCls?.sections?.[0];

        if (targetCls && targetSec) {
          setSelectedClassId(targetCls.id);
          setSelectedSectionId(targetSec.id);
          await loadAttendance(targetCls.id, targetSec.id, selectedDate);
        }
      } catch (err: any) {
        console.error("Failed to initialize attendance:", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // When switching tabs, load appropriate data
  useEffect(() => {
    if (activeTab === "analytics") {
      loadAnalytics();
    } else if (activeTab === "alerts") {
      loadAlerts();
    } else if (activeTab === "reports") {
      loadReports();
    }
  }, [activeTab, selectedClassId, selectedSectionId, selectedDate]);

  const loadAttendance = async (classId: number, sectionId: number, dateStr: string) => {
    try {
      setLoading(true);
      const data = await api.getStudentAttendanceSheet(classId, sectionId, dateStr);
      setSheet(data);
      setRecords(data.records || []);
    } catch (err: any) {
      console.error("Failed to load attendance sheet:", err);
      setErrorMsg(err.message || "Failed to load attendance records");
    } finally {
      setLoading(false);
    }
  };

  const loadAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      const data = await api.getAttendanceAnalytics({
        class_id: selectedClassId || undefined,
        section_id: selectedSectionId || undefined,
        target_date: selectedDate,
      });
      setAnalytics(data);
    } catch (err: any) {
      console.error("Failed to load analytics:", err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const loadAlerts = async () => {
    try {
      setAlertsLoading(true);
      const data = await api.getAttendanceAlerts({ class_id: selectedClassId || undefined });
      setAlerts(data || []);
    } catch (err: any) {
      console.error("Failed to load alerts:", err);
    } finally {
      setAlertsLoading(false);
    }
  };

  const loadReports = async () => {
    try {
      setReportLoading(true);
      const res = await api.getAttendanceReports({
        start_date: reportStartDate,
        end_date: reportEndDate,
        class_id: selectedClassId || undefined,
        section_id: selectedSectionId || undefined,
      });
      setReportData(res);
    } catch (err: any) {
      console.error("Failed to load attendance reports:", err);
    } finally {
      setReportLoading(false);
    }
  };

  const handleClassChange = (classId: number) => {
    setSelectedClassId(classId);
    const cls = classes.find((c) => c.id === classId);
    if (cls && cls.sections.length > 0) {
      const secId = cls.sections[0].id;
      setSelectedSectionId(secId);
      loadAttendance(classId, secId, selectedDate);
    }
  };

  const handleSectionChange = (sectionId: number) => {
    setSelectedSectionId(sectionId);
    if (selectedClassId) {
      loadAttendance(selectedClassId, sectionId, selectedDate);
    }
  };

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    if (selectedClassId && selectedSectionId) {
      loadAttendance(selectedClassId, selectedSectionId, newDate);
    }
  };

  const handleStatusChange = (studentId: number, status: string) => {
    if (sheet?.is_finalized) {
      setErrorMsg("This attendance sheet has been finalized and locked. Please reopen with authorization to make edits.");
      return;
    }
    setRecords((prev) =>
      prev.map((r) => (r.student_id === studentId ? { ...r, status } : r))
    );
  };

  const handleRemarksChange = (studentId: number, remarks: string) => {
    if (sheet?.is_finalized) return;
    setRecords((prev) =>
      prev.map((r) => (r.student_id === studentId ? { ...r, remarks } : r))
    );
  };

  const handleMarkAll = (status: string) => {
    if (sheet?.is_finalized) {
      setErrorMsg("This sheet is finalized. Reopen to edit.");
      return;
    }
    setRecords((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSaveAttendance = async () => {
    if (!selectedClassId || !selectedSectionId) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await api.saveBulkStudentAttendance({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        date: selectedDate,
        records: records.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          remarks: r.remarks || undefined,
        })),
      });

      setSuccessMsg(`Attendance successfully recorded for ${records.length} students on ${selectedDate}.`);
      await loadAttendance(selectedClassId, selectedSectionId, selectedDate);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!selectedClassId || !selectedSectionId) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      await api.finalizeAttendance({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        date: selectedDate,
        notes: finalizeNotes || undefined,
      });
      setSuccessMsg(`Attendance for ${selectedDate} has been finalized and locked.`);
      setShowFinalizeModal(false);
      await loadAttendance(selectedClassId, selectedSectionId, selectedDate);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to finalize attendance");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopen = async () => {
    if (!selectedClassId || !selectedSectionId || !reopenReason.trim()) {
      setErrorMsg("A justification reason is required to reopen finalized attendance.");
      return;
    }
    setActionLoading(true);
    setErrorMsg(null);
    try {
      await api.reopenAttendance({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        date: selectedDate,
        reason: reopenReason,
      });
      setSuccessMsg(`Attendance for ${selectedDate} has been reopened with audit log.`);
      setShowReopenModal(false);
      setReopenReason("");
      await loadAttendance(selectedClassId, selectedSectionId, selectedDate);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to reopen attendance");
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenCorrection = async (student: StudentAttendanceSheetItem) => {
    setCorrectionStudent(student);
    setCorrectionNewStatus(student.status);
    setCorrectionReason("");
    setCorrectionHistory([]);
    if (student.attendance_id) {
      try {
        const detail = await api.getAttendanceDetail(student.attendance_id);
        setCorrectionHistory(detail.corrections || []);
      } catch (e) {
        console.error("Could not fetch correction history", e);
      }
    }
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionStudent?.attendance_id) {
      setErrorMsg("Record must be saved before recording an audited correction.");
      return;
    }
    if (!correctionReason.trim()) {
      setErrorMsg("A mandatory reason must be provided for correcting attendance.");
      return;
    }
    setCorrectionLoading(true);
    try {
      await api.recordAttendanceCorrection(correctionStudent.attendance_id, {
        new_status: correctionNewStatus,
        reason: correctionReason,
      });
      setSuccessMsg(`Attendance correction recorded for ${correctionStudent.full_name} (${correctionStudent.status} -> ${correctionNewStatus}).`);
      setCorrectionStudent(null);
      await loadAttendance(selectedClassId, selectedSectionId, selectedDate);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to record correction");
    } finally {
      setCorrectionLoading(false);
    }
  };

  const handleAcknowledgeAlert = async () => {
    if (!selectedAlert) return;
    setActionLoading(true);
    try {
      await api.acknowledgeAttendanceAlert(selectedAlert.id, { notes: alertNote || undefined });
      setSuccessMsg(`Alert for ${selectedAlert.student_name} acknowledged.`);
      setShowAlertModal(null);
      setSelectedAlert(null);
      setAlertNote("");
      loadAlerts();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to acknowledge alert");
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveAlert = async () => {
    if (!selectedAlert || !alertNote.trim()) {
      setErrorMsg("Resolution notes are required.");
      return;
    }
    setActionLoading(true);
    try {
      await api.resolveAttendanceAlert(selectedAlert.id, { resolution_notes: alertNote });
      setSuccessMsg(`Alert for ${selectedAlert.student_name} resolved.`);
      setShowAlertModal(null);
      setSelectedAlert(null);
      setAlertNote("");
      loadAlerts();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to resolve alert");
    } finally {
      setActionLoading(false);
    }
  };

  // Status counts
  const presentCount = records.filter((r) => r.status === "Present").length;
  const absentCount = records.filter((r) => r.status === "Absent").length;
  const lateCount = records.filter((r) => r.status === "Late").length;
  const excusedCount = records.filter((r) => r.status === "Excused" || r.status === "Leave").length;
  const halfDayCount = records.filter((r) => r.status === "Half Day").length;
  const totalCount = records.length;
  const calculatedPercentage =
    totalCount > 0 ? Math.round(((presentCount + 0.5 * halfDayCount) / totalCount) * 1000) / 10 : 100;

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentSection = currentClass?.sections.find((s) => s.id === selectedSectionId);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#766B63] mb-1">
              <span>Home</span>
              <span>/</span>
              <span>Academics</span>
              <span>/</span>
              <span className="text-[#6F4E37] font-semibold">Attendance Module</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Student Attendance & Alerts</h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Daily registers, transactional bulk marking, correction audit trails, and repeated-absence escalation
            </p>
          </div>

          <div className="flex items-center gap-3">
            {sheet?.is_finalized ? (
              <button
                onClick={() => setShowReopenModal(true)}
                className="px-4 py-2 border border-[#B7791F] text-[#B7791F] hover:bg-[#B7791F]/10 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors"
              >
                <Unlock className="w-4 h-4" />
                Reopen Finalized Sheet
              </button>
            ) : (
              <button
                onClick={() => setShowFinalizeModal(true)}
                disabled={records.length === 0}
                className="px-4 py-2 border border-[#387A54] text-[#387A54] hover:bg-[#387A54]/10 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                Finalize Attendance
              </button>
            )}

            <button
              onClick={handleSaveAttendance}
              disabled={saving || records.length === 0 || sheet?.is_finalized}
              className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Attendance Sheet
            </button>
          </div>
        </div>

        {/* Global Notifications */}
        {successMsg && (
          <div className="p-3.5 bg-[#387A54]/10 border border-[#387A54]/25 rounded-lg flex items-center justify-between text-xs text-[#387A54] animate-in fade-in">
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
          <div className="p-3.5 bg-[#B54747]/10 border border-[#B54747]/25 rounded-lg flex items-center justify-between text-xs text-[#B54747] animate-in fade-in">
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
        <div className="flex border-b border-[#E7DED5] gap-2">
          <button
            onClick={() => setActiveTab("daily")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "daily"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            Daily Register
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "analytics"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Attendance Analytics
          </button>
          <button
            onClick={() => setActiveTab("alerts")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "alerts"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-[#B54747]" />
            Absence Escalation Alerts
            {alerts.length > 0 && (
              <span className="px-1.5 py-0.2 bg-[#B54747] text-white rounded-full text-[10px]">
                {alerts.filter((a) => a.status === "Pending").length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "reports"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <FileText className="w-4 h-4" />
            Date-Range Reports
          </button>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: DAILY REGISTER */}
        {/* ============================================================== */}
        {activeTab === "daily" && (
          <div className="space-y-5">
            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#766B63]">Class:</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => handleClassChange(Number(e.target.value))}
                    className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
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
                    className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    {currentClass?.sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        Section {s.name} ({s.room_number || "Room"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#766B63]">Date:</span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                {sheet?.is_finalized ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/30 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    Finalized
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/30 flex items-center gap-1.5">
                    <Unlock className="w-3.5 h-3.5" />
                    Draft / Open
                  </span>
                )}
              </div>

              {!sheet?.is_finalized && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#766B63]">Quick Actions:</span>
                  <button
                    onClick={() => handleMarkAll("Present")}
                    className="px-3 py-1 text-xs font-semibold bg-[#387A54]/10 text-[#387A54] hover:bg-[#387A54]/20 border border-[#387A54]/30 rounded-md transition-colors"
                  >
                    Mark All Present
                  </button>
                  <button
                    onClick={() => handleMarkAll("Absent")}
                    className="px-3 py-1 text-xs font-semibold bg-[#B54747]/10 text-[#B54747] hover:bg-[#B54747]/20 border border-[#B54747]/30 rounded-md transition-colors"
                  >
                    Mark All Absent
                  </button>
                </div>
              )}
            </div>

            {/* Metrics Counter Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white p-3.5 rounded-xl border border-[#E7DED5] shadow-2xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#766B63]">Enrolled</p>
                <p className="text-2xl font-bold text-[#4A3325] mt-0.5">{totalCount}</p>
                <p className="text-[10px] text-[#766B63]">Active in section</p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-[#387A54]/20 shadow-2xs bg-[#387A54]/5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#387A54]">Present</p>
                  <UserCheck className="w-4 h-4 text-[#387A54]" />
                </div>
                <p className="text-2xl font-bold text-[#387A54] mt-0.5">{presentCount}</p>
                <p className="text-[10px] text-[#387A54]">Full day present</p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-[#B54747]/20 shadow-2xs bg-[#B54747]/5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B54747]">Absent</p>
                  <UserX className="w-4 h-4 text-[#B54747]" />
                </div>
                <p className="text-2xl font-bold text-[#B54747] mt-0.5">{absentCount}</p>
                <p className="text-[10px] text-[#B54747]">Unexcused absence</p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-[#B7791F]/20 shadow-2xs bg-[#B7791F]/5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B7791F]">Late</p>
                  <Clock className="w-4 h-4 text-[#B7791F]" />
                </div>
                <p className="text-2xl font-bold text-[#B7791F] mt-0.5">{lateCount}</p>
                <p className="text-[10px] text-[#B7791F]">Tardy arrival</p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-[#567A9B]/20 shadow-2xs bg-[#567A9B]/5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#567A9B]">Excused</p>
                  <Calendar className="w-4 h-4 text-[#567A9B]" />
                </div>
                <p className="text-2xl font-bold text-[#567A9B] mt-0.5">{excusedCount}</p>
                <p className="text-[10px] text-[#567A9B]">Approved leave</p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-[#795548]/20 shadow-2xs bg-[#795548]/5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#795548]">Half Day</p>
                  <Clock className="w-4 h-4 text-[#795548]" />
                </div>
                <p className="text-2xl font-bold text-[#795548] mt-0.5">{halfDayCount}</p>
                <p className="text-[10px] text-[#795548]">Weight: 0.5</p>
              </div>
            </div>

            {/* Attendance Roster Table */}
            <div className="bg-white rounded-xl border border-[#E7DED5] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#E7DED5] flex items-center justify-between bg-[#FAF8F5]">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#6F4E37]" />
                  <h2 className="text-sm font-bold text-[#4A3325]">
                    {currentClass?.name || "Class"} — Section {currentSection?.name || "A"} Register ({selectedDate})
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-[#766B63]">Daily Rate:</span>
                  <span
                    className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                      calculatedPercentage >= 75
                        ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/30"
                        : "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/30"
                    }`}
                  >
                    {calculatedPercentage}%
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5]/80 text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4 w-14 text-center">Roll</th>
                      <th className="py-3 px-4">Student Details</th>
                      <th className="py-3 px-4 text-center">Mark Status</th>
                      <th className="py-3 px-4">Remarks</th>
                      <th className="py-3 px-4 text-center w-28">Audited Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-xs">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-[#766B63]">
                          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                          Loading class roster...
                        </td>
                      </tr>
                    ) : records.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-[#766B63]">
                          No active students found in this section.
                        </td>
                      </tr>
                    ) : (
                      records.map((student) => (
                        <tr key={student.student_id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                          <td className="py-3 px-4 text-center font-mono font-bold text-[#6F4E37]">
                            <span className="w-7 h-7 rounded-full bg-[#FAF8F5] border border-[#E7DED5] inline-flex items-center justify-center">
                              {student.roll_number || "-"}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-semibold text-sm text-[#29231F]">{student.full_name}</div>
                            <div className="font-mono text-[11px] text-[#766B63]">{student.student_code}</div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              {(["Present", "Absent", "Late", "Excused", "Half Day"] as const).map((st) => {
                                const isSelected = student.status === st;
                                let baseStyle = "border px-2 py-1 rounded-md text-[11px] font-semibold transition-all ";

                                if (st === "Present") {
                                  baseStyle += isSelected
                                    ? "bg-[#387A54] text-white border-[#387A54] shadow-xs"
                                    : "text-[#387A54] border-[#387A54]/30 hover:bg-[#387A54]/10 bg-white";
                                } else if (st === "Absent") {
                                  baseStyle += isSelected
                                    ? "bg-[#B54747] text-white border-[#B54747] shadow-xs"
                                    : "text-[#B54747] border-[#B54747]/30 hover:bg-[#B54747]/10 bg-white";
                                } else if (st === "Late") {
                                  baseStyle += isSelected
                                    ? "bg-[#B7791F] text-white border-[#B7791F] shadow-xs"
                                    : "text-[#B7791F] border-[#B7791F]/30 hover:bg-[#B7791F]/10 bg-white";
                                } else if (st === "Excused") {
                                  baseStyle += isSelected
                                    ? "bg-[#567A9B] text-white border-[#567A9B] shadow-xs"
                                    : "text-[#567A9B] border-[#567A9B]/30 hover:bg-[#567A9B]/10 bg-white";
                                } else if (st === "Half Day") {
                                  baseStyle += isSelected
                                    ? "bg-[#795548] text-white border-[#795548] shadow-xs"
                                    : "text-[#795548] border-[#795548]/30 hover:bg-[#795548]/10 bg-white";
                                }

                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={sheet?.is_finalized}
                                    onClick={() => handleStatusChange(student.student_id, st)}
                                    className={baseStyle}
                                  >
                                    {st}
                                  </button>
                                );
                              })}
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <input
                              type="text"
                              disabled={sheet?.is_finalized}
                              placeholder="Notes (e.g. sick note, parent called)"
                              value={student.remarks || ""}
                              onChange={(e) => handleRemarksChange(student.student_id, e.target.value)}
                              className="w-full px-3 py-1.5 bg-[#FAF8F5]/80 border border-[#E7DED5] rounded-md text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37] focus:bg-white disabled:opacity-60"
                            />
                          </td>

                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenCorrection(student)}
                              className="px-2.5 py-1 text-[11px] font-medium border border-[#E7DED5] text-[#6F4E37] hover:bg-[#FAF8F5] rounded-md inline-flex items-center gap-1 shadow-2xs"
                            >
                              <History className="w-3 h-3" />
                              Audit Log
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: ATTENDANCE ANALYTICS */}
        {/* ============================================================== */}
        {activeTab === "analytics" && (
          <div className="space-y-5">
            {/* Formula Explanation Card */}
            <div className="bg-[#FAF8F5] border border-[#E7DED5] rounded-xl p-4 flex items-start gap-3">
              <Info className="w-5 h-5 text-[#6F4E37] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#4A3325]">Standard Attendance Calculation Policy</h4>
                <p className="text-xs text-[#766B63] mt-0.5">
                  Attendance Percentage ={" "}
                  <code className="bg-white px-2 py-0.5 rounded border border-[#E7DED5] font-mono text-[11px] text-[#6F4E37]">
                    ((Present + 0.5 × Half Day) / Total Enrolled Students) × 100
                  </code>
                  . Excused medical absences are tracked separately in the academic register.
                </p>
              </div>
            </div>

            {/* Analytics Big Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between text-[#766B63]">
                  <span className="text-xs font-semibold uppercase">Total Enrolled</span>
                  <Users className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#4A3325] mt-2">
                  {analytics?.total_enrolled || totalCount}
                </div>
                <p className="text-xs text-[#766B63] mt-1">Across monitored active sections</p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-[#387A54]/20 shadow-xs bg-[#387A54]/5">
                <div className="flex items-center justify-between text-[#387A54]">
                  <span className="text-xs font-semibold uppercase">Overall Attendance</span>
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#387A54] mt-2">
                  {analytics?.overall_percentage !== undefined ? analytics.overall_percentage : calculatedPercentage}%
                </div>
                <p className="text-xs text-[#387A54] mt-1">School compliance target: 80%</p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-[#B54747]/20 shadow-xs bg-[#B54747]/5">
                <div className="flex items-center justify-between text-[#B54747]">
                  <span className="text-xs font-semibold uppercase">Absences Recorded</span>
                  <UserX className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#B54747] mt-2">
                  {analytics?.absent_today !== undefined ? analytics.absent_today : absentCount}
                </div>
                <p className="text-xs text-[#B54747] mt-1">Unexcused absences today</p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-[#B7791F]/20 shadow-xs bg-[#B7791F]/5">
                <div className="flex items-center justify-between text-[#B7791F]">
                  <span className="text-xs font-semibold uppercase">Late Arrivals</span>
                  <Clock className="w-4 h-4" />
                </div>
                <div className="text-3xl font-bold text-[#B7791F] mt-2">
                  {analytics?.late_today !== undefined ? analytics.late_today : lateCount}
                </div>
                <p className="text-xs text-[#B7791F] mt-1">Recorded after gate closure</p>
              </div>
            </div>

            {/* Class-wise Breakdown Table */}
            <div className="bg-white rounded-xl border border-[#E7DED5] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#E7DED5] bg-[#FAF8F5] flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#4A3325]">Class-Wise Attendance Metrics</h3>
                <span className="text-xs text-[#766B63]">Date: {selectedDate}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5]/80 text-[#766B63] font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Class Level</th>
                      <th className="py-3 px-4 text-center">Enrolled</th>
                      <th className="py-3 px-4 text-center">Present</th>
                      <th className="py-3 px-4 text-center">Absent</th>
                      <th className="py-3 px-4 text-center">Late</th>
                      <th className="py-3 px-4">Attendance Rate</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]">
                    {analytics?.class_breakdown && analytics.class_breakdown.length > 0 ? (
                      analytics.class_breakdown.map((row) => (
                        <tr key={row.class_id} className="hover:bg-[#FAF8F5]/50">
                          <td className="py-3 px-4 font-bold text-[#4A3325]">{row.class_name}</td>
                          <td className="py-3 px-4 text-center">{row.total_students}</td>
                          <td className="py-3 px-4 text-center text-[#387A54] font-semibold">{row.present_count}</td>
                          <td className="py-3 px-4 text-center text-[#B54747] font-semibold">{row.absent_count}</td>
                          <td className="py-3 px-4 text-center text-[#B7791F] font-semibold">{row.late_count}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-full bg-[#E7DED5] h-2 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${
                                    row.attendance_percentage >= 80 ? "bg-[#387A54]" : "bg-[#B54747]"
                                  }`}
                                  style={{ width: `${Math.min(row.attendance_percentage, 100)}%` }}
                                />
                              </div>
                              <span className="font-semibold text-xs min-w-[40px]">{row.attendance_percentage}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                row.attendance_percentage >= 80
                                  ? "bg-[#387A54]/10 text-[#387A54]"
                                  : "bg-[#B54747]/10 text-[#B54747]"
                              }`}
                            >
                              {row.attendance_percentage >= 80 ? "Compliant" : "Deficit"}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#766B63]">
                          No class attendance records found for this date.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: ABSENCE ESCALATION ALERTS */}
        {/* ============================================================== */}
        {activeTab === "alerts" && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#4A3325]">Repeated Absence Alerts</h3>
                <p className="text-xs text-[#766B63] mt-0.5">
                  Students meeting the consecutive absence threshold (3+ consecutive absent marks).
                </p>
              </div>
              <button
                onClick={loadAlerts}
                className="px-3 py-1.5 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#6F4E37] hover:bg-[#FAF8F5]"
              >
                Refresh Alerts
              </button>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E7DED5] bg-[#FAF8F5]/80 text-[#766B63] font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class / Section</th>
                      <th className="py-3 px-4 text-center">Consecutive Absences</th>
                      <th className="py-3 px-4 text-center">Last Absence Date</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]">
                    {alertsLoading ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-[#766B63]">
                          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                          Checking absence thresholds...
                        </td>
                      </tr>
                    ) : alerts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-[#766B63]">
                          <CheckCircle2 className="w-8 h-8 text-[#387A54] mx-auto mb-2" />
                          <p className="font-semibold text-sm text-[#4A3325]">No Consecutive Absence Alerts</p>
                          <p className="text-xs mt-0.5">All active students are within normal attendance thresholds.</p>
                        </td>
                      </tr>
                    ) : (
                      alerts.map((al) => (
                        <tr key={al.id} className="hover:bg-[#FAF8F5]/50">
                          <td className="py-3 px-4 font-bold text-[#4A3325]">
                            {al.student_name}
                            <span className="block font-mono text-[11px] text-[#766B63] font-normal">
                              Code #{al.student_id}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#766B63] font-medium">
                            {al.class_name || "Class"} {al.section_name ? `— Sec ${al.section_name}` : ""}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#B54747] text-white">
                              {al.consecutive_absences} Days
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono text-xs text-[#29231F]">
                            {al.last_attendance_date || "-"}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                al.status === "Resolved"
                                  ? "bg-[#387A54]/10 text-[#387A54]"
                                  : al.status === "Acknowledged"
                                  ? "bg-[#B7791F]/10 text-[#B7791F]"
                                  : "bg-[#B54747]/10 text-[#B54747]"
                              }`}
                            >
                              {al.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {al.status === "Pending" && (
                                <button
                                  onClick={() => {
                                    setSelectedAlert(al);
                                    setShowAlertModal("ack");
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-semibold border border-[#B7791F] text-[#B7791F] hover:bg-[#B7791F]/10 rounded-md"
                                >
                                  Acknowledge
                                </button>
                              )}
                              {al.status !== "Resolved" && (
                                <button
                                  onClick={() => {
                                    setSelectedAlert(al);
                                    setShowAlertModal("resolve");
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-[#387A54] hover:bg-[#2C6243] text-white rounded-md"
                                >
                                  Resolve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: DATE RANGE REPORTS */}
        {/* ============================================================== */}
        {activeTab === "reports" && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#766B63]">From Date:</span>
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                    className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#766B63]">To Date:</span>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                    className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F]"
                  />
                </div>
              </div>

              <button
                onClick={loadReports}
                disabled={reportLoading}
                className="px-4 py-2 bg-[#6F4E37] text-white rounded-lg text-xs font-semibold flex items-center gap-2 hover:bg-[#4A3325]"
              >
                {reportLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Filter className="w-3.5 h-3.5" />}
                Generate Report
              </button>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] shadow-xs p-5">
              <h3 className="font-bold text-sm text-[#4A3325] mb-2">Attendance Summary Report</h3>
              <p className="text-xs text-[#766B63]">
                Period: {reportStartDate} through {reportEndDate}
              </p>

              {reportData && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                    <div className="text-[11px] text-[#766B63] font-semibold">Total Records Evaluated</div>
                    <div className="text-xl font-bold text-[#4A3325] mt-1">{reportData.total_records || 0}</div>
                  </div>
                  <div className="p-3 bg-[#387A54]/10 rounded-lg border border-[#387A54]/20">
                    <div className="text-[11px] text-[#387A54] font-semibold">Average Attendance Rate</div>
                    <div className="text-xl font-bold text-[#387A54] mt-1">
                      {reportData.average_percentage || 0}%
                    </div>
                  </div>
                  <div className="p-3 bg-[#B54747]/10 rounded-lg border border-[#B54747]/20">
                    <div className="text-[11px] text-[#B54747] font-semibold">Total Absences</div>
                    <div className="text-xl font-bold text-[#B54747] mt-1">{reportData.total_absent || 0}</div>
                  </div>
                  <div className="p-3 bg-[#B7791F]/10 rounded-lg border border-[#B7791F]/20">
                    <div className="text-[11px] text-[#B7791F] font-semibold">Total Tardy / Late</div>
                    <div className="text-xl font-bold text-[#B7791F] mt-1">{reportData.total_late || 0}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* CORRECTION / AUDIT LOG MODAL */}
        {/* ============================================================== */}
        {correctionStudent && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <History className="w-5 h-5 text-[#6F4E37]" />
                  <div>
                    <h3 className="font-bold text-sm">Attendance Correction & Audit Trail</h3>
                    <p className="text-xs text-[#766B63]">{correctionStudent.full_name} ({correctionStudent.student_code})</p>
                  </div>
                </div>
                <button onClick={() => setCorrectionStudent(null)} className="p-1 text-[#766B63] hover:text-[#29231F]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitCorrection} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#766B63] mb-1">Current Status</label>
                    <input
                      type="text"
                      disabled
                      value={correctionStudent.status}
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#4A3325]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3325] mb-1">New Audited Status *</label>
                    <select
                      value={correctionNewStatus}
                      onChange={(e) => setCorrectionNewStatus(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                    >
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Late">Late</option>
                      <option value="Excused">Excused</option>
                      <option value="Half Day">Half Day</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                    Reason for Correction *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Provide justification (e.g. medical certificate verified by principal, system mis-click)"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                  <p className="text-[11px] text-[#766B63] mt-1">
                    Every modification is permanently saved to the immutable compliance audit history.
                  </p>
                </div>

                {/* Audit History List */}
                {correctionHistory.length > 0 && (
                  <div className="border border-[#E7DED5] rounded-lg p-3 bg-[#FAF8F5]">
                    <h4 className="text-xs font-bold text-[#4A3325] mb-2 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#6F4E37]" />
                      Previous Correction History
                    </h4>
                    <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                      {correctionHistory.map((h, idx) => (
                        <div key={idx} className="text-[11px] bg-white p-2 rounded border border-[#E7DED5]">
                          <div className="flex items-center justify-between font-semibold text-[#29231F]">
                            <span>
                              {h.previous_status} → {h.new_status}
                            </span>
                            <span className="text-[#766B63] font-normal">{h.created_at ? new Date(h.created_at).toLocaleString() : ""}</span>
                          </div>
                          <p className="text-[#766B63] mt-0.5 italic">"{h.reason}"</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setCorrectionStudent(null)}
                    className="px-4 py-2 border border-[#E7DED5] text-[#766B63] rounded-lg text-xs font-semibold hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={correctionLoading}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-xs font-semibold flex items-center gap-2"
                  >
                    {correctionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Audited Correction
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* FINALIZE MODAL */}
        {/* ============================================================== */}
        {showFinalizeModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full border border-[#E7DED5] shadow-2xl p-5 space-y-4">
              <div className="flex items-center gap-3 text-[#387A54]">
                <Lock className="w-6 h-6" />
                <div>
                  <h3 className="font-bold text-base text-[#4A3325]">Finalize Daily Register</h3>
                  <p className="text-xs text-[#766B63]">Class: {currentClass?.name} ({selectedDate})</p>
                </div>
              </div>
              <p className="text-xs text-[#766B63]">
                Finalizing locks the attendance sheet from regular edits. Only authorized personnel can reopen or record audited corrections after finalization.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#4A3325] mb-1">Optional Sign-Off Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Verified with bus coordinator"
                  value={finalizeNotes}
                  onChange={(e) => setFinalizeNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                <button
                  type="button"
                  onClick={() => setShowFinalizeModal(false)}
                  className="px-4 py-2 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#766B63]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleFinalize}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-[#387A54] hover:bg-[#2C6243] text-white rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Finalization
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* REOPEN MODAL */}
        {/* ============================================================== */}
        {showReopenModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full border border-[#E7DED5] shadow-2xl p-5 space-y-4">
              <div className="flex items-center gap-3 text-[#B7791F]">
                <Unlock className="w-6 h-6" />
                <div>
                  <h3 className="font-bold text-base text-[#4A3325]">Reopen Finalized Attendance</h3>
                  <p className="text-xs text-[#766B63]">Reopening requires an audited compliance reason.</p>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                  Reopening Justification *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Principal authorized adjustment due to weather transit delay"
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                <button
                  type="button"
                  onClick={() => setShowReopenModal(false)}
                  className="px-4 py-2 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#766B63]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleReopen}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-[#B7791F] hover:bg-[#976217] text-white rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Reopen Register
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ALERT MODAL (ACKNOWLEDGE / RESOLVE) */}
        {/* ============================================================== */}
        {showAlertModal && selectedAlert && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full border border-[#E7DED5] shadow-2xl p-5 space-y-4">
              <h3 className="font-bold text-base text-[#4A3325]">
                {showAlertModal === "ack" ? "Acknowledge Absence Alert" : "Resolve Absence Escalation"}
              </h3>
              <p className="text-xs text-[#766B63]">
                Student: <strong>{selectedAlert.student_name}</strong> ({selectedAlert.consecutive_absences} consecutive absences)
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#4A3325] mb-1">
                  {showAlertModal === "ack" ? "Optional Notes" : "Mandatory Resolution Notes *"}
                </label>
                <textarea
                  rows={2}
                  value={alertNote}
                  onChange={(e) => setAlertNote(e.target.value)}
                  placeholder={
                    showAlertModal === "ack"
                      ? "e.g. Contacted parent, medical certificate pending"
                      : "e.g. Student returned to school with physician note"
                  }
                  className="w-full px-3 py-2 border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E7DED5]">
                <button
                  type="button"
                  onClick={() => setShowAlertModal(null)}
                  className="px-4 py-2 border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#766B63]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={showAlertModal === "ack" ? handleAcknowledgeAlert : handleResolveAlert}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-[#6F4E37] text-white rounded-lg text-xs font-semibold flex items-center gap-2 hover:bg-[#4A3325]"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
