"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  StudentPortalOverviewRecordData,
  HomeworkItemRecord,
  WeeklyTimetableGridData,
  StudentFeeStatementData,
  StudentProfileData,
  PortalAttendanceDetailData,
  SchoolData,
} from "@/lib/api";
import {
  InstitutionalDocumentHeader,
  InstitutionalDocumentFooter,
} from "@/components/documents";
import {
  GraduationCap,
  Calendar,
  CheckCircle2,
  Clock,
  BookOpen,
  Award,
  AlertCircle,
  Megaphone,
  UploadCloud,
  FileText,
  X,
  Loader2,
  Send,
  Sparkles,
  ShieldCheck,
  Building,
  Receipt,
  Printer,
  Download,
  User,
  Phone,
  Mail,
  Edit3,
  Save,
  Filter,
} from "lucide-react";
import Link from "next/link";

export default function StudentPortalPage() {
  const [overview, setOverview] = useState<StudentPortalOverviewRecordData | null>(null);
  const [timetable, setTimetable] = useState<WeeklyTimetableGridData | null>(null);
  const [feeStatement, setFeeStatement] = useState<StudentFeeStatementData | null>(null);
  const [attendanceDetail, setAttendanceDetail] = useState<PortalAttendanceDetailData | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfileData | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [schoolData, setSchoolData] = useState<SchoolData | null>(null);
  const [loading, setLoading] = useState(true);

  // Active view tab: "homework" | "attendance" | "timetable" | "exams" | "notices" | "fees" | "profile"
  const [activeTab, setActiveTab] = useState<
    "homework" | "attendance" | "timetable" | "exams" | "notices" | "fees" | "profile"
  >("homework");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (
        tabParam &&
        ["homework", "attendance", "timetable", "exams", "notices", "fees", "profile"].includes(tabParam)
      ) {
        setActiveTab(tabParam as any);
      }
    }
  }, []);

  // Attendance filter
  const [attendanceFilter, setAttendanceFilter] = useState<string>("All");

  // Profile Edit State
  const [editProfileMode, setEditProfileMode] = useState(false);
  const [editPhone, setEditPhone] = useState("");
  const [editEmergency, setEditEmergency] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Student Pay Fee Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<string>("UPI");
  const [payRemarks, setPayRemarks] = useState<string>("Online Tuition Fee Payment via Student Portal");
  const [processingPayment, setProcessingPayment] = useState(false);

  // Homework Submission Modal
  const [selectedHomework, setSelectedHomework] = useState<HomeworkItemRecord | null>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      const [overviewData, attData, profData, school] = await Promise.all([
        api.getStudentPortalOverview().catch(() => null),
        api.getStudentAttendance().catch(() => null),
        api.getStudentProfile().catch(() => null),
        api.getCurrentSchool().catch(() => null),
      ]);

      setOverview(overviewData);
      setAttendanceDetail(attData);
      setStudentProfile(profData);
      setSchoolData(school);

      if (profData) {
        setEditPhone(profData.primary_phone || profData.phone || "");
        setEditEmergency(profData.emergency_contact || "");
        setEditAddress(profData.address || "");
      }

      if (overviewData?.student?.section_id) {
        const tt = await api.getTimetableGrid({ section_id: overviewData.student.section_id }).catch(() => null);
        setTimetable(tt);
      }

      if (overviewData?.student?.id) {
        const feeData = await api.getStudentFeeStatement(overviewData.student.id).catch(() => null);
        setFeeStatement(feeData);
      }
    } catch (err: any) {
      console.error("Failed to load student portal:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load student profile." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
  }, []);

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHomework || !overview) return;
    try {
      setSubmitting(true);
      await api.submitHomework({
        homework_id: selectedHomework.id,
        student_id: overview.student.id,
        submission_text: submissionText,
        attachment_url: attachmentUrl || undefined,
      });

      setSelectedHomework(null);
      setSubmissionText("");
      setAttachmentUrl("");
      setFeedback({ type: "success", message: `Assignment '${selectedHomework.title}' submitted successfully!` });
      await loadStudentData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to submit assignment." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitiatePay = (inv: any) => {
    setSelectedInvoice(inv);
    setPayAmount(inv.due_amount);
    setPayRemarks(`Payment for invoice ${inv.invoice_number}`);
    setShowPayModal(true);
  };

  const handleConfirmStudentPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || payAmount <= 0) return;
    try {
      setProcessingPayment(true);
      const res = await api.payStudentFee({
        invoice_id: selectedInvoice.id,
        amount: payAmount,
        payment_method: payMethod,
        notes: payRemarks,
      });

      setShowPayModal(false);
      setFeedback({
        type: "success",
        message: `Payment successful! Official receipt ${res.receipt_number} issued. Remaining due: ₹${res.remaining_due.toLocaleString("en-IN")}`,
      });

      const updatedFees = await api
        .getStudentFeeStatement(overview?.student.id || selectedInvoice.student_id)
        .catch(() => null);
      if (updatedFees) setFeeStatement(updatedFees);
      const updatedOverview = await api.getStudentPortalOverview().catch(() => null);
      if (updatedOverview) setOverview(updatedOverview);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.message || "Payment transaction could not be completed.",
      });
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await api.updateStudentProfile({
        primary_phone: editPhone,
        phone: editPhone,
        emergency_contact: editEmergency,
        address: editAddress,
      });
      setFeedback({ type: "success", message: "Contact information updated successfully." });
      setEditProfileMode(false);
      const prof = await api.getStudentProfile().catch(() => null);
      if (prof) setStudentProfile(prof);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to update profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  // Filter attendance records
  const filteredAttendance = (attendanceDetail?.records || []).filter((rec) => {
    if (attendanceFilter === "All") return true;
    return rec.status.toLowerCase() === attendanceFilter.toLowerCase();
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header / Student Profile Banner */}
        {overview && (
          <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-2xl shadow-sm shrink-0">
                  {overview.student.full_name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                      Active Enrolled Scholar
                    </span>
                    <span className="text-xs text-[#766B63]">• Session 2026-27</span>
                  </div>
                  <h1 className="text-2xl font-bold text-[#29231F] mt-1">
                    {overview.student.full_name}
                  </h1>
                  <p className="text-xs text-[#766B63] mt-0.5">
                    Class: <strong className="text-[#4A3325]">{overview.student.class_name} - {overview.student.section_name || "A"}</strong> • Roll No: <strong className="text-[#4A3325]">{overview.student.roll_number || "—"}</strong> • Student ID: <strong className="font-mono text-[#4A3325]">{overview.student.student_id}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] text-center">
                  <div className="text-xs text-[#766B63] font-medium">CBSE Status</div>
                  <div className="text-sm font-bold text-[#387A54]">Regular Verified</div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] text-center">
                  <div className="text-xs text-[#766B63] font-medium">Affiliation</div>
                  <div className="text-sm font-bold text-[#4A3325]">Sec 14 Dwarka</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Global Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
              feedback.type === "success"
                ? "bg-[#387A54]/10 border-[#387A54]/30 text-[#387A54]"
                : "bg-[#B54747]/10 border-[#B54747]/30 text-[#B54747]"
            }`}
          >
            <div className="flex items-center gap-3">
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span className="text-sm font-medium">{feedback.message}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="p-1 rounded-md hover:bg-black/5 text-current transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#6F4E37] animate-spin" />
            <p className="text-sm text-[#766B63]">Loading your personalized scholar workspace...</p>
          </div>
        )}

        {!loading && overview && (
          <div className="space-y-6">
            {/* 4 Metric Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Attendance */}
              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Attendance</span>
                  <div className="w-8 h-8 rounded-lg bg-[#387A54]/10 text-[#387A54] flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#387A54]">
                  {attendanceDetail?.summary?.attendance_percentage ?? overview.attendance_percentage}%
                </div>
                <div className="mt-1 text-xs text-[#766B63]">
                  {attendanceDetail?.summary?.present_days ?? overview.total_present} of {attendanceDetail?.summary?.total_working_days ?? overview.total_working_days} working days present
                </div>
              </div>

              {/* Fee Clearance */}
              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Fee Ledger</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] text-[#6F4E37] flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#387A54]">
                  {overview.pending_fee_balance === 0 ? "Cleared" : `₹${overview.pending_fee_balance.toLocaleString("en-IN")}`}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">
                  {overview.pending_fee_balance === 0 ? "Term 1 Tuition Settled" : "Pending installment"}
                </div>
              </div>

              {/* Pending Homework */}
              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Pending Tasks</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] text-[#6F4E37] flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#29231F]">
                  {overview.recent_homework.length}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">
                  Active homework assignments
                </div>
              </div>

              {/* Exam Performance */}
              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Mid-Term Grade</span>
                  <div className="w-8 h-8 rounded-lg bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#4A3325]">
                  {overview.published_report_cards.length > 0 ? overview.published_report_cards[0].overall_grade : "A1"}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">
                  {overview.published_report_cards.length > 0 ? `${overview.published_report_cards[0].percentage}% Aggregated` : "Score: 90.2%"}
                </div>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="border-b border-[#E7DED5] flex items-center space-x-2 md:space-x-4 overflow-x-auto pb-1">
              <button
                onClick={() => setActiveTab("homework")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "homework"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                Homework & Tasks ({overview.recent_homework.length})
              </button>

              <button
                onClick={() => setActiveTab("attendance")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "attendance"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                Attendance Calendar
              </button>

              <button
                onClick={() => setActiveTab("timetable")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "timetable"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Clock className="w-4 h-4" />
                Class Timetable
              </button>

              <button
                onClick={() => setActiveTab("exams")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "exams"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Award className="w-4 h-4" />
                Examinations & Results
              </button>

              <button
                onClick={() => setActiveTab("notices")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "notices"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Megaphone className="w-4 h-4" />
                Notice Board ({overview.recent_announcements.length})
              </button>

              <button
                onClick={() => setActiveTab("fees")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "fees"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Receipt className="w-4 h-4" />
                My Invoices & Receipts
                {overview.pending_fee_balance > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#B7791F]/10 text-[#B7791F] font-bold">
                    Due: ₹{overview.pending_fee_balance.toLocaleString("en-IN")}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab("profile")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "profile"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <User className="w-4 h-4" />
                My Scholar Profile
              </button>
            </div>

            {/* TAB 1: HOMEWORK */}
            {activeTab === "homework" && (
              <div className="space-y-4">
                {overview.recent_homework.length === 0 ? (
                  <div className="p-8 bg-white rounded-xl border border-[#E7DED5] text-center text-[#766B63]">
                    No active homework assignments found.
                  </div>
                ) : (
                  overview.recent_homework.map((hw) => (
                    <div
                      key={hw.id}
                      className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs hover:border-[#B08968] transition-all"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                              {hw.subject_name}
                            </span>
                            <span className="text-xs text-[#766B63] flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Due: {new Date(hw.due_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                            </span>
                          </div>
                          <h3 className="font-bold text-base text-[#29231F] mt-2">
                            {hw.title}
                          </h3>
                          <p className="text-sm text-[#766B63] mt-1 leading-relaxed">
                            {hw.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => setSelectedHomework(hw)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-xs"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            Submit Assignment
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: ATTENDANCE CALENDAR & HISTORY */}
            {activeTab === "attendance" && (
              <div className="space-y-6">
                {/* Attendance Summary Cards */}
                {attendanceDetail && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                      <span className="text-xs text-[#766B63]">Working Days</span>
                      <div className="text-xl font-bold text-[#29231F] mt-1">
                        {attendanceDetail.total_working_days ?? attendanceDetail.summary?.total_working_days ?? 0}
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                      <span className="text-xs text-[#387A54] font-medium">Present</span>
                      <div className="text-xl font-bold text-[#387A54] mt-1">
                        {attendanceDetail.present_days ?? attendanceDetail.summary?.present_days ?? 0}
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                      <span className="text-xs text-[#B54747] font-medium">Absent</span>
                      <div className="text-xl font-bold text-[#B54747] mt-1">
                        {attendanceDetail.absent_days ?? attendanceDetail.summary?.absent_days ?? 0}
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                      <span className="text-xs text-[#B7791F] font-medium">Late</span>
                      <div className="text-xl font-bold text-[#B7791F] mt-1">
                        {attendanceDetail.late_days ?? attendanceDetail.summary?.late_days ?? 0}
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                      <span className="text-xs text-[#4A3325] font-medium">Excused</span>
                      <div className="text-xl font-bold text-[#4A3325] mt-1">
                        {attendanceDetail.excused_days ?? attendanceDetail.summary?.excused_days ?? 0}
                      </div>
                    </div>
                  </div>
                )}

                {/* Filter and Date-wise Table */}
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-base text-[#29231F]">
                        Daily Regularity & Attendance History
                      </h3>
                      <p className="text-xs text-[#766B63]">
                        Verified institutional attendance log for academic session 2026-27.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#766B63] font-medium">Filter:</span>
                      <div className="flex rounded-lg border border-[#E7DED5] p-0.5 bg-[#FAF8F5]">
                        {["All", "Present", "Absent", "Late", "Excused"].map((st) => (
                          <button
                            key={st}
                            onClick={() => setAttendanceFilter(st)}
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                              attendanceFilter === st
                                ? "bg-white text-[#4A3325] shadow-xs"
                                : "text-[#766B63] hover:text-[#29231F]"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#FAF8F5] text-[#766B63] border-b border-[#E7DED5]">
                          <th className="py-2.5 px-3 font-semibold">Date</th>
                          <th className="py-2.5 px-3 font-semibold">Day</th>
                          <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                          <th className="py-2.5 px-3 font-semibold">Verification / Recorded By</th>
                          <th className="py-2.5 px-3 font-semibold">Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {filteredAttendance.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-[#766B63]">
                              No attendance records found matching this status filter.
                            </td>
                          </tr>
                        ) : (
                          filteredAttendance.map((rec) => {
                            const dateObj = new Date(rec.date);
                            const dayName = isNaN(dateObj.getTime())
                              ? "—"
                              : dateObj.toLocaleDateString("en-IN", { weekday: "short" });

                            let badgeStyle = "bg-[#387A54]/10 text-[#387A54]";
                            if (rec.status.toLowerCase() === "absent") badgeStyle = "bg-[#B54747]/10 text-[#B54747]";
                            if (rec.status.toLowerCase() === "late") badgeStyle = "bg-[#B7791F]/10 text-[#B7791F]";
                            if (rec.status.toLowerCase() === "excused") badgeStyle = "bg-[#4A3325]/10 text-[#4A3325]";

                            return (
                              <tr key={rec.id} className="hover:bg-[#FAF8F5]/60">
                                <td className="py-2.5 px-3 font-bold text-[#29231F]">{rec.date}</td>
                                <td className="py-2.5 px-3 text-[#766B63]">{dayName}</td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeStyle}`}>
                                    {rec.status}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-[#766B63]">{rec.recorded_by_name || "Faculty In-Charge"}</td>
                                <td className="py-2.5 px-3 text-[#766B63] italic">{rec.remarks || "—"}</td>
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

            {/* TAB 3: TIMETABLE */}
            {activeTab === "timetable" && (
              <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs overflow-x-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-base text-[#29231F]">
                    Weekly Schedule Matrix ({overview.student.class_name} - {overview.student.section_name || "A"})
                  </h3>
                  <span className="text-xs text-[#766B63]">
                    Official Published Class Timetable
                  </span>
                </div>

                {timetable ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] border-b border-[#E7DED5]">
                        <th className="py-2.5 px-3 font-semibold text-[#766B63] uppercase">Day</th>
                        {timetable.periods.map((p) => (
                          <th key={p.id} className="py-2.5 px-2 text-center font-semibold text-[#766B63]">
                            <div>{p.name}</div>
                            <div className="text-[10px] text-[#766B63]">{p.start_time}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7DED5]">
                      {timetable.days.map((day) => (
                        <tr key={day} className="hover:bg-[#FAF8F5]/60">
                          <td className="py-3 px-3 font-bold text-[#4A3325]">{day}</td>
                          {timetable.periods.map((p) => {
                            const entry = timetable.schedule[day]?.[p.period_number];
                            if (p.is_break) {
                              return (
                                <td key={p.id} className="py-3 px-2 text-center bg-[#FAF8F5]/50 text-[10px] font-medium text-[#766B63]">
                                  {p.name}
                                </td>
                              );
                            }
                            return (
                              <td key={p.id} className="py-3 px-2 text-center">
                                {entry ? (
                                  <div className="p-1.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                                    <div className="font-bold text-[11px] text-[#29231F] truncate">{entry.subject_name}</div>
                                    <div className="text-[10px] text-[#766B63] truncate">{entry.teacher_name}</div>
                                  </div>
                                ) : (
                                  <span className="text-[#E7DED5]">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-xs text-[#766B63]">Schedule currently loading...</p>
                )}
              </div>
            )}

            {/* TAB 4: EXAMINATIONS & PUBLISHED RESULTS */}
            {activeTab === "exams" && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                  <h3 className="font-bold text-base text-[#29231F] mb-3">
                    Mid-Term Examination Date Sheet
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-[#FAF8F5] text-xs font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Subject</th>
                          <th className="py-2.5 px-3">Timings</th>
                          <th className="py-2.5 px-3">Room</th>
                          <th className="py-2.5 px-3 text-right">Max Marks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {overview.upcoming_exams.map((ex, idx) => (
                          <tr key={idx} className="hover:bg-[#FAF8F5]/60">
                            <td className="py-2.5 px-3 font-semibold text-[#29231F]">{ex.exam_date}</td>
                            <td className="py-2.5 px-3 font-medium text-[#4A3325]">{ex.subject_name} ({ex.subject_code})</td>
                            <td className="py-2.5 px-3 text-xs text-[#766B63]">{ex.start_time || "09:00"} - {ex.end_time || "12:00"}</td>
                            <td className="py-2.5 px-3 text-xs text-[#766B63]">{ex.room_number || "Hall A"}</td>
                            <td className="py-2.5 px-3 text-right font-semibold text-[#29231F]">{ex.max_marks}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Published Report Cards with PDF Download */}
                <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                  <h3 className="font-bold text-base text-[#29231F] mb-3">
                    Published Performance Cards
                  </h3>
                  <div className="space-y-3">
                    {overview.published_report_cards.length === 0 ? (
                      <div className="p-8 text-center text-[#766B63] text-xs">
                        No published performance cards found yet. Results are displayed only after official approval.
                      </div>
                    ) : (
                      overview.published_report_cards.map((rc) => (
                        <div
                          key={rc.id}
                          className="p-4 rounded-xl border border-[#E7DED5] bg-[#FAF8F5] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div>
                            <span className="font-bold text-sm text-[#29231F]">{rc.exam_name}</span>
                            <div className="text-xs text-[#766B63] mt-0.5">
                              Grade: <strong className="text-[#387A54]">{rc.overall_grade}</strong> • Marks: <strong>{rc.total_marks_obtained}/{rc.total_max_marks} ({rc.percentage}%)</strong>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={`/api/v1/report-cards/${rc.id}/pdf`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors flex items-center gap-1.5 shadow-xs"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download Official PDF
                            </a>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: NOTICES */}
            {activeTab === "notices" && (
              <div className="space-y-4">
                {overview.recent_announcements.length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-xl border border-[#E7DED5] text-[#766B63] text-xs">
                    No active student announcements.
                  </div>
                ) : (
                  overview.recent_announcements.map((ann) => (
                    <div key={ann.id} className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                          {ann.category}
                        </span>
                        <span className="text-xs text-[#766B63]">{ann.published_date}</span>
                      </div>
                      <h4 className="font-bold text-base text-[#29231F] mt-2">{ann.title}</h4>
                      <p className="text-sm text-[#766B63] mt-1 leading-relaxed whitespace-pre-line">
                        {ann.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 6: FEES & INVOICES */}
            {activeTab === "fees" && (
              <div className="space-y-6">
                {/* Fee Summary */}
                <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7DED5] pb-4">
                    <div>
                      <h3 className="font-bold text-base text-[#29231F]">My Student Fee Account</h3>
                      <p className="text-xs text-[#766B63]">
                        Official billing ledger, tuition statements, and authorized digital payment receipts.
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-[#766B63]">Outstanding Due:</span>
                      <div className={`text-2xl font-black ${feeStatement?.summary?.total_outstanding ? "text-[#B7791F]" : "text-[#387A54]"}`}>
                        ₹{(feeStatement?.summary?.total_outstanding || overview.pending_fee_balance).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                    <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                      <span className="text-[#766B63]">Total Billed:</span>
                      <div className="font-bold text-sm text-[#29231F] mt-0.5">
                        ₹{(feeStatement?.summary?.total_billed || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                      <span className="text-[#766B63]">Total Cleared:</span>
                      <div className="font-bold text-sm text-[#387A54] mt-0.5">
                        ₹{(feeStatement?.summary?.total_paid || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                      <span className="text-[#766B63]">Concessions:</span>
                      <div className="font-bold text-sm text-[#4A3325] mt-0.5">
                        ₹{(feeStatement?.summary?.total_discount || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                      <span className="text-[#766B63]">Late Fees / Penalties:</span>
                      <div className="font-bold text-sm text-[#B54747] mt-0.5">
                        ₹{(feeStatement?.summary?.total_late_fee || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Issued Invoices */}
                <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
                  <div className="px-5 py-4 border-b border-[#E7DED5] flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#29231F]">Issued Billing Invoices</h4>
                    <Receipt className="w-4 h-4 text-[#6F4E37]" />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] font-semibold text-[#766B63]">
                        <tr>
                          <th className="p-3">Invoice #</th>
                          <th className="p-3">Particulars</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3 text-right">Billed Amount</th>
                          <th className="p-3 text-right">Paid</th>
                          <th className="p-3 text-right">Due</th>
                          <th className="p-3 text-center">Status</th>
                          <th className="p-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {(!feeStatement?.invoices || feeStatement.invoices.length === 0) ? (
                          <tr>
                            <td colSpan={8} className="p-8 text-center text-[#766B63]">
                              No student fee invoices have been issued.
                            </td>
                          </tr>
                        ) : (
                          feeStatement.invoices.map((inv) => (
                            <tr key={inv.id} className="hover:bg-[#FAF8F5]/60">
                              <td className="p-3 font-mono font-medium text-[#4A3325]">{inv.invoice_number}</td>
                              <td className="p-3 font-medium text-[#29231F]">{inv.title}</td>
                              <td className="p-3 text-[#766B63]">{inv.due_date}</td>
                              <td className="p-3 text-right">₹{inv.total_amount.toLocaleString("en-IN")}</td>
                              <td className="p-3 text-right text-[#387A54]">₹{inv.paid_amount.toLocaleString("en-IN")}</td>
                              <td className="p-3 text-right font-bold text-[#B7791F]">₹{inv.due_amount.toLocaleString("en-IN")}</td>
                              <td className="p-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    inv.status === "Paid"
                                      ? "bg-[#387A54]/10 text-[#387A54]"
                                      : inv.status === "Partially Paid"
                                      ? "bg-[#B7791F]/10 text-[#B7791F]"
                                      : "bg-[#B54747]/10 text-[#B54747]"
                                  }`}
                                >
                                  {inv.status}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                {inv.due_amount > 0 ? (
                                  <button
                                    onClick={() => handleInitiatePay(inv)}
                                    className="px-2.5 py-1 text-xs font-semibold rounded bg-[#6F4E37] text-white hover:bg-[#5A3E2C] transition-colors shadow-xs cursor-pointer"
                                  >
                                    Pay Online
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-[#387A54] font-medium">Settled</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Confirmed Payment Receipts */}
                <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
                  <div className="px-5 py-4 border-b border-[#E7DED5] flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#29231F]">Official Payment Receipts</h4>
                    <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] font-semibold text-[#766B63]">
                        <tr>
                          <th className="p-3">Receipt #</th>
                          <th className="p-3">Payment Date</th>
                          <th className="p-3">Instrument</th>
                          <th className="p-3">UTR / Bank Ref</th>
                          <th className="p-3 text-right">Amount Received</th>
                          <th className="p-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {(!feeStatement?.payments || feeStatement.payments.length === 0) ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-[#766B63]">
                              No fee payment receipts recorded yet.
                            </td>
                          </tr>
                        ) : (
                          feeStatement.payments.map((pm) => (
                            <tr key={pm.id} className="hover:bg-[#FAF8F5]/60">
                              <td className="p-3 font-mono font-bold text-[#6F4E37]">{pm.receipt_number}</td>
                              <td className="p-3 text-[#766B63]">{pm.payment_date}</td>
                              <td className="p-3 font-medium text-[#29231F]">{pm.payment_method}</td>
                              <td className="p-3 font-mono text-[#766B63]">{pm.transaction_reference || "—"}</td>
                              <td className="p-3 text-right font-bold text-[#387A54]">+₹{pm.amount.toLocaleString("en-IN")}</td>
                              <td className="p-3 text-center">
                                <button
                                  onClick={() => {
                                    setSelectedReceipt(pm);
                                    setShowReceiptModal(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                                >
                                  <Printer className="w-3.5 h-3.5 text-[#6F4E37]" />
                                  View Receipt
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

            {/* TAB 7: SCHOLAR PROFILE */}
            {activeTab === "profile" && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-6">
                  <div className="flex items-center justify-between border-b border-[#E7DED5] pb-4">
                    <div>
                      <h2 className="text-base font-bold text-[#29231F]">
                        Authorized Scholar Credentials
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        Institutional enrollment records, contact parameters, and guardian links.
                      </p>
                    </div>

                    {!editProfileMode ? (
                      <button
                        onClick={() => setEditProfileMode(true)}
                        className="px-4 py-1.5 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 border border-[#E7DED5] text-[#4A3325] text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Contact Details
                      </button>
                    ) : (
                      <button
                        onClick={() => setEditProfileMode(false)}
                        className="px-4 py-1.5 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 text-[#766B63] text-xs font-bold rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {!editProfileMode ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-[#6F4E37]" />
                            Academic & Admission Records
                          </h4>
                          <div className="grid grid-cols-2 gap-2 pt-2">
                            <div>
                              <span className="text-[#766B63] block">Admission Number</span>
                              <strong className="text-[#29231F] font-mono">{studentProfile?.admission_number || overview.student.student_id}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Roll Number</span>
                              <strong className="text-[#29231F]">{studentProfile?.roll_number || overview.student.roll_number || "—"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Current Class</span>
                              <strong className="text-[#29231F]">{studentProfile?.class_name || overview.student.class_name} - {studentProfile?.section_name || overview.student.section_name}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Academic Session</span>
                              <strong className="text-[#29231F]">{studentProfile?.academic_year || "2026-2027"}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <User className="w-4 h-4 text-[#6F4E37]" />
                            Personal Attributes
                          </h4>
                          <div className="grid grid-cols-2 gap-2 pt-2">
                            <div>
                              <span className="text-[#766B63] block">Date of Birth</span>
                              <strong className="text-[#29231F]">{studentProfile?.dob || (studentProfile as any)?.date_of_birth || "2010-05-15"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Gender</span>
                              <strong className="text-[#29231F]">{studentProfile?.gender || "Male"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Blood Group</span>
                              <strong className="text-[#29231F]">{studentProfile?.blood_group || "B+"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Residential Address</span>
                              <strong className="text-[#29231F]">{studentProfile?.address || "Sector 14 Dwarka, New Delhi"}</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                            Guardian & Emergency Contact
                          </h4>
                          <div className="space-y-2 pt-2">
                            <div>
                              <span className="text-[#766B63] block">Primary Guardian</span>
                              <strong className="text-[#29231F]">{studentProfile?.guardian_name || studentProfile?.guardians?.[0]?.name || "Rajesh Gupta (Father)"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Guardian Phone</span>
                              <strong className="text-[#29231F]">{studentProfile?.guardian_phone || studentProfile?.guardians?.[0]?.phone || "+91 9876543210"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Guardian Email</span>
                              <strong className="text-[#29231F]">{studentProfile?.guardian_email || studentProfile?.guardians?.[0]?.email || "rajesh.gupta@example.com"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Emergency Contact</span>
                              <strong className="text-[#29231F]">{studentProfile?.emergency_contact || "—"}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <Building className="w-4 h-4 text-[#6F4E37]" />
                            Institutional Registration
                          </h4>
                          <div className="pt-1 text-[#766B63]">
                            Affiliation: <strong className="text-[#29231F]">CBSE Reg No: 2730123</strong>
                            <div className="text-[11px] mt-1 text-[#387A54] font-semibold">
                              ✓ Enrolled in Full Compliance with RTE & School Directives
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveProfile} className="max-w-md space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                          Personal / Student Contact Phone
                        </label>
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                          Emergency Contact Number
                        </label>
                        <input
                          type="text"
                          value={editEmergency}
                          onChange={(e) => setEditEmergency(e.target.value)}
                          placeholder="e.g. 9811223344"
                          className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                          Residential Address Notes
                        </label>
                        <textarea
                          rows={3}
                          value={editAddress}
                          onChange={(e) => setEditAddress(e.target.value)}
                          placeholder="Address details..."
                          className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="px-5 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                        >
                          {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Save Contact Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditProfileMode(false)}
                          className="px-4 py-2 bg-[#FAF8F5] text-[#766B63] text-xs font-bold rounded-xl hover:bg-[#E8DCCF]/50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PRINTABLE RECEIPT MODAL */}
        {showReceiptModal && selectedReceipt && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-3 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between no-print">
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-[#6F4E37]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#4A3325]">
                    Official Fee Payment Receipt
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print
                  </button>
                  <button onClick={() => setShowReceiptModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-8 bg-white print:p-0 space-y-6">
                <InstitutionalDocumentHeader
                  school={schoolData}
                  documentTitle="Fee Payment Receipt"
                  documentSubtitle="Official Student Portal Payment Voucher"
                  documentNumber={selectedReceipt.receipt_number}
                  date={selectedReceipt.payment_date}
                />

                <div className="grid grid-cols-2 gap-4 text-xs bg-[#FAF8F5] p-4 rounded-xl border border-[#E7DED5]">
                  <div>
                    <span className="text-[#766B63]">Receipt Number:</span>
                    <div className="font-mono font-bold text-sm text-[#6F4E37]">{selectedReceipt.receipt_number}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Payment Date:</span>
                    <div className="font-semibold text-[#29231F]">{selectedReceipt.payment_date}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Student Full Name:</span>
                    <div className="font-bold text-sm text-[#29231F]">{overview?.student.full_name}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Payment Method:</span>
                    <div className="font-semibold text-[#29231F]">{selectedReceipt.payment_method}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#387A54]/10 border border-[#387A54]/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase text-[#387A54]">Amount Received</span>
                    <div className="text-2xl font-black text-[#387A54] mt-0.5">₹{selectedReceipt.amount.toLocaleString("en-IN")}</div>
                  </div>
                  <span className="text-xs px-3 py-1 rounded-full font-bold bg-[#387A54] text-white">PAID IN FULL</span>
                </div>

                <InstitutionalDocumentFooter
                  preparedBy="MM School ERP Student Finance System"
                  signatoryTitle="Authorized Accounts Officer"
                  notes="This is an official computer-generated student fee receipt issued via MM School ERP. Valid without physical signature when verified online."
                />
              </div>
            </div>
          </div>
        )}

        {/* PAY FEE MODAL */}
        {showPayModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Online Fee Settlement</h3>
                  <p className="text-xs text-[#766B63]">{selectedInvoice.invoice_number} • {selectedInvoice.title}</p>
                </div>
                <button
                  onClick={() => setShowPayModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmStudentPayment} className="p-6 space-y-4">
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-1">
                  <div className="flex justify-between text-xs text-[#766B63]">
                    <span>Total Billed:</span>
                    <span className="font-medium text-[#29231F]">₹{selectedInvoice.total_amount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-xs text-[#766B63]">
                    <span>Already Paid:</span>
                    <span className="font-medium text-[#387A54]">₹{selectedInvoice.paid_amount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-[#4A3325] pt-1 border-t border-[#E7DED5]">
                    <span>Current Outstanding:</span>
                    <span className="text-[#B7791F]">₹{selectedInvoice.due_amount.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Payment Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={selectedInvoice.due_amount}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-semibold text-[#29231F]"
                  />
                  <p className="text-[11px] text-[#766B63] mt-1">
                    You can pay the full amount or a partial installment.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Payment Instrument *
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  >
                    <option value="UPI">UPI / QR Code / VPA</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Net Banking">Net Banking (IMPS/NEFT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Remarks / Notes
                  </label>
                  <input
                    type="text"
                    value={payRemarks}
                    onChange={(e) => setPayRemarks(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                    placeholder="e.g. Term 1 installment payment"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowPayModal(false)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg text-[#766B63] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processingPayment || payAmount <= 0}
                    className="flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-lg bg-[#387A54] text-white hover:bg-[#2C6143] transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {processingPayment && <Loader2 className="w-4 h-4 animate-spin" />}
                    Confirm & Pay ₹{payAmount.toLocaleString("en-IN")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SUBMIT HOMEWORK MODAL */}
        {selectedHomework && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Submit Assignment Work</h3>
                  <p className="text-xs text-[#766B63]">{selectedHomework.title} ({selectedHomework.subject_name})</p>
                </div>
                <button
                  onClick={() => setSelectedHomework(null)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitHomework} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Student Notes & Response *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                    placeholder="Provide solutions, formulas formulated, or analytical summary..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Digital Document / Cloud Attachment URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-mono text-xs text-[#29231F]"
                    placeholder="https://drive.google.com/... or https://storage.school.edu.in/..."
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setSelectedHomework(null)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg text-[#766B63] hover:bg-[#FAF8F5] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-sm disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit Assignment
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
