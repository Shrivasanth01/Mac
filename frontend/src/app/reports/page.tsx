"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/components/ui";
import {
  reportsApi,
  ExecutiveAnalytics,
  Student360Analytics,
  AcademicReportData,
  AttendanceReportData,
  FinancialReportData,
  ReportLogItem,
  ScheduledReportItem,
  api,
  ClassItem,
  StudentItem,
} from "@/lib/api";
import {
  BarChart3,
  TrendingUp,
  FileSpreadsheet,
  FileText,
  Download,
  Printer,
  Calendar,
  Users,
  GraduationCap,
  IndianRupee,
  Bus,
  BookOpen,
  Building2,
  Boxes,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Plus,
  Play,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ChevronRight,
  Award,
  Layers,
  ArrowUpRight,
  ShieldAlert,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

const THEME = {
  primary: "#795548",
  dark: "#4E342E",
  secondary: "#A1887F",
  light: "#EFEBE7",
  cream: "#FAF8F6",
  accent: "#8D6E63",
  success: "#2E7D32",
  warning: "#ED6C02",
  danger: "#D32F2F",
};

const CHART_COLORS = [
  "#795548",
  "#A1887F",
  "#4E342E",
  "#8D6E63",
  "#D7CCC8",
  "#5D4037",
  "#3E2723",
];

export default function ReportsAnalyticsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<
    "overview" | "academics" | "attendance" | "finance" | "student360" | "modules" | "exports"
  >("overview");

  // State
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Datasets
  const [executive, setExecutive] = useState<ExecutiveAnalytics | null>(null);
  const [academicData, setAcademicData] = useState<AcademicReportData | null>(null);
  const [attendanceData, setAttendanceData] = useState<AttendanceReportData | null>(null);
  const [financialData, setFinancialData] = useState<FinancialReportData | null>(null);
  const [reportLogs, setReportLogs] = useState<ReportLogItem[]>([]);
  const [scheduledReports, setScheduledReports] = useState<ScheduledReportItem[]>([]);

  // Student 360 selector state
  const [studentsList, setStudentsList] = useState<StudentItem[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [student360, setStudent360] = useState<Student360Analytics | null>(null);
  const [loading360, setLoading360] = useState(false);

  // New Schedule Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    title: "",
    report_type: "executive",
    frequency: "Weekly",
    export_format: "PDF",
    recipient_role: "principal",
    recipient_emails: "",
  });

  // Load Initial Data
  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [execData, classesData, logsData, schedData, stusData] = await Promise.all([
        reportsApi.getExecutiveAnalytics(),
        api.getClasses().catch(() => []),
        reportsApi.getHistory(30).catch(() => []),
        reportsApi.getScheduledReports().catch(() => []),
        api.getStudents().catch(() => []),
      ]);

      setExecutive(execData);
      setClasses(classesData || []);
      setReportLogs(logsData || []);
      setScheduledReports(schedData || []);
      setStudentsList(stusData || []);

      if (stusData && stusData.length > 0 && !selectedStudentId) {
        setSelectedStudentId(stusData[0].id);
        loadStudent360(stusData[0].id);
      }
    } catch (err) {
      console.error("Failed to load initial analytics data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Lazy tab data loaders
  useEffect(() => {
    if (activeTab === "academics" && !academicData) {
      const cid = selectedClassId ? parseInt(selectedClassId) : undefined;
      reportsApi.getAcademicReport({ class_id: cid }).then(setAcademicData).catch(console.error);
    } else if (activeTab === "attendance" && !attendanceData) {
      reportsApi.getAttendanceReport({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        class_id: selectedClassId ? parseInt(selectedClassId) : undefined,
      }).then(setAttendanceData).catch(console.error);
    } else if (activeTab === "finance" && !financialData) {
      reportsApi.getFinancialReport({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }).then(setFinancialData).catch(console.error);
    }
  }, [activeTab, selectedClassId, startDate, endDate]);

  const loadStudent360 = async (studentId: number) => {
    try {
      setLoading360(true);
      const data = await reportsApi.getStudent360(studentId);
      setStudent360(data);
    } catch (err) {
      console.error("Failed to fetch Student 360", err);
    } finally {
      setLoading360(false);
    }
  };

  const handleExport = async (reportType: string, format: string) => {
    try {
      setDownloading(true);
      await reportsApi.triggerDownload(reportType, format, {
        class_id: selectedClassId ? parseInt(selectedClassId) : undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      // Refresh logs
      const updatedLogs = await reportsApi.getHistory(30);
      setReportLogs(updatedLogs);
      toast.success(`${reportType.toUpperCase()} ${format} export generated successfully.`);
    } catch (err) {
      console.error("Export download failed", err);
      toast.error("Export generation failed. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchedule.title) return;
    try {
      await reportsApi.createScheduledReport(newSchedule);
      setShowScheduleModal(false);
      setNewSchedule({
        title: "",
        report_type: "executive",
        frequency: "Weekly",
        export_format: "PDF",
        recipient_role: "principal",
        recipient_emails: "",
      });
      const updated = await reportsApi.getScheduledReports();
      setScheduledReports(updated);
      toast.success("Automated report schedule created.");
    } catch (err) {
      console.error("Failed to create scheduled report", err);
      toast.error("Failed to create scheduled report.");
    }
  };

  const handleToggleSchedule = async (id: number) => {
    try {
      await reportsApi.toggleScheduledReport(id);
      const updated = await reportsApi.getScheduledReports();
      setScheduledReports(updated);
      toast.info("Report schedule status updated.");
    } catch (err) {
      console.error("Failed to toggle schedule", err);
      toast.error("Failed to update report schedule.");
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    if (!confirm("Are you sure you want to remove this scheduled report?")) return;
    try {
      await reportsApi.deleteScheduledReport(id);
      setScheduledReports((prev) => prev.filter((s) => s.id !== id));
      toast.success("Scheduled report removed.");
    } catch (err) {
      console.error("Failed to delete schedule", err);
      toast.error("Failed to remove scheduled report.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Print Stylesheet */}
        <style jsx global>{`
          @media print {
            aside, header, nav, .no-print {
              display: none !important;
            }
            body {
              background: #fff !important;
              color: #000 !important;
            }
            .print-container {
              padding: 0 !important;
              margin: 0 !important;
              width: 100% !important;
            }
          }
        `}</style>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#EFEBE7]">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-[#EFEBE7] text-[#4E342E]">
                Phase 9 Institutional Suite
              </span>
              <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700">
                Live Data Reconciled
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-[#4E342E] mt-1.5 flex items-center gap-2">
              <BarChart3 className="w-8 h-8 text-[#795548]" />
              Institutional Analytics & Reports Hub
            </h1>
            <p className="text-sm text-[#8D6E63] mt-1">
              Multi-dimensional operational analytics, CBSE academic metrics, fee reconciliations, and native file exports.
            </p>
          </div>

          {/* Quick Action Export Buttons */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={() => handleExport(activeTab === "overview" ? "students" : activeTab, "xlsx")}
              disabled={downloading}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Excel
            </button>
            <button
              onClick={() => handleExport(activeTab === "overview" ? "finance" : activeTab, "pdf")}
              disabled={downloading}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#4E342E] text-white hover:bg-[#3E2723] transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              Download PDF
            </button>
            <button
              onClick={() => handleExport(activeTab === "overview" ? "students" : activeTab, "csv")}
              disabled={downloading}
              className="px-3 py-2 text-xs font-medium rounded-lg bg-[#EFEBE7] text-[#4E342E] hover:bg-[#D7CCC8] transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[#A1887F] text-[#4E342E] hover:bg-[#FAF8F6] transition flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>

        {/* Global Filter Bar */}
        <div className="no-print bg-[#FAF8F6] p-4 rounded-xl border border-[#EFEBE7] flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4E342E]">
              <Filter className="w-4 h-4 text-[#795548]" />
              <span>Filters:</span>
            </div>

            {/* Class filter */}
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-[#D7CCC8] rounded-lg text-[#4E342E] focus:outline-none focus:ring-1 focus:ring-[#795548]"
            >
              <option value="">All Classes (School-wide)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Date Range */}
            <div className="flex items-center gap-1 text-xs text-[#8D6E63]">
              <span>From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1 text-xs bg-white border border-[#D7CCC8] rounded-lg text-[#4E342E] focus:outline-none"
              />
              <span>To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1 text-xs bg-white border border-[#D7CCC8] rounded-lg text-[#4E342E] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadInitialData}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#795548] hover:bg-[#EFEBE7] transition flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="no-print border-b border-[#EFEBE7] flex items-center gap-1 overflow-x-auto pb-1">
          {[
            { id: "overview", label: "Executive Overview", icon: LayoutDashboardIcon },
            { id: "academics", label: "Academic Reports", icon: GraduationCap },
            { id: "attendance", label: "Attendance Reports", icon: CheckCircle2 },
            { id: "finance", label: "Financial Reconciliation", icon: IndianRupee },
            { id: "student360", label: "Student 360° View", icon: Users },
            { id: "modules", label: "Module Analytics (Phase 8)", icon: Layers },
            { id: "exports", label: "Export Center & Schedules", icon: Download },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition flex items-center gap-2 whitespace-nowrap border-b-2 ${
                  isActive
                    ? "border-[#4E342E] text-[#4E342E] bg-white shadow-xs font-bold"
                    : "border-transparent text-[#8D6E63] hover:text-[#4E342E] hover:bg-[#FAF8F6]"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#795548]" : "text-[#A1887F]"}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="py-16 text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#795548]" />
            <p className="text-sm text-[#8D6E63] mt-2 font-medium">
              Reconciling institutional datasets and aggregating real-time analytics...
            </p>
          </div>
        )}

        {/* --------------------------------------------------------------------- */}
        {/* TAB 1: EXECUTIVE OVERVIEW */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "overview" && executive && (
          <div className="space-y-6">
            {/* Top Multi-dimensional KPI Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <KpiCard
                title="Enrolled Students"
                value={executive.students.total_enrolled.toLocaleString()}
                subtitle={`${executive.students.active_students} Active • ${executive.students.newly_admitted_count} New`}
                icon={GraduationCap}
                highlight
              />
              <KpiCard
                title="Staff & Faculty"
                value={executive.staff.total_teachers.toString()}
                subtitle={`Ratio ${executive.staff.teacher_to_student_ratio} • ${executive.staff.staff_attendance_pct}% Today`}
                icon={Users}
              />
              <KpiCard
                title="Student Attendance"
                value={`${executive.attendance.today_attendance_pct}%`}
                subtitle={`${executive.attendance.today_present} Present • ${executive.attendance.today_absent} Absent`}
                icon={CheckCircle2}
              />
              <KpiCard
                title="Fees Collected"
                value={`₹${(executive.finance.total_amount_collected / 100000).toFixed(2)}L`}
                subtitle={`${executive.finance.collection_percentage}% Rate • Net Received`}
                icon={IndianRupee}
              />
              <KpiCard
                title="Academic Pass Rate"
                value={`${executive.academics.overall_pass_percentage}%`}
                subtitle={`Avg: ${executive.academics.average_score_pct}% • CBSE Standard`}
                icon={Award}
              />
              <KpiCard
                title="Phase 8 Operations"
                value={`${executive.modules.transport_occupancy_rate}%`}
                subtitle={`Fleet Occupancy • ${executive.modules.total_books} Books`}
                icon={Layers}
              />
            </div>

            {/* Visual Analytics Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 1. Six-Month Student Attendance Trajectory */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#4E342E]">Attendance Progression Trend</h3>
                    <p className="text-xs text-[#8D6E63]">6-Month Rolling Average Attendance Rate (%)</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                    Target: 95%
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={executive.attendance.monthly_trend}>
                      <defs>
                        <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={THEME.primary} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={THEME.primary} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEBE7" />
                      <XAxis dataKey="name" stroke="#8D6E63" fontSize={12} />
                      <YAxis domain={[80, 100]} stroke="#8D6E63" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#4E342E",
                          borderRadius: "8px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke={THEME.primary}
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#attGrad)"
                        name="Attendance %"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 2. Reconciled Fee Collection by Category */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#4E342E]">Fee Revenue by Category</h3>
                    <p className="text-xs text-[#8D6E63]">Reconciled Net Collected Funds (₹)</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#EFEBE7] text-[#4E342E]">
                    Net: ₹{executive.finance.total_amount_collected.toLocaleString()}
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={executive.finance.category_breakdown}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEBE7" />
                      <XAxis dataKey="name" stroke="#8D6E63" fontSize={11} />
                      <YAxis stroke="#8D6E63" fontSize={11} />
                      <Tooltip
                        formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, "Collected"]}
                        contentStyle={{
                          backgroundColor: "#4E342E",
                          borderRadius: "8px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="value" fill={THEME.primary} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 3. Class-wise Enrollment Breakdown */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#4E342E]">Student Enrollment by Class</h3>
                    <p className="text-xs text-[#8D6E63]">Active Student Population Distribution</p>
                  </div>
                  <span className="text-xs font-semibold text-[#8D6E63]">
                    Total: {executive.students.total_enrolled}
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={executive.students.by_class}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEBE7" />
                      <XAxis dataKey="name" stroke="#8D6E63" fontSize={11} />
                      <YAxis stroke="#8D6E63" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#4E342E",
                          borderRadius: "8px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="value" fill={THEME.secondary} radius={[4, 4, 0, 0]} name="Students" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 4. CBSE Grade Performance Distribution */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#4E342E]">Academic Grade Distribution</h3>
                    <p className="text-xs text-[#8D6E63]">CBSE 9-Point Grading Performance Standard</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                    CBSE Scale
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={executive.academics.grade_distribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEBE7" />
                      <XAxis dataKey="name" stroke="#8D6E63" fontSize={12} />
                      <YAxis stroke="#8D6E63" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#4E342E",
                          borderRadius: "8px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="value" fill={THEME.dark} radius={[4, 4, 0, 0]} name="Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Admission Pipeline Funnel */}
            <div className="bg-[#FAF8F6] p-5 rounded-xl border border-[#EFEBE7]">
              <h3 className="text-sm font-bold text-[#4E342E] mb-1">Admissions Conversion Funnel</h3>
              <p className="text-xs text-[#8D6E63] mb-4">From Initial Enquiry to Verified Enrollment</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {executive.students.admission_funnel.map((step, idx) => (
                  <div key={idx} className="bg-white p-3 rounded-lg border border-[#EFEBE7] text-center">
                    <span className="text-xs font-semibold text-[#8D6E63]">{step.name}</span>
                    <p className="text-xl font-bold text-[#4E342E] mt-1">{step.value}</p>
                    <span className="text-[10px] text-emerald-600 font-medium">Stage {idx + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------------- */}
        {/* TAB 2: ACADEMIC REPORTS */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "academics" && academicData && (
          <div className="space-y-6">
            {/* Header Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63] font-medium">Evaluated Students</span>
                <p className="text-2xl font-bold text-[#4E342E] mt-1">
                  {academicData.total_students_evaluated}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63] font-medium">Overall Pass Rate</span>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  {academicData.pass_percentage}%
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63] font-medium">Institutional Average</span>
                <p className="text-2xl font-bold text-[#4E342E] mt-1">
                  {academicData.overall_average}%
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63] font-medium">Academic Year</span>
                <p className="text-2xl font-bold text-[#795548] mt-1">
                  {academicData.academic_year}
                </p>
              </div>
            </div>

            {/* Class-wise Academic Performance Table */}
            <div className="bg-white rounded-xl border border-[#EFEBE7] overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[#EFEBE7] bg-[#FAF8F6] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#4E342E]">Class & Grade Level Performance</h3>
                <span className="text-xs text-[#8D6E63]">{academicData.class_summaries.length} Classes Evaluated</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Class / Grade</th>
                      <th className="py-2.5 px-4 font-semibold">Enrolled / Evaluated</th>
                      <th className="py-2.5 px-4 font-semibold">Average Score</th>
                      <th className="py-2.5 px-4 font-semibold">Pass Percentage</th>
                      <th className="py-2.5 px-4 font-semibold">CBSE Standing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE7]">
                    {academicData.class_summaries.map((cls) => (
                      <tr key={cls.class_id} className="hover:bg-[#FAF8F6]">
                        <td className="py-3 px-4 font-semibold text-[#4E342E]">{cls.class_name}</td>
                        <td className="py-3 px-4 text-[#4E342E]">{cls.total_students} Students</td>
                        <td className="py-3 px-4 font-bold text-[#795548]">{cls.average_percentage}%</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              cls.pass_percentage >= 90
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {cls.pass_percentage}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#8D6E63]">
                          {cls.pass_percentage >= 95 ? "Exemplary" : cls.pass_percentage >= 85 ? "Proficient" : "Satisfactory"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Performers and Students Requiring Support */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Honor Roll / Toppers */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <Award className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-[#4E342E]">Institutional Honor Roll (Top 10)</h3>
                </div>
                <div className="divide-y divide-[#EFEBE7]">
                  {academicData.top_performers.map((stu) => (
                    <div key={stu.student_id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-5 h-5 rounded-full bg-[#EFEBE7] text-[#4E342E] font-bold flex items-center justify-center text-[10px]">
                          {stu.rank}
                        </span>
                        <div>
                          <p className="font-semibold text-[#4E342E]">{stu.student_name}</p>
                          <p className="text-[11px] text-[#8D6E63]">
                            {stu.class_name} • {stu.admission_number}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-emerald-700">{stu.percentage}%</span>
                        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-800 font-semibold">
                          {stu.grade}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Students Requiring Academic Support */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldAlert className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-[#4E342E]">Academic Intervention Monitor</h3>
                </div>
                <p className="text-xs text-[#8D6E63] mb-3">
                  Students eligible for remedial sessions and teacher mentoring.
                </p>
                <div className="divide-y divide-[#EFEBE7]">
                  {academicData.students_requiring_attention.length === 0 ? (
                    <p className="text-xs text-emerald-700 py-4 text-center">
                      All evaluated students currently meet the academic threshold!
                    </p>
                  ) : (
                    academicData.students_requiring_attention.map((stu) => (
                      <div key={stu.student_id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-[#4E342E]">{stu.student_name}</p>
                          <p className="text-[11px] text-[#8D6E63]">
                            {stu.class_name} • {stu.admission_number}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-amber-700">{stu.percentage}%</span>
                          <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-800 font-semibold">
                            Intervention
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------------- */}
        {/* TAB 3: ATTENDANCE REPORTS */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "attendance" && attendanceData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Overall Attendance Rate</span>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  {attendanceData.overall_attendance_pct}%
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Total Present Marks</span>
                <p className="text-2xl font-bold text-[#4E342E] mt-1">
                  {attendanceData.total_present_count}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Total Absent Marks</span>
                <p className="text-2xl font-bold text-[#D32F2F] mt-1">
                  {attendanceData.total_absent_count}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Late Arrivals</span>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {attendanceData.total_late_count}
                </p>
              </div>
            </div>

            {/* Class Attendance Register Summary */}
            <div className="bg-white rounded-xl border border-[#EFEBE7] overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[#EFEBE7] bg-[#FAF8F6]">
                <h3 className="text-sm font-bold text-[#4E342E]">Class Attendance Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Class</th>
                      <th className="py-2.5 px-4 font-semibold">Records Audited</th>
                      <th className="py-2.5 px-4 font-semibold">Present</th>
                      <th className="py-2.5 px-4 font-semibold">Absent</th>
                      <th className="py-2.5 px-4 font-semibold">Attendance Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE7]">
                    {attendanceData.class_attendance_summary.map((c) => (
                      <tr key={c.class_id} className="hover:bg-[#FAF8F6]">
                        <td className="py-3 px-4 font-semibold text-[#4E342E]">{c.class_name}</td>
                        <td className="py-3 px-4 text-[#8D6E63]">{c.total_records}</td>
                        <td className="py-3 px-4 text-emerald-700 font-semibold">{c.present_count}</td>
                        <td className="py-3 px-4 text-[#D32F2F] font-semibold">{c.absent_count}</td>
                        <td className="py-3 px-4 font-bold text-[#795548]">{c.attendance_percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Chronic Absenteeism Monitor (< 85%) */}
            <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-[#4E342E]">Chronic Absenteeism Register (&lt; 85%)</h3>
              </div>
              <p className="text-xs text-[#8D6E63] mb-4">
                Students requiring parent consultation regarding mandatory CBSE attendance thresholds.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Student Name</th>
                      <th className="py-2 px-3 font-semibold">Admission No</th>
                      <th className="py-2 px-3 font-semibold">Class</th>
                      <th className="py-2 px-3 font-semibold">Days Absent</th>
                      <th className="py-2 px-3 font-semibold">Attendance Rate</th>
                      <th className="py-2 px-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE7]">
                    {attendanceData.chronic_absentees.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-emerald-700">
                          No chronic absentees recorded during this period!
                        </td>
                      </tr>
                    ) : (
                      attendanceData.chronic_absentees.map((s) => (
                        <tr key={s.student_id} className="hover:bg-[#FAF8F6]">
                          <td className="py-2.5 px-3 font-semibold text-[#4E342E]">{s.student_name}</td>
                          <td className="py-2.5 px-3 text-[#8D6E63]">{s.admission_number}</td>
                          <td className="py-2.5 px-3 text-[#4E342E]">{s.class_name}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#D32F2F]">{s.absent_days} Days</td>
                          <td className="py-2.5 px-3 font-bold text-amber-700">{s.attendance_percentage}%</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-red-50 text-red-700 font-semibold">
                              Action Required
                            </span>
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

        {/* --------------------------------------------------------------------- */}
        {/* TAB 4: FINANCIAL RECONCILIATION */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "finance" && financialData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Fees Assigned</span>
                <p className="text-2xl font-bold text-[#4E342E] mt-1">
                  ₹{financialData.total_assigned.toLocaleString()}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Net Collected</span>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  ₹{financialData.total_collected.toLocaleString()}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Outstanding Dues</span>
                <p className="text-2xl font-bold text-[#D32F2F] mt-1">
                  ₹{financialData.total_outstanding.toLocaleString()}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EFEBE7]">
                <span className="text-xs text-[#8D6E63]">Collection Efficiency</span>
                <p className="text-2xl font-bold text-[#795548] mt-1">
                  {financialData.collection_rate_pct}%
                </p>
              </div>
            </div>

            {/* Overdue Invoices Aging Schedule */}
            <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
              <h3 className="text-sm font-bold text-[#4E342E] mb-3">Receivables Aging Schedule</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {financialData.overdue_invoices_aging.map((b, idx) => (
                  <div key={idx} className="bg-[#FAF8F6] p-4 rounded-lg border border-[#EFEBE7]">
                    <span className="text-xs font-semibold text-[#8D6E63]">{b.bucket}</span>
                    <p className="text-xl font-bold text-[#4E342E] mt-1">₹{b.total_amount.toLocaleString()}</p>
                    <p className="text-[11px] text-[#8D6E63] mt-0.5">{b.invoice_count} Invoices Overdue</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Collections Audit */}
            <div className="bg-white rounded-xl border border-[#EFEBE7] overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[#EFEBE7] bg-[#FAF8F6]">
                <h3 className="text-sm font-bold text-[#4E342E]">Category Collection Audit</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Category</th>
                      <th className="py-2.5 px-4 font-semibold">Assigned (₹)</th>
                      <th className="py-2.5 px-4 font-semibold">Collected (₹)</th>
                      <th className="py-2.5 px-4 font-semibold">Outstanding (₹)</th>
                      <th className="py-2.5 px-4 font-semibold">Recovery Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE7]">
                    {financialData.category_collections.map((cat, idx) => (
                      <tr key={idx} className="hover:bg-[#FAF8F6]">
                        <td className="py-3 px-4 font-semibold text-[#4E342E]">{cat.category}</td>
                        <td className="py-3 px-4 text-[#8D6E63]">₹{cat.assigned_amount.toLocaleString()}</td>
                        <td className="py-3 px-4 text-emerald-700 font-semibold">₹{cat.collected_amount.toLocaleString()}</td>
                        <td className="py-3 px-4 text-[#D32F2F] font-semibold">₹{cat.outstanding_amount.toLocaleString()}</td>
                        <td className="py-3 px-4 font-bold text-[#795548]">{cat.collection_percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------------- */}
        {/* TAB 5: STUDENT 360° VIEW */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "student360" && (
          <div className="space-y-6">
            {/* Student Search & Selector */}
            <div className="no-print bg-white p-4 rounded-xl border border-[#EFEBE7] flex flex-wrap items-center gap-4">
              <span className="text-xs font-semibold text-[#4E342E]">Select Student Profile:</span>
              <select
                value={selectedStudentId || ""}
                onChange={(e) => {
                  const id = parseInt(e.target.value);
                  setSelectedStudentId(id);
                  loadStudent360(id);
                }}
                className="px-3 py-1.5 text-xs bg-[#FAF8F6] border border-[#D7CCC8] rounded-lg text-[#4E342E] font-medium"
              >
                {studentsList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.first_name} {s.last_name || ""} ({s.admission_number})
                  </option>
                ))}
              </select>
            </div>

            {loading360 && (
              <div className="py-12 text-center text-[#8D6E63]">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#795548]" />
                <p className="text-xs mt-2">Loading 360° student record...</p>
              </div>
            )}

            {!loading360 && student360 && (
              <div className="space-y-6">
                {/* Student Hero Banner */}
                <div className="bg-gradient-to-r from-[#4E342E] to-[#795548] text-white p-6 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-white/20 rounded">
                        {student360.admission_number}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/30 text-emerald-200 rounded">
                        Active Enrolled
                      </span>
                    </div>
                    <h2 className="text-2xl font-bold mt-1.5">{student360.student_name}</h2>
                    <p className="text-xs text-[#EFEBE7] mt-0.5">
                      Class: {student360.class_name || "Unassigned"} • Section: {student360.section_name || "A"} • Emergency: {student360.emergency_contact || "N/A"}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-center">
                    <div className="bg-white/10 px-4 py-2 rounded-xl backdrop-blur-xs">
                      <span className="text-[10px] uppercase text-[#EFEBE7]">Attendance</span>
                      <p className="text-xl font-bold text-white">{student360.attendance_percentage}%</p>
                    </div>
                    <div className="bg-white/10 px-4 py-2 rounded-xl backdrop-blur-xs">
                      <span className="text-[10px] uppercase text-[#EFEBE7]">Overall GPA</span>
                      <p className="text-xl font-bold text-white">{student360.overall_percentage}%</p>
                    </div>
                    <div className="bg-white/10 px-4 py-2 rounded-xl backdrop-blur-xs">
                      <span className="text-[10px] uppercase text-[#EFEBE7]">Homework</span>
                      <p className="text-xl font-bold text-white">{student360.homework_submission_rate}%</p>
                    </div>
                  </div>
                </div>

                {/* 360 Analytics Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Attendance Details */}
                  <div className="bg-white p-5 rounded-xl border border-[#EFEBE7]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8D6E63] mb-3">
                      Attendance History
                    </h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                        <span className="text-[#8D6E63]">Working Days:</span>
                        <span className="font-semibold text-[#4E342E]">{student360.total_working_days}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                        <span className="text-[#8D6E63]">Present Days:</span>
                        <span className="font-semibold text-emerald-700">{student360.present_days}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                        <span className="text-[#8D6E63]">Absent Days:</span>
                        <span className="font-semibold text-[#D32F2F]">{student360.absent_days}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-[#8D6E63]">Late Marks:</span>
                        <span className="font-semibold text-amber-700">{student360.late_days}</span>
                      </div>
                    </div>
                  </div>

                  {/* Financial Status */}
                  <div className="bg-white p-5 rounded-xl border border-[#EFEBE7]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8D6E63] mb-3">
                      Fee & Ledger Standing
                    </h4>
                    {student360.financial_summary ? (
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                          <span className="text-[#8D6E63]">Invoiced:</span>
                          <span className="font-semibold text-[#4E342E]">
                            ₹{student360.financial_summary.total_invoiced.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                          <span className="text-[#8D6E63]">Paid Amount:</span>
                          <span className="font-semibold text-emerald-700">
                            ₹{student360.financial_summary.total_paid.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                          <span className="text-[#8D6E63]">Outstanding Due:</span>
                          <span className="font-semibold text-[#D32F2F]">
                            ₹{student360.financial_summary.total_due.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-[#8D6E63]">Invoice Status:</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700">
                            {student360.financial_summary.status}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#8D6E63]">Financial details hidden for this user role.</p>
                    )}
                  </div>

                  {/* Phase 8 Operations Allotments */}
                  <div className="bg-white p-5 rounded-xl border border-[#EFEBE7]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8D6E63] mb-3">
                      Campus Allocations
                    </h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                        <span className="text-[#8D6E63]">Transport Route:</span>
                        <span className="font-semibold text-[#4E342E]">
                          {student360.transport_info?.has_transport
                            ? student360.transport_info.route_name
                            : "Not Subscribed"}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                        <span className="text-[#8D6E63]">Hostel Room / Bed:</span>
                        <span className="font-semibold text-[#4E342E]">
                          {student360.hostel_info?.has_hostel
                            ? `${student360.hostel_info.hostel_name} (Rm ${student360.hostel_info.room_number})`
                            : "Day Scholar"}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-[#8D6E63]">Borrowed Books:</span>
                        <span className="font-semibold text-[#795548]">
                          {student360.library_info?.active_borrowed_count || 0} Books (
                          {student360.library_info?.overdue_count || 0} overdue)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Academic Grades Table */}
                <div className="bg-white rounded-xl border border-[#EFEBE7] overflow-hidden shadow-xs">
                  <div className="p-4 border-b border-[#EFEBE7] bg-[#FAF8F6]">
                    <h4 className="text-xs font-bold text-[#4E342E]">Recent Assessments & Term Marks</h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">Examination</th>
                          <th className="py-2.5 px-4 font-semibold">Subject</th>
                          <th className="py-2.5 px-4 font-semibold">Score</th>
                          <th className="py-2.5 px-4 font-semibold">Percentage</th>
                          <th className="py-2.5 px-4 font-semibold">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFEBE7]">
                        {student360.recent_grades.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-4 text-center text-[#8D6E63]">
                              No recent marks recorded for this student.
                            </td>
                          </tr>
                        ) : (
                          student360.recent_grades.map((g, idx) => (
                            <tr key={idx} className="hover:bg-[#FAF8F6]">
                              <td className="py-2.5 px-4 font-semibold text-[#4E342E]">{g.examination}</td>
                              <td className="py-2.5 px-4 text-[#4E342E]">{g.subject}</td>
                              <td className="py-2.5 px-4 text-[#8D6E63]">{g.score} / {g.max_marks}</td>
                              <td className="py-2.5 px-4 font-bold text-[#795548]">{g.percentage}%</td>
                              <td className="py-2.5 px-4">
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800">
                                  {g.grade}
                                </span>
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

        {/* --------------------------------------------------------------------- */}
        {/* TAB 6: MODULE ANALYTICS (PHASE 8) */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "modules" && executive && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Transport Fleet */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center gap-2 mb-3 text-[#795548]">
                  <Bus className="w-5 h-5" />
                  <h3 className="text-sm font-bold text-[#4E342E]">Transport Fleet</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Total Vehicles:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_vehicles}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Active Routes:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_routes}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Allocated Students:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.transport_allocated_students}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#8D6E63]">Occupancy Rate:</span>
                    <span className="font-bold text-emerald-700">{executive.modules.transport_occupancy_rate}%</span>
                  </div>
                </div>
              </div>

              {/* Library Catalog */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center gap-2 mb-3 text-[#795548]">
                  <BookOpen className="w-5 h-5" />
                  <h3 className="text-sm font-bold text-[#4E342E]">Library Circulation</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Book Titles:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_books}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Total Copies:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_copies}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Currently Issued:</span>
                    <span className="font-semibold text-emerald-700">{executive.modules.issued_books}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#8D6E63]">Overdue Returns:</span>
                    <span className="font-bold text-[#D32F2F]">{executive.modules.overdue_books}</span>
                  </div>
                </div>
              </div>

              {/* Hostel Lodging */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center gap-2 mb-3 text-[#795548]">
                  <Building2 className="w-5 h-5" />
                  <h3 className="text-sm font-bold text-[#4E342E]">Hostel Accommodation</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Residence Halls:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_hostels}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Total Bed Capacity:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_beds}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Occupied Beds:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.occupied_beds}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#8D6E63]">Occupancy Rate:</span>
                    <span className="font-bold text-emerald-700">{executive.modules.hostel_occupancy_rate}%</span>
                  </div>
                </div>
              </div>

              {/* Inventory Ledger */}
              <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
                <div className="flex items-center gap-2 mb-3 text-[#795548]">
                  <Boxes className="w-5 h-5" />
                  <h3 className="text-sm font-bold text-[#4E342E]">Inventory & Assets</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Cataloged Items:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_inventory_items}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Total Stock Units:</span>
                    <span className="font-semibold text-[#4E342E]">{executive.modules.total_stock_units}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FAF8F6]">
                    <span className="text-[#8D6E63]">Valuation:</span>
                    <span className="font-bold text-[#795548]">₹{executive.modules.total_inventory_valuation.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#8D6E63]">Low Stock Alerts:</span>
                    <span className="font-bold text-amber-600">{executive.modules.low_stock_items_count} Items</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --------------------------------------------------------------------- */}
        {/* TAB 7: EXPORT CENTER & SCHEDULED REPORTS */}
        {/* --------------------------------------------------------------------- */}
        {!loading && activeTab === "exports" && (
          <div className="space-y-6">
            {/* Quick Export Grid */}
            <div className="bg-white p-5 rounded-xl border border-[#EFEBE7] shadow-xs">
              <h3 className="text-sm font-bold text-[#4E342E] mb-2">Direct Dataset Export Matrix</h3>
              <p className="text-xs text-[#8D6E63] mb-4">
                Export institutional datasets in RFC 4180 CSV, native styled Excel (.xlsx), or PDF formats.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { id: "students", name: "Student Register", icon: GraduationCap },
                  { id: "staff", name: "Staff & Faculty", icon: Users },
                  { id: "attendance", name: "Attendance Ledger", icon: CheckCircle2 },
                  { id: "finance", name: "Fee Payments Audit", icon: IndianRupee },
                  { id: "invoices", name: "Fee Invoices & Aging", icon: FileText },
                  { id: "academics", name: "Exam Marks Register", icon: Award },
                  { id: "inventory", name: "Inventory Valuation", icon: Boxes },
                  { id: "library", name: "Library Catalog", icon: BookOpen },
                  { id: "transport", name: "Transport Routes", icon: Bus },
                  { id: "hostel", name: "Hostel Registry", icon: Building2 },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.id} className="p-3 bg-[#FAF8F6] rounded-lg border border-[#EFEBE7]">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-4 h-4 text-[#795548]" />
                        <span className="text-xs font-semibold text-[#4E342E]">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleExport(item.id, "xlsx")}
                          disabled={downloading}
                          className="px-2 py-1 text-[10px] font-semibold bg-emerald-700 text-white rounded hover:bg-emerald-800 disabled:opacity-50"
                        >
                          XLSX
                        </button>
                        <button
                          onClick={() => handleExport(item.id, "pdf")}
                          disabled={downloading}
                          className="px-2 py-1 text-[10px] font-semibold bg-[#4E342E] text-white rounded hover:bg-[#3E2723] disabled:opacity-50"
                        >
                          PDF
                        </button>
                        <button
                          onClick={() => handleExport(item.id, "csv")}
                          disabled={downloading}
                          className="px-2 py-1 text-[10px] font-semibold bg-[#EFEBE7] text-[#4E342E] rounded hover:bg-[#D7CCC8] disabled:opacity-50"
                        >
                          CSV
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scheduled Recurring Reports */}
            <div className="bg-white rounded-xl border border-[#EFEBE7] overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[#EFEBE7] bg-[#FAF8F6] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#4E342E]">Automated Scheduled Reports</h3>
                  <p className="text-xs text-[#8D6E63]">Recurring institutional reports sent to designated roles.</p>
                </div>
                <button
                  onClick={() => setShowScheduleModal(true)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#4E342E] text-white hover:bg-[#3E2723] transition flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Schedule
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Report Title</th>
                      <th className="py-2.5 px-4 font-semibold">Dataset</th>
                      <th className="py-2.5 px-4 font-semibold">Frequency</th>
                      <th className="py-2.5 px-4 font-semibold">Format</th>
                      <th className="py-2.5 px-4 font-semibold">Recipient Role</th>
                      <th className="py-2.5 px-4 font-semibold">Status</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE7]">
                    {scheduledReports.map((s) => (
                      <tr key={s.id} className="hover:bg-[#FAF8F6]">
                        <td className="py-3 px-4 font-semibold text-[#4E342E]">{s.title}</td>
                        <td className="py-3 px-4 uppercase text-[#8D6E63]">{s.report_type}</td>
                        <td className="py-3 px-4 text-[#4E342E]">{s.frequency}</td>
                        <td className="py-3 px-4">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#EFEBE7] text-[#4E342E]">
                            {s.export_format}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#8D6E63]">{s.recipient_role || "Admins"}</td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleSchedule(s.id)}
                            className="flex items-center gap-1 font-semibold"
                          >
                            {s.is_active ? (
                              <span className="text-emerald-700 flex items-center gap-1">
                                <ToggleRight className="w-4 h-4 text-emerald-600" /> Active
                              </span>
                            ) : (
                              <span className="text-gray-400 flex items-center gap-1">
                                <ToggleLeft className="w-4 h-4 text-gray-400" /> Paused
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleDeleteSchedule(s.id)}
                            className="p-1 text-red-600 hover:text-red-800"
                            title="Delete Schedule"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Export Audit Log History */}
            <div className="bg-white rounded-xl border border-[#EFEBE7] overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[#EFEBE7] bg-[#FAF8F6]">
                <h3 className="text-sm font-bold text-[#4E342E]">Export Audit Trail History</h3>
                <p className="text-xs text-[#8D6E63]">Historical export requests logged for institutional compliance.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F6] text-[#8D6E63] border-b border-[#EFEBE7]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Report Title</th>
                      <th className="py-2.5 px-4 font-semibold">Format</th>
                      <th className="py-2.5 px-4 font-semibold">Records</th>
                      <th className="py-2.5 px-4 font-semibold">Generated By</th>
                      <th className="py-2.5 px-4 font-semibold">Time (ms)</th>
                      <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE7]">
                    {reportLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#FAF8F6]">
                        <td className="py-2.5 px-4 font-semibold text-[#4E342E]">{log.title}</td>
                        <td className="py-2.5 px-4">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#EFEBE7] text-[#4E342E]">
                            {log.export_format}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-[#8D6E63]">{log.record_count}</td>
                        <td className="py-2.5 px-4 text-[#4E342E]">{log.generated_by_name || "Admin"}</td>
                        <td className="py-2.5 px-4 text-[#8D6E63]">{log.execution_time_ms} ms</td>
                        <td className="py-2.5 px-4 text-[#8D6E63]">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Create Scheduled Report */}
        {showScheduleModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-[#EFEBE7] shadow-xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#EFEBE7]">
                <h3 className="text-base font-bold text-[#4E342E]">Configure Scheduled Report</h3>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="text-[#8D6E63] hover:text-[#4E342E] text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateSchedule} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Schedule Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Weekly Management Finance Digest"
                    value={newSchedule.title}
                    onChange={(e) => setNewSchedule({ ...newSchedule, title: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D7CCC8] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#795548]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Dataset</label>
                    <select
                      value={newSchedule.report_type}
                      onChange={(e) => setNewSchedule({ ...newSchedule, report_type: e.target.value })}
                      className="w-full px-3 py-2 border border-[#D7CCC8] rounded-lg"
                    >
                      <option value="executive">Executive Summary</option>
                      <option value="academics">Academic Performance</option>
                      <option value="attendance">Attendance Ledger</option>
                      <option value="finance">Finance & Fees</option>
                      <option value="transport">Transport Fleet</option>
                      <option value="inventory">Inventory & Assets</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Frequency</label>
                    <select
                      value={newSchedule.frequency}
                      onChange={(e) => setNewSchedule({ ...newSchedule, frequency: e.target.value })}
                      className="w-full px-3 py-2 border border-[#D7CCC8] rounded-lg"
                    >
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Export Format</label>
                    <select
                      value={newSchedule.export_format}
                      onChange={(e) => setNewSchedule({ ...newSchedule, export_format: e.target.value })}
                      className="w-full px-3 py-2 border border-[#D7CCC8] rounded-lg"
                    >
                      <option value="PDF">PDF Report</option>
                      <option value="XLSX">Excel (.xlsx)</option>
                      <option value="CSV">CSV Data</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#4E342E] mb-1">Recipient Role</label>
                    <select
                      value={newSchedule.recipient_role}
                      onChange={(e) => setNewSchedule({ ...newSchedule, recipient_role: e.target.value })}
                      className="w-full px-3 py-2 border border-[#D7CCC8] rounded-lg"
                    >
                      <option value="principal">Principal</option>
                      <option value="school_admin">School Admin</option>
                      <option value="accountant">Accountant</option>
                      <option value="teacher">Teachers</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4E342E] mb-1">Notification Emails (Optional)</label>
                  <input
                    type="text"
                    placeholder="head@mmschool.edu, principal@mmschool.edu"
                    value={newSchedule.recipient_emails}
                    onChange={(e) => setNewSchedule({ ...newSchedule, recipient_emails: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D7CCC8] rounded-lg focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EFEBE7]">
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    className="px-4 py-2 border border-[#D7CCC8] rounded-lg text-[#4E342E]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#4E342E] text-white rounded-lg font-semibold hover:bg-[#3E2723]"
                  >
                    Save Schedule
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

// -----------------------------------------------------------------------------
// Helper UI Components
// -----------------------------------------------------------------------------

function LayoutDashboardIcon(props: any) {
  return <BarChart3 {...props} />;
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  highlight = false,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: any;
  highlight?: boolean;
}) {
  return (
    <div
      className={`p-4 rounded-xl border transition ${
        highlight
          ? "bg-[#FAF8F6] border-[#795548]/30 shadow-xs"
          : "bg-white border-[#EFEBE7] shadow-xs"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#8D6E63]">{title}</span>
        <Icon className="w-4 h-4 text-[#795548]" />
      </div>
      <p className="text-xl font-bold text-[#4E342E] mt-1">{value}</p>
      <p className="text-[10px] text-[#8D6E63] mt-0.5 truncate">{subtitle}</p>
    </div>
  );
}

