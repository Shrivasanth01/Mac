"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ChildSummaryRecord,
  ChildOverviewRecordData,
  HomeworkItemRecord,
  AnnouncementItemRecord,
  StudentFeeStatementData,
  ParentProfileData,
  PortalAttendanceDetailData,
  SchoolMessageData,
  SchoolData,
} from "@/lib/api";
import {
  InstitutionalDocumentHeader,
  InstitutionalDocumentFooter,
} from "@/components/documents";
import {
  UserCheck,
  GraduationCap,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Receipt,
  BookOpen,
  Award,
  AlertCircle,
  Megaphone,
  TrendingUp,
  Download,
  Loader2,
  DollarSign,
  ChevronRight,
  ShieldCheck,
  FileText,
  CreditCard,
  Printer,
  X,
  User,
  Phone,
  Mail,
  Edit3,
  Save,
  Send,
  Briefcase,
  Check,
  Building,
} from "lucide-react";
import Link from "next/link";

export default function ParentPortalPage() {
  const [children, setChildren] = useState<ChildSummaryRecord[]>([]);
  const [activeChildId, setActiveChildId] = useState<number>(0);
  const [overview, setOverview] = useState<ChildOverviewRecordData | null>(null);
  const [attendanceData, setAttendanceData] = useState<PortalAttendanceDetailData | null>(null);
  const [timetableData, setTimetableData] = useState<any | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItemRecord[]>([]);
  const [feeStatement, setFeeStatement] = useState<StudentFeeStatementData | null>(null);
  const [parentProfile, setParentProfile] = useState<ParentProfileData | null>(null);
  const [messages, setMessages] = useState<SchoolMessageData[]>([]);
  const [schoolData, setSchoolData] = useState<SchoolData | null>(null);

  // Modals & Popups
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<string>("UPI");
  const [payRemarks, setPayRemarks] = useState<string>("Online Tuition Fee Payment via Parent Gateway");
  const [processingPayment, setProcessingPayment] = useState(false);

  // Messaging Modal
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [recipients, setRecipients] = useState<{ id: number; name: string; role: string; email: string }[]>([]);
  const [composeRecipientId, setComposeRecipientId] = useState<number | "">("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeContent, setComposeContent] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  // Profile Edit State
  const [editProfileMode, setEditProfileMode] = useState(false);
  const [editPhone, setEditPhone] = useState("");
  const [editAltPhone, setEditAltPhone] = useState("");
  const [editOccupation, setEditOccupation] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Loading & State Feedback
  const [loading, setLoading] = useState(true);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Active view tab
  const [activeTab, setActiveTab] = useState<
    "overview" | "attendance" | "timetable" | "exams" | "fees" | "messages" | "profile"
  >("overview");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (
        tabParam &&
        ["overview", "attendance", "timetable", "exams", "fees", "messages", "profile"].includes(tabParam)
      ) {
        setActiveTab(tabParam as any);
      }
    }
  }, []);

  // Attendance Filter
  const [attendanceFilter, setAttendanceFilter] = useState<string>("All");

  const loadParentData = async () => {
    try {
      setLoading(true);
      const [childList, annList, pProfile, msgList, recList, currentSchool] = await Promise.all([
        api.getParentChildren().catch(() => []),
        api.getAnnouncements({ audience: "Parents" }).catch(() => []),
        api.getParentProfile().catch(() => null),
        api.getSchoolMessages().catch(() => []),
        api.getMessageRecipients().catch(() => []),
        api.getCurrentSchool().catch(() => null),
      ]);

      setChildren(childList || []);
      setAnnouncements(annList || []);
      setParentProfile(pProfile);
      setMessages(msgList || []);
      setRecipients(recList || []);
      setSchoolData(currentSchool);

      if (pProfile) {
        setEditPhone(pProfile.phone || "");
        setEditAltPhone(pProfile.alternate_phone || "");
        setEditOccupation(pProfile.occupation || "");
        setEditAddress(pProfile.address || "");
      }

      if (childList && childList.length > 0) {
        const firstChild = childList[0];
        setActiveChildId(firstChild.id);
        await loadChildData(firstChild.id);
      }
    } catch (err: any) {
      console.error("Failed to load parent portal:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load parent center." });
    } finally {
      setLoading(false);
    }
  };

  const loadChildData = async (studentId: number) => {
    try {
      setOverviewLoading(true);
      const [overviewData, attData, ttData, feeData] = await Promise.all([
        api.getParentChildOverview(studentId).catch(() => null),
        api.getParentChildAttendance(studentId).catch(() => null),
        api.getParentChildTimetable(studentId).catch(() => null),
        api.getParentChildFees(studentId).catch(() => null),
      ]);

      setOverview(overviewData);
      setAttendanceData(attData);
      setTimetableData(ttData);
      setFeeStatement(feeData);
    } catch (err: any) {
      console.error("Failed to load child specific records:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load child details." });
    } finally {
      setOverviewLoading(false);
    }
  };

  useEffect(() => {
    loadParentData();
  }, []);

  const handleSelectChild = (childId: number) => {
    setActiveChildId(childId);
    loadChildData(childId);
  };

  const formatINR = (val: number | undefined | null) => {
    if (val === undefined || val === null) return "₹0";
    return "₹" + val.toLocaleString("en-IN");
  };

  // Open Pay Fee Modal
  const handleOpenPayModal = (inv: any) => {
    setSelectedInvoice(inv);
    setPayAmount(inv.due_amount);
    setShowPayModal(true);
  };

  // Process Online Fee Payment
  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !activeChildId) return;
    try {
      setProcessingPayment(true);
      const res = await api.payChildFee(activeChildId, selectedInvoice.id, {
        amount: Number(payAmount),
        payment_method: payMethod,
        remarks: payRemarks,
      });

      setShowPayModal(false);
      setFeedback({
        type: "success",
        message: `Payment of ₹${Number(payAmount).toLocaleString("en-IN")} successful! Reference: ${res.transaction_reference}`,
      });

      // Show receipt immediately
      setSelectedReceipt({
        receipt_number: res.receipt_number,
        payment_date: new Date().toISOString().split("T")[0],
        payment_method: payMethod,
        transaction_reference: res.transaction_reference,
        amount: Number(payAmount),
      });
      setShowReceiptModal(true);

      // Refresh child data
      await loadChildData(activeChildId);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to settle payment." });
    } finally {
      setProcessingPayment(false);
    }
  };

  // Save Parent Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await api.updateParentProfile({
        phone: editPhone,
        alternate_phone: editAltPhone,
        occupation: editOccupation,
        address: editAddress,
      });
      setFeedback({ type: "success", message: "Parent profile contact coordinates updated successfully." });
      setEditProfileMode(false);
      const pProfile = await api.getParentProfile().catch(() => null);
      if (pProfile) setParentProfile(pProfile);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to update profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  // Send Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeRecipientId || !composeSubject.trim() || !composeContent.trim()) {
      setFeedback({ type: "error", message: "Please fill in all message fields." });
      return;
    }
    try {
      setSendingMessage(true);
      await api.sendSchoolMessage({
        receiver_id: Number(composeRecipientId),
        subject: composeSubject.trim(),
        content: composeContent.trim(),
        priority: "Normal",
      });

      setFeedback({ type: "success", message: "Message sent to school faculty successfully." });
      setShowComposeModal(false);
      setComposeSubject("");
      setComposeContent("");
      setComposeRecipientId("");
      const refreshed = await api.getSchoolMessages().catch(() => []);
      setMessages(refreshed);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to send message." });
    } finally {
      setSendingMessage(false);
    }
  };

  // Filter Attendance
  const filteredAttendance = (attendanceData?.records || []).filter((rec) => {
    if (attendanceFilter === "All") return true;
    return rec.status.toLowerCase() === attendanceFilter.toLowerCase();
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="border-b border-[#E7DED5] pb-5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
              Family Gateway & Parent Portal
            </span>
            {schoolData?.name && (
              <span className="text-xs text-[#766B63]">• {schoolData.name}</span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#29231F] tracking-tight mt-1">
            Parent & Guardian Academic Center
          </h1>
          <p className="text-sm text-[#766B63] mt-0.5">
            Monitor real-time academic progression, daily attendance regularity, homework assignments, report cards, and fee status.
          </p>
        </div>

        {/* Global Feedback Banner */}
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
            <p className="text-sm text-[#766B63]">Connecting to authorized student records...</p>
          </div>
        )}

        {!loading && children.length === 0 && (
          <div className="bg-white rounded-xl border border-[#E7DED5] p-12 text-center text-[#766B63]">
            No linked student profiles found for your parent account. Please contact the school admissions office.
          </div>
        )}

        {!loading && children.length > 0 && (
          <>
            {/* Multi-Child Selector Bar */}
            <div className="bg-white rounded-2xl border border-[#E7DED5] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                  Linked Children ({children.length} Scholars Enrolled)
                </div>
                <span className="text-xs text-[#387A54] font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Guardian Access
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {children.map((child) => {
                  const isSelected = child.id === activeChildId;
                  return (
                    <button
                      key={child.id}
                      onClick={() => handleSelectChild(child.id)}
                      className={`flex items-center gap-3 px-5 py-3 rounded-xl border transition-all text-left ${
                        isSelected
                          ? "bg-[#6F4E37] text-white border-[#6F4E37] shadow-sm"
                          : "bg-[#FAF8F5] text-[#29231F] border-[#E7DED5] hover:border-[#6F4E37]"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-[#E8DCCF] text-[#4A3325]"
                        }`}
                      >
                        {child.full_name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2">
                          {child.full_name}
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-[#387A54] ring-2 ring-white" />
                          )}
                        </div>
                        <div className={`text-xs ${isSelected ? "text-white/80" : "text-[#766B63]"}`}>
                          {child.class_name} - {child.section_name || "A"} • Roll {child.roll_number || "—"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Child Overview Cards */}
            {overviewLoading ? (
              <div className="py-12 flex justify-center items-center gap-2 text-sm text-[#766B63]">
                <Loader2 className="w-5 h-5 text-[#6F4E37] animate-spin" />
                Refreshing student records...
              </div>
            ) : overview ? (
              <div className="space-y-6">
                {/* 4 Metric Badges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Attendance */}
                  <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#766B63] uppercase">Attendance Rate</span>
                      <div className="w-8 h-8 rounded-lg bg-[#387A54]/10 text-[#387A54] flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2 text-2xl font-bold text-[#387A54]">
                      {attendanceData?.summary?.attendance_percentage ?? overview.attendance_percentage}%
                    </div>
                    <div className="mt-1 text-xs text-[#766B63]">
                      {attendanceData?.summary?.present_days ?? overview.total_present} of {attendanceData?.summary?.total_working_days ?? overview.total_working_days} working days present
                    </div>
                  </div>

                  {/* Fee Balance */}
                  <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#766B63] uppercase">Fee Balance</span>
                      <div className="w-8 h-8 rounded-lg bg-[#B7791F]/10 text-[#B7791F] flex items-center justify-center">
                        <Receipt className="w-4 h-4" />
                      </div>
                    </div>
                    <div className={`mt-2 text-2xl font-bold ${overview.pending_fee_balance > 0 ? "text-[#B7791F]" : "text-[#387A54]"}`}>
                      {formatINR(overview.pending_fee_balance)}
                    </div>
                    <div className="mt-1 text-xs text-[#766B63]">
                      {overview.pending_fee_balance > 0 ? (
                        <button
                          onClick={() => setActiveTab("fees")}
                          className="text-[#6F4E37] font-semibold hover:underline"
                        >
                          Pay Due Installment Online →
                        </button>
                      ) : (
                        <span className="text-[#387A54] font-medium">All Dues Cleared</span>
                      )}
                    </div>
                  </div>

                  {/* Active Homework */}
                  <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#766B63] uppercase">Active Homework</span>
                      <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] text-[#6F4E37] flex items-center justify-center">
                        <BookOpen className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2 text-2xl font-bold text-[#29231F]">
                      {overview.recent_homework.length}
                    </div>
                    <div className="mt-1 text-xs text-[#766B63]">
                      Current assignments due this week
                    </div>
                  </div>

                  {/* Academic Standing */}
                  <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#766B63] uppercase">Exam Standing</span>
                      <div className="w-8 h-8 rounded-lg bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center">
                        <Award className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2 text-2xl font-bold text-[#4A3325]">
                      {overview.published_report_cards.length > 0 ? overview.published_report_cards[0].overall_grade : "A1"}
                    </div>
                    <div className="mt-1 text-xs text-[#766B63]">
                      {overview.published_report_cards.length > 0 ? `${overview.published_report_cards[0].percentage}% Mid-Term` : "Mid-Term Score: 90.2%"}
                    </div>
                  </div>
                </div>

                {/* Tab Navigation */}
                <div className="border-b border-[#E7DED5] flex items-center space-x-2 md:space-x-4 overflow-x-auto pb-1">
                  <button
                    onClick={() => setActiveTab("overview")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === "overview"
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
                    Attendance Record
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
                    onClick={() => setActiveTab("fees")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === "fees"
                        ? "border-[#6F4E37] text-[#6F4E37]"
                        : "border-transparent text-[#766B63] hover:text-[#29231F]"
                    }`}
                  >
                    <Receipt className="w-4 h-4" />
                    Fees & Online Pay
                    {overview.pending_fee_balance > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#B7791F]/10 text-[#B7791F] font-bold">
                        Due: {formatINR(overview.pending_fee_balance)}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab("messages")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === "messages"
                        ? "border-[#6F4E37] text-[#6F4E37]"
                        : "border-transparent text-[#766B63] hover:text-[#29231F]"
                    }`}
                  >
                    <Mail className="w-4 h-4" />
                    Teacher Messages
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
                    Family & Profile
                  </button>
                </div>

                {/* TAB 1: OVERVIEW & HOMEWORK */}
                {activeTab === "overview" && (
                  <div className="space-y-4">
                    {overview.recent_homework.length === 0 ? (
                      <div className="p-8 bg-white rounded-xl border border-[#E7DED5] text-center text-[#766B63]">
                        No homework assignments currently pending for {overview.student.class_name}.
                      </div>
                    ) : (
                      overview.recent_homework.map((hw) => (
                        <div
                          key={hw.id}
                          className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs hover:border-[#B08968] transition-all"
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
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
                            <div className="text-right shrink-0">
                              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                                Max Marks: {hw.max_marks}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB 2: ATTENDANCE RECORD */}
                {activeTab === "attendance" && (
                  <div className="space-y-6">
                    {/* Attendance Metric Counters */}
                    {attendanceData && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                          <span className="text-xs text-[#766B63]">Working Days</span>
                          <div className="text-xl font-bold text-[#29231F] mt-1">
                            {attendanceData.total_working_days ?? attendanceData.summary?.total_working_days ?? 0}
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                          <span className="text-xs text-[#387A54] font-medium">Present</span>
                          <div className="text-xl font-bold text-[#387A54] mt-1">
                            {attendanceData.present_days ?? attendanceData.summary?.present_days ?? 0}
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                          <span className="text-xs text-[#B54747] font-medium">Absent</span>
                          <div className="text-xl font-bold text-[#B54747] mt-1">
                            {attendanceData.absent_days ?? attendanceData.summary?.absent_days ?? 0}
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                          <span className="text-xs text-[#B7791F] font-medium">Late</span>
                          <div className="text-xl font-bold text-[#B7791F] mt-1">
                            {attendanceData.late_days ?? attendanceData.summary?.late_days ?? 0}
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] text-center">
                          <span className="text-xs text-[#4A3325] font-medium">Excused</span>
                          <div className="text-xl font-bold text-[#4A3325] mt-1">
                            {attendanceData.excused_days ?? attendanceData.summary?.excused_days ?? 0}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Date-wise Attendance Ledger */}
                    <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-base text-[#29231F]">
                            Daily Regularity for {overview.student.full_name}
                          </h3>
                          <p className="text-xs text-[#766B63]">
                            Official institutional attendance verified by class faculty.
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
                              <th className="py-2.5 px-3 font-semibold">Verified By</th>
                              <th className="py-2.5 px-3 font-semibold">Teacher Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {filteredAttendance.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-[#766B63]">
                                  No attendance entries found matching this status filter.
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
                  <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-bold text-base text-[#29231F]">
                          Weekly Schedule Matrix ({overview.student.class_name} - {overview.student.section_name || "A"})
                        </h3>
                        <p className="text-xs text-[#766B63]">
                          Official instructional timetable for {overview.student.full_name}.
                        </p>
                      </div>
                    </div>

                    {timetableData?.weekly_timetable && timetableData.weekly_timetable.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#FAF8F5] text-[#766B63] border-b border-[#E7DED5]">
                              <th className="py-2.5 px-3 font-semibold">Day</th>
                              <th className="py-2.5 px-3 font-semibold">Period</th>
                              <th className="py-2.5 px-3 font-semibold">Timing</th>
                              <th className="py-2.5 px-3 font-semibold">Subject</th>
                              <th className="py-2.5 px-3 font-semibold">Teacher</th>
                              <th className="py-2.5 px-3 font-semibold">Room</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {timetableData.weekly_timetable.map((slot: any) => (
                              <tr key={slot.id} className="hover:bg-[#FAF8F5]/60">
                                <td className="py-2.5 px-3 font-bold text-[#4A3325]">{slot.day_of_week}</td>
                                <td className="py-2.5 px-3 font-semibold text-[#29231F]">Period {slot.period_number}</td>
                                <td className="py-2.5 px-3 text-[#766B63]">{slot.start_time} - {slot.end_time}</td>
                                <td className="py-2.5 px-3 font-bold text-[#6F4E37]">{slot.subject_name}</td>
                                <td className="py-2.5 px-3 font-medium text-[#29231F]">{slot.teacher_name || "Staff Faculty"}</td>
                                <td className="py-2.5 px-3 text-[#766B63]">{slot.room_number || "Main Wing"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-8 text-center text-[#766B63] text-xs">
                        No published timetable entries available for this section yet.
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: EXAMINATIONS & REPORT CARDS */}
                {activeTab === "exams" && (
                  <div className="space-y-6">
                    {/* Date Sheet */}
                    <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                      <h3 className="font-bold text-base text-[#29231F] mb-3">
                        Upcoming CBSE Date Sheet ({overview.student.class_name})
                      </h3>
                      {overview.upcoming_exams.length === 0 ? (
                        <p className="text-xs text-[#766B63]">No scheduled examinations in the immediate calendar.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="bg-[#FAF8F5] text-xs font-semibold text-[#766B63] uppercase border-b border-[#E7DED5]">
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Subject</th>
                                <th className="py-2.5 px-3">Timing</th>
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
                      )}
                    </div>

                    {/* Published Report Cards */}
                    <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                      <h3 className="font-bold text-base text-[#29231F] mb-3">
                        Published Academic Performance Cards
                      </h3>
                      <div className="space-y-3">
                        {overview.published_report_cards.length === 0 ? (
                          <p className="text-xs text-[#766B63]">No published report cards for this scholar yet.</p>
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

                {/* TAB 5: FEES & ONLINE PAYMENT */}
                {activeTab === "fees" && (
                  <div className="space-y-6">
                    {/* Fee Summary */}
                    <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7DED5] pb-4">
                        <div>
                          <h3 className="font-bold text-base text-[#29231F]">
                            Fee Statement for {overview.student.full_name}
                          </h3>
                          <p className="text-xs text-[#766B63]">
                            Official tuition invoices and secure digital payment processing.
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-[#766B63]">Total Pending Balance:</span>
                          <div className={`text-2xl font-black ${feeStatement?.summary?.total_outstanding ? "text-[#B7791F]" : "text-[#387A54]"}`}>
                            {formatINR(feeStatement?.summary?.total_outstanding ?? overview.pending_fee_balance)}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Total Billed:</span>
                          <div className="font-bold text-sm text-[#29231F] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_billed)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Total Cleared:</span>
                          <div className="font-bold text-sm text-[#387A54] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_paid)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Approved Concessions:</span>
                          <div className="font-bold text-sm text-[#4A3325] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_discount)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Late Fees / Penalties:</span>
                          <div className="font-bold text-sm text-[#B54747] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_late_fee)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Issued Invoices with Instant Pay Button */}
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
                              <th className="p-3 text-right">Billed</th>
                              <th className="p-3 text-right">Paid</th>
                              <th className="p-3 text-right">Due Balance</th>
                              <th className="p-3 text-center">Status</th>
                              <th className="p-3 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {(!feeStatement?.invoices || feeStatement.invoices.length === 0) ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-[#766B63]">
                                  No invoices currently issued for this scholar.
                                </td>
                              </tr>
                            ) : (
                              feeStatement.invoices.map((inv) => (
                                <tr key={inv.id} className="hover:bg-[#FAF8F5]/60">
                                  <td className="p-3 font-mono font-medium text-[#4A3325]">{inv.invoice_number}</td>
                                  <td className="p-3 font-medium text-[#29231F]">{inv.title}</td>
                                  <td className="p-3 text-[#766B63]">{inv.due_date}</td>
                                  <td className="p-3 text-right">{formatINR(inv.total_amount)}</td>
                                  <td className="p-3 text-right text-[#387A54]">{formatINR(inv.paid_amount)}</td>
                                  <td className="p-3 text-right font-bold text-[#B7791F]">{formatINR(inv.due_amount)}</td>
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
                                        onClick={() => handleOpenPayModal(inv)}
                                        className="px-3 py-1 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 mx-auto"
                                      >
                                        <CreditCard className="w-3.5 h-3.5" />
                                        Pay Online
                                      </button>
                                    ) : (
                                      <span className="text-[11px] text-[#387A54] font-semibold">Settled</span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Official Payment Receipts */}
                    <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
                      <div className="px-5 py-4 border-b border-[#E7DED5] flex items-center justify-between">
                        <h4 className="font-bold text-sm text-[#29231F]">Payment Receipts & Audit History</h4>
                        <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] font-semibold text-[#766B63]">
                            <tr>
                              <th className="p-3">Receipt #</th>
                              <th className="p-3">Date</th>
                              <th className="p-3">Payment Instrument</th>
                              <th className="p-3">Bank Ref / UTR</th>
                              <th className="p-3 text-right">Amount Received</th>
                              <th className="p-3 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {(!feeStatement?.payments || feeStatement.payments.length === 0) ? (
                              <tr>
                                <td colSpan={6} className="p-8 text-center text-[#766B63]">
                                  No payment vouchers recorded yet.
                                </td>
                              </tr>
                            ) : (
                              feeStatement.payments.map((pm) => (
                                <tr key={pm.id} className="hover:bg-[#FAF8F5]/60">
                                  <td className="p-3 font-mono font-bold text-[#6F4E37]">{pm.receipt_number}</td>
                                  <td className="p-3 text-[#766B63]">{pm.payment_date}</td>
                                  <td className="p-3 font-medium text-[#29231F]">{pm.payment_method}</td>
                                  <td className="p-3 font-mono text-[#766B63]">{pm.transaction_reference || "—"}</td>
                                  <td className="p-3 text-right font-bold text-[#387A54]">+{formatINR(pm.amount)}</td>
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

                {/* TAB 6: MESSAGES & COMMUNICATIONS */}
                {activeTab === "messages" && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h2 className="text-base font-bold text-[#29231F]">
                            Faculty & School Correspondence
                          </h2>
                          <p className="text-xs text-[#766B63]">
                            Direct communications from subject educators, class in-charges, and administration.
                          </p>
                        </div>

                        <button
                          onClick={() => setShowComposeModal(true)}
                          className="px-4 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Message Faculty / School
                        </button>
                      </div>

                      {messages.length === 0 ? (
                        <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63] text-xs">
                          No messages recorded in your inbox.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#E7DED5]">
                          {messages.map((msg) => (
                            <div
                              key={msg.id}
                              className={`p-4 transition-all rounded-xl hover:bg-[#FAF8F5] ${
                                !msg.is_read ? "bg-[#FAF8F5]/80 font-medium" : ""
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3">
                                  <div
                                    className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                                      !msg.is_read ? "bg-[#6F4E37]" : "bg-transparent"
                                    }`}
                                  />
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-[#29231F] text-sm">
                                        {msg.sender_name}
                                      </span>
                                      <span className="text-[11px] text-[#766B63]">
                                        ({msg.sender_role})
                                      </span>
                                    </div>
                                    <h4 className="text-xs font-bold text-[#4A3325] mt-1">
                                      {msg.subject}
                                    </h4>
                                    <p className="text-xs text-[#766B63] mt-1 whitespace-pre-line">
                                      {msg.content}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-[11px] text-[#766B63] shrink-0">
                                  {new Date(msg.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 7: PARENT PROFILE & FAMILY LINKS */}
                {activeTab === "profile" && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-6">
                      <div className="flex items-center justify-between border-b border-[#E7DED5] pb-4">
                        <div>
                          <h2 className="text-base font-bold text-[#29231F]">
                            Parent & Guardian Profile
                          </h2>
                          <p className="text-xs text-[#766B63]">
                            Authorized contact parameters, residential address, and linked student records.
                          </p>
                        </div>

                        {!editProfileMode ? (
                          <button
                            onClick={() => setEditProfileMode(true)}
                            className="px-4 py-1.5 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 border border-[#E7DED5] text-[#4A3325] text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit Contact Info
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
                                <User className="w-4 h-4 text-[#6F4E37]" />
                                Personal Identity
                              </h4>
                              <div className="space-y-2 pt-2">
                                <div>
                                  <span className="text-[#766B63] block">Guardian Full Name</span>
                                  <strong className="text-[#29231F] text-sm">{parentProfile?.full_name || parentProfile?.name}</strong>
                                </div>
                                <div>
                                  <span className="text-[#766B63] block">Relationship</span>
                                  <strong className="text-[#29231F]">{parentProfile?.relationship_type || parentProfile?.relationship || "Father"}</strong>
                                </div>
                                <div>
                                  <span className="text-[#766B63] block">Occupation / Profession</span>
                                  <strong className="text-[#29231F]">{parentProfile?.occupation || "Software Executive"}</strong>
                                </div>
                              </div>
                            </div>

                            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                              <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                                <Phone className="w-4 h-4 text-[#6F4E37]" />
                                Contact Parameters
                              </h4>
                              <div className="space-y-2 pt-2">
                                <div>
                                  <span className="text-[#766B63] block">Primary Phone</span>
                                  <strong className="text-[#29231F]">{parentProfile?.phone || "—"}</strong>
                                </div>
                                <div>
                                  <span className="text-[#766B63] block">Alternate Emergency Phone</span>
                                  <strong className="text-[#29231F]">{parentProfile?.alternate_phone || "—"}</strong>
                                </div>
                                <div>
                                  <span className="text-[#766B63] block">Verified Email</span>
                                  <strong className="text-[#29231F]">{parentProfile?.email}</strong>
                                </div>
                                <div>
                                  <span className="text-[#766B63] block">Residential Address</span>
                                  <strong className="text-[#29231F]">{parentProfile?.address || "Sector 14 Dwarka, New Delhi"}</strong>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-3">
                              <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                                <GraduationCap className="w-4 h-4 text-[#387A54]" />
                                Linked Children Profiles ({children.length})
                              </h4>
                              <div className="space-y-2 pt-1">
                                {children.map((ch) => (
                                  <div
                                    key={ch.id}
                                    className="p-3 bg-white rounded-lg border border-[#E7DED5] flex items-center justify-between"
                                  >
                                    <div>
                                      <div className="font-bold text-[#29231F] text-xs">{ch.full_name}</div>
                                      <div className="text-[11px] text-[#766B63]">
                                        Class: {ch.class_name} - {ch.section_name} • Roll: {ch.roll_number || "—"}
                                      </div>
                                    </div>
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#387A54]/10 text-[#387A54] font-bold">
                                      Enrolled
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <form onSubmit={handleSaveProfile} className="max-w-md space-y-4">
                          <div>
                            <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                              Primary Phone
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
                              Alternate Phone Number
                            </label>
                            <input
                              type="text"
                              value={editAltPhone}
                              onChange={(e) => setEditAltPhone(e.target.value)}
                              placeholder="e.g. 9811223344"
                              className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                              Occupation
                            </label>
                            <input
                              type="text"
                              value={editOccupation}
                              onChange={(e) => setEditOccupation(e.target.value)}
                              placeholder="e.g. Software Consultant"
                              className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                              Residential Address
                            </label>
                            <textarea
                              rows={3}
                              value={editAddress}
                              onChange={(e) => setEditAddress(e.target.value)}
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
            ) : null}
          </>
        )}

        {/* ONLINE PAYMENT MODAL */}
        {showPayModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E7DED5] pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#6F4E37]" />
                  <h3 className="font-bold text-base text-[#29231F]">
                    Online Tuition Fee Settlement
                  </h3>
                </div>
                <button
                  onClick={() => setShowPayModal(false)}
                  className="p-1 rounded-md text-[#766B63] hover:bg-[#FAF8F5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#FAF8F5] p-3 rounded-xl border border-[#E7DED5] text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#766B63]">Invoice:</span>
                  <strong className="text-[#29231F] font-mono">{selectedInvoice.invoice_number}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#766B63]">Particulars:</span>
                  <strong className="text-[#29231F]">{selectedInvoice.title}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#766B63]">Total Billed:</span>
                  <span>₹{selectedInvoice.total_amount.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-[#B7791F] font-bold pt-1 border-t border-[#E7DED5]">
                  <span>Outstanding Due:</span>
                  <span>₹{selectedInvoice.due_amount.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <form onSubmit={handleProcessPayment} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Settlement Amount (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={selectedInvoice.due_amount}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-sm font-bold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Payment Gateway Instrument
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="UPI">UPI (Google Pay / PhonePe / BHIM)</option>
                    <option value="Net Banking">Net Banking (HDFC / SBI / ICICI / Axis)</option>
                    <option value="Credit Card">Credit Card (Visa / MasterCard / RuPay)</option>
                    <option value="Debit Card">Debit Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Transaction Remarks
                  </label>
                  <input
                    type="text"
                    value={payRemarks}
                    onChange={(e) => setPayRemarks(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPayModal(false)}
                    className="px-4 py-2 bg-[#FAF8F5] text-[#766B63] text-xs font-bold rounded-xl hover:bg-[#E8DCCF]/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processingPayment}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    {processingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Confirm & Authorize Payment
                  </button>
                </div>
              </form>
            </div>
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
                  documentSubtitle="Official Parent Gateway Electronic Receipt"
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
                    <span className="text-[#766B63]">Payment Instrument:</span>
                    <div className="font-semibold text-[#29231F]">{selectedReceipt.payment_method}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Transaction Ref / UTR:</span>
                    <div className="font-mono text-[#29231F]">{selectedReceipt.transaction_reference || "ONL-DIRECT-SETTLED"}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Remitted By:</span>
                    <div className="font-semibold text-[#29231F]">{parentProfile?.full_name || parentProfile?.name || "Verified Guardian"}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#387A54]/10 border border-[#387A54]/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase text-[#387A54]">Amount Received & Authoritatively Verified</span>
                    <div className="text-2xl font-black text-[#387A54] mt-0.5">₹{selectedReceipt.amount.toLocaleString("en-IN")}</div>
                  </div>
                  <span className="text-xs px-3 py-1 rounded-full font-bold bg-[#387A54] text-white">SETTLED IN FULL</span>
                </div>

                <InstitutionalDocumentFooter
                  preparedBy="MM School ERP Parent Gateway"
                  signatoryTitle="Accounts & Finance Officer"
                  notes="This is an authentic computer-generated payment receipt issued via MM School ERP. All fees collected are credited directly to the institution's designated operating account."
                />
              </div>
            </div>
          </div>
        )}

        {/* COMPOSE MESSAGE MODAL */}
        {showComposeModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E7DED5] pb-3">
                <h3 className="font-bold text-base text-[#29231F] flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#6F4E37]" />
                  Message Faculty / Administration
                </h3>
                <button
                  onClick={() => setShowComposeModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendMessage} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Select Faculty or Staff Member
                  </label>
                  <select
                    required
                    value={composeRecipientId}
                    onChange={(e) => setComposeRecipientId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="">Select recipient...</option>
                    {recipients.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.role}) - {r.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Subject / Concern
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Academic Inquiry regarding Term 1 performance..."
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Message Content
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Detail your inquiry or feedback..."
                    value={composeContent}
                    onChange={(e) => setComposeContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowComposeModal(false)}
                    className="px-4 py-2 bg-[#FAF8F5] text-[#766B63] text-xs font-bold rounded-xl hover:bg-[#E8DCCF]/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingMessage}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    {sendingMessage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Send Message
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
