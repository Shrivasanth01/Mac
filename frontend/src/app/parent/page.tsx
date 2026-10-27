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
} from "@/lib/api";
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
} from "lucide-react";
import Link from "next/link";

export default function ParentPortalPage() {
  const [children, setChildren] = useState<ChildSummaryRecord[]>([]);
  const [activeChildId, setActiveChildId] = useState<number>(0);
  const [overview, setOverview] = useState<ChildOverviewRecordData | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItemRecord[]>([]);
  const [feeStatement, setFeeStatement] = useState<StudentFeeStatementData | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [overviewLoading, setOverviewLoading] = useState(false);

  // Active view tab: "homework" | "attendance" | "exams" | "announcements" | "fees"
  const [activeTab, setActiveTab] = useState<"homework" | "attendance" | "exams" | "announcements" | "fees">("homework");

  // Load children list
  const loadParentData = async () => {
    try {
      setLoading(true);
      const [childList, annList] = await Promise.all([
        api.getParentChildren().catch(() => []),
        api.getAnnouncements({ audience: "Parents" }).catch(() => []),
      ]);
      setChildren(childList || []);
      setAnnouncements(annList || []);

      if (childList && childList.length > 0) {
        setActiveChildId(childList[0].id);
        await loadChildOverview(childList[0].id);
      }
    } catch (err: any) {
      console.error("Failed to load parent portal:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadChildOverview = async (studentId: number) => {
    try {
      setOverviewLoading(true);
      const [data, feeData] = await Promise.all([
        api.getChildOverview(studentId).catch(() => null),
        api.getStudentFeeStatement(studentId).catch(() => null),
      ]);
      setOverview(data);
      setFeeStatement(feeData);
    } catch (err: any) {
      console.error("Failed to load child overview:", err);
    } finally {
      setOverviewLoading(false);
    }
  };

  useEffect(() => {
    loadParentData();
  }, []);

  const handleSelectChild = (childId: number) => {
    setActiveChildId(childId);
    loadChildOverview(childId);
  };

  const formatINR = (val: number | undefined | null) => {
    if (val === undefined || val === null) return "₹0";
    return "₹" + val.toLocaleString("en-IN");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="border-b border-[#E7DED5] pb-5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
              Family Gateway & Parent Portal
            </span>
            <span className="text-xs text-[#766B63]">• Delhi Public International School</span>
          </div>
          <h1 className="text-2xl font-bold text-[#29231F] tracking-tight mt-1">
            Parent & Guardian Academic Center
          </h1>
          <p className="text-sm text-[#766B63] mt-0.5">
            Monitor real-time academic progression, daily attendance regularity, homework assignments, report cards, and fee status.
          </p>
        </div>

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
            <div className="bg-white rounded-2xl border border-[#E7DED5] p-4 shadow-xs">
              <div className="text-xs font-semibold text-[#766B63] uppercase tracking-wider mb-3">
                Linked Children ({children.length} Students)
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {children.map((child) => {
                  const isSelected = child.id === activeChildId;
                  return (
                    <button
                      key={child.id}
                      onClick={() => handleSelectChild(child.id)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${
                        isSelected
                          ? "bg-[#FAF8F5] border-[#6F4E37] shadow-xs"
                          : "bg-white border-[#E7DED5] hover:border-[#B08968]"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                          isSelected
                            ? "bg-[#6F4E37] text-white shadow-xs"
                            : "bg-[#E8DCCF] text-[#4A3325]"
                        }`}
                      >
                        {child.full_name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[#29231F] flex items-center gap-2">
                          {child.full_name}
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-[#387A54]" />
                          )}
                        </div>
                        <div className="text-xs text-[#766B63]">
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
                      {overview.attendance_percentage}%
                    </div>
                    <div className="mt-1 text-xs text-[#766B63]">
                      {overview.total_present} of {overview.total_working_days} working days present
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
                        <Link href="/fees" className="text-[#6F4E37] font-semibold hover:underline">
                          Pay Due Installment →
                        </Link>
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
                <div className="border-b border-[#E7DED5] flex items-center space-x-4">
                  <button
                    onClick={() => setActiveTab("homework")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
                      activeTab === "homework"
                        ? "border-[#6F4E37] text-[#6F4E37]"
                        : "border-transparent text-[#766B63] hover:text-[#29231F]"
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    Homework & Daily Tasks ({overview.recent_homework.length})
                  </button>

                  <button
                    onClick={() => setActiveTab("exams")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
                      activeTab === "exams"
                        ? "border-[#6F4E37] text-[#6F4E37]"
                        : "border-transparent text-[#766B63] hover:text-[#29231F]"
                    }`}
                  >
                    <Award className="w-4 h-4" />
                    Examinations & Published Report Cards
                  </button>

                  <button
                    onClick={() => setActiveTab("announcements")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
                      activeTab === "announcements"
                        ? "border-[#6F4E37] text-[#6F4E37]"
                        : "border-transparent text-[#766B63] hover:text-[#29231F]"
                    }`}
                  >
                    <Megaphone className="w-4 h-4" />
                    Parent Circulars & Notices ({announcements.length})
                  </button>

                  <button
                    onClick={() => setActiveTab("fees")}
                    className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
                      activeTab === "fees"
                        ? "border-[#6F4E37] text-[#6F4E37]"
                        : "border-transparent text-[#766B63] hover:text-[#29231F]"
                    }`}
                  >
                    <Receipt className="w-4 h-4" />
                    Fees & Invoices
                    {overview.pending_fee_balance > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#B7791F]/10 text-[#B7791F] font-bold">
                        Due: {formatINR(overview.pending_fee_balance)}
                      </span>
                    )}
                  </button>
                </div>

                {/* TAB 1: HOMEWORK */}
                {activeTab === "homework" && (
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

                {/* TAB 2: EXAMINATIONS & REPORT CARDS */}
                {activeTab === "exams" && (
                  <div className="space-y-6">
                    {/* Upcoming Exam Schedule */}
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
                        Official Published Report Cards
                      </h3>
                      {overview.published_report_cards.length === 0 ? (
                        <p className="text-xs text-[#766B63]">No published report cards currently available.</p>
                      ) : (
                        <div className="space-y-3">
                          {overview.published_report_cards.map((rc) => (
                            <div
                              key={rc.id}
                              className="p-4 rounded-xl border border-[#E7DED5] bg-[#FAF8F5] flex items-center justify-between"
                            >
                              <div>
                                <span className="font-bold text-sm text-[#29231F]">{rc.exam_name}</span>
                                <div className="text-xs text-[#766B63] mt-0.5">
                                  Overall Grade: <strong className="text-[#387A54]">{rc.overall_grade}</strong> • Score: <strong>{rc.percentage}%</strong> ({rc.total_marks_obtained}/{rc.total_max_marks})
                                </div>
                              </div>
                              <Link
                                href="/examinations"
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors"
                              >
                                View Report Card
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 3: ANNOUNCEMENTS */}
                {activeTab === "announcements" && (
                  <div className="space-y-4">
                    {announcements.length === 0 ? (
                      <div className="p-8 bg-white rounded-xl border border-[#E7DED5] text-center text-[#766B63]">
                        No parent circulars posted yet.
                      </div>
                    ) : (
                      announcements.map((ann) => (
                        <div
                          key={ann.id}
                          className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs"
                        >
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

                {/* TAB 4: FEES & INVOICES */}
                {activeTab === "fees" && (
                  <div className="space-y-6">
                    {/* Fee Summary */}
                    <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7DED5] pb-4">
                        <div>
                          <h3 className="font-bold text-base text-[#29231F]">
                            {overview.student.full_name}'s Fee Account
                          </h3>
                          <p className="text-xs text-[#766B63]">
                            Official institutional billing ledger, paid receipts, and online settlement.
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-[#766B63]">Net Outstanding Balance:</span>
                          <div className={`text-2xl font-black ${feeStatement?.summary?.total_outstanding ? "text-[#B7791F]" : "text-[#387A54]"}`}>
                            {formatINR(feeStatement?.summary?.total_outstanding || overview.pending_fee_balance)}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Total Billed:</span>
                          <div className="font-bold text-sm text-[#29231F] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_billed || overview.total_invoiced)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Total Realized:</span>
                          <div className="font-bold text-sm text-[#387A54] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_paid || overview.total_paid)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Concessions Granted:</span>
                          <div className="font-bold text-sm text-[#4A3325] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_discount || 0)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]">
                          <span className="text-[#766B63]">Late Fees / Surcharges:</span>
                          <div className="font-bold text-sm text-[#B54747] mt-0.5">
                            {formatINR(feeStatement?.summary?.total_late_fee || 0)}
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
                              <th className="p-3 text-right">Billed</th>
                              <th className="p-3 text-right">Paid</th>
                              <th className="p-3 text-right">Balance Due</th>
                              <th className="p-3 text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {(!feeStatement?.invoices || feeStatement.invoices.length === 0) ? (
                              <tr>
                                <td colSpan={7} className="p-8 text-center text-[#766B63]">
                                  No fee invoices currently issued for {overview.student.full_name}.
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
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Official Receipts */}
                    <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
                      <div className="px-5 py-4 border-b border-[#E7DED5] flex items-center justify-between">
                        <h4 className="font-bold text-sm text-[#29231F]">Confirmed Payment Receipts</h4>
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
                                  No fee payment receipts on file yet.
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
                                      Receipt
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
              </div>
            ) : null}

            {/* RECEIPT PRINT MODAL */}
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
                    <div className="text-center border-b-2 border-[#4A3325] pb-5">
                      <h2 className="text-xl font-black text-[#29231F] uppercase">
                        Delhi Public International School
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        CBSE Affiliated Institution • Sector 14, Dwarka, New Delhi - 110078
                      </p>
                      <div className="inline-block mt-3 px-4 py-1 rounded-full text-xs font-bold uppercase bg-[#E8DCCF] text-[#4A3325]">
                        Official Fee Payment Receipt
                      </div>
                    </div>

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
                        <div className="font-bold text-sm text-[#29231F]">{selectedReceipt.student_name || overview?.student.full_name}</div>
                      </div>
                      <div>
                        <span className="text-[#766B63]">Payment Method:</span>
                        <div className="font-semibold text-[#29231F]">{selectedReceipt.payment_method}</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#387A54]/10 border border-[#387A54]/30 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold uppercase text-[#387A54]">Amount Received</span>
                        <div className="text-2xl font-black text-[#387A54] mt-0.5">{formatINR(selectedReceipt.amount)}</div>
                      </div>
                      <span className="text-xs px-3 py-1 rounded-full font-bold bg-[#387A54] text-white">PAID IN FULL</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
