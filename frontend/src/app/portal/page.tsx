"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  StudentPortalOverviewRecordData,
  HomeworkItemRecord,
  WeeklyTimetableGridData,
  StudentFeeStatementData,
} from "@/lib/api";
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
} from "lucide-react";
import Link from "next/link";

export default function StudentPortalPage() {
  const [overview, setOverview] = useState<StudentPortalOverviewRecordData | null>(null);
  const [timetable, setTimetable] = useState<WeeklyTimetableGridData | null>(null);
  const [feeStatement, setFeeStatement] = useState<StudentFeeStatementData | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Active view tab: "homework" | "timetable" | "exams" | "notices" | "fees"
  const [activeTab, setActiveTab] = useState<"homework" | "timetable" | "exams" | "notices" | "fees">("homework");

  // Homework Submission Modal
  const [selectedHomework, setSelectedHomework] = useState<HomeworkItemRecord | null>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      const data = await api.getStudentPortalOverview();
      setOverview(data);

      if (data && data.student.section_id) {
        const tt = await api.getTimetableGrid({ section_id: data.student.section_id }).catch(() => null);
        setTimetable(tt);
      }

      if (data && data.student.id) {
        const feeData = await api.getStudentFeeStatement(data.student.id).catch(() => null);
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
                  {overview.attendance_percentage}%
                </div>
                <div className="mt-1 text-xs text-[#766B63]">
                  {overview.total_present} of {overview.total_working_days} working days present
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
                Homework & Assignments ({overview.recent_homework.length})
              </button>

              <button
                onClick={() => setActiveTab("timetable")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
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
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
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
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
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
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 ${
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

            {/* TAB 2: TIMETABLE */}
            {activeTab === "timetable" && (
              <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs overflow-x-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-base text-[#29231F]">
                    Weekly Schedule Matrix ({overview.student.class_name} - {overview.student.section_name || "A"})
                  </h3>
                  <Link
                    href="/timetable"
                    className="text-xs text-[#6F4E37] font-semibold hover:underline"
                  >
                    View Master Timetable →
                  </Link>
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

            {/* TAB 3: EXAMINATIONS */}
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

                {/* Published Report Cards */}
                <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                  <h3 className="font-bold text-base text-[#29231F] mb-3">
                    Published Performance Cards
                  </h3>
                  <div className="space-y-3">
                    {overview.published_report_cards.map((rc) => (
                      <div
                        key={rc.id}
                        className="p-4 rounded-xl border border-[#E7DED5] bg-[#FAF8F5] flex items-center justify-between"
                      >
                        <div>
                          <span className="font-bold text-sm text-[#29231F]">{rc.exam_name}</span>
                          <div className="text-xs text-[#766B63] mt-0.5">
                            Grade: <strong className="text-[#387A54]">{rc.overall_grade}</strong> • Marks: <strong>{rc.total_marks_obtained}/{rc.total_max_marks} ({rc.percentage}%)</strong>
                          </div>
                        </div>
                        <Link
                          href="/examinations"
                          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors"
                        >
                          View Report Card
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: NOTICES */}
            {activeTab === "notices" && (
              <div className="space-y-4">
                {overview.recent_announcements.map((ann) => (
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
                ))}
              </div>
            )}
            {/* TAB 5: FEES & INVOICES */}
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
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {(!feeStatement?.invoices || feeStatement.invoices.length === 0) ? (
                          <tr>
                            <td colSpan={7} className="p-8 text-center text-[#766B63]">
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
              </div>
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
