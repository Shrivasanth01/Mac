"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, DashboardStats } from "@/lib/api";
import {
  Users,
  GraduationCap,
  CalendarCheck2,
  IndianRupee,
  Sparkles,
  TrendingUp,
  Clock,
  AlertCircle,
  PlusCircle,
  Activity,
  Calendar,
  RefreshCw,
  BarChart3,
  Receipt,
  CheckSquare,
  Megaphone,
  BookOpen,
  ArrowRight,
  Shield,
  FileSpreadsheet,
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
} from "recharts";
import { PageHeader, StatCard, Badge, CardSkeleton } from "@/components/ui";

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .getMe()
      .then((u) => {
        const roles = (u.roles || []).map((r: any) => r.slug);
        const isSuperOrAdmin =
          roles.includes("super_admin") ||
          roles.includes("school_admin") ||
          roles.includes("principal");
        if (!isSuperOrAdmin) {
          if (roles.includes("student")) {
            router.replace("/portal");
            return;
          }
          if (roles.includes("parent")) {
            router.replace("/parent");
            return;
          }
          if (roles.includes("teacher") || roles.includes("class_teacher")) {
            router.replace("/teacher");
            return;
          }
          if (roles.includes("accountant")) {
            router.replace("/fees");
            return;
          }
          if (roles.includes("librarian")) {
            router.replace("/library");
            return;
          }
          if (roles.includes("transport_manager")) {
            router.replace("/transport");
            return;
          }
        }
        fetchStats();
      })
      .catch(() => {
        fetchStats();
      });
  }, [router]);

  const COLORS = ["#76533E", "#A58A73", "#D8C5B3", "#5F4231", "#8C6D58"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          title="Executive Operations Command Center"
          subtitle={`Centralized institutional overview • Academic Session ${
            stats?.active_academic_year || "2026-2027"
          }`}
          badge={
            <Badge variant="success">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1E7E34] animate-pulse" />
              <span>System Live</span>
            </Badge>
          }
          actions={
            <>
              <button
                type="button"
                onClick={() => router.push("/reports")}
                className="erp-button-secondary"
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#6F4E37]" />
                <span>Analytics Hub</span>
              </button>
              <button
                type="button"
                onClick={fetchStats}
                disabled={loading}
                className="erp-button-secondary"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </>
          }
        />

        {error && (
          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-3 text-xs text-[#C53030]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Primary Operational Metric Cards */}
        {loading && !stats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Students */}
            <StatCard
              title="Students Enrolled"
              value={stats?.total_students ?? 0}
              subtitle={`${stats?.active_students ?? 0} active in curriculum`}
              icon={<GraduationCap className="w-5 h-5" />}
              highlightColor="brown"
              trend={{ value: "+4.2% YoY", positive: true }}
              onClick={() => router.push("/students")}
            />

            {/* Attendance Rate */}
            <StatCard
              title="Today's Attendance"
              value={`${stats?.student_attendance_today_pct ?? 0}%`}
              subtitle={`Staff Attendance: ${stats?.staff_attendance_today_pct ?? 0}%`}
              icon={<CalendarCheck2 className="w-5 h-5" />}
              highlightColor="green"
              trend={{ value: "On Target", positive: true }}
              onClick={() => router.push("/attendance")}
            />

            {/* Total Fee Collected */}
            <StatCard
              title="Fee Collected"
              value={`₹${(stats?.total_fee_collected ?? 0).toLocaleString("en-IN")}`}
              subtitle={`Outstanding: ₹${(stats?.total_fee_outstanding ?? 0).toLocaleString("en-IN")}`}
              icon={<IndianRupee className="w-5 h-5" />}
              highlightColor="orange"
              onClick={() => router.push("/fees")}
            />

            {/* Faculty & Staff */}
            <StatCard
              title="Faculty & Staff"
              value={stats?.total_teachers ?? 0}
              subtitle={`${stats?.total_staff ?? 0} administrative staff`}
              icon={<Users className="w-5 h-5" />}
              highlightColor="blue"
              onClick={() => router.push("/teachers")}
            />
          </div>
        )}

        {/* Quick Operations Bar */}
        <div className="p-4 rounded-2xl bg-white border border-[#E7DED5] shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-[#4A3325] uppercase tracking-wider">
              Quick Administrative Actions
            </p>
            <span className="text-[11px] text-[#766B63]">Direct Workflow Shortcuts</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <button
              onClick={() => router.push("/admissions")}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <Sparkles className="w-4 h-4 text-[#6F4E37] mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-xs font-bold text-[#29231F]">New Admission</p>
                <p className="text-[10px] text-[#766B63]">Review inquiries</p>
              </div>
            </button>

            <button
              onClick={() => router.push("/attendance")}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <CheckSquare className="w-4 h-4 text-[#1E7E34] mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-xs font-bold text-[#29231F]">Daily Attendance</p>
                <p className="text-[10px] text-[#766B63]">Mark / verify</p>
              </div>
            </button>

            <button
              onClick={() => router.push("/fees")}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <Receipt className="w-4 h-4 text-[#B7791F] mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-xs font-bold text-[#29231F]">Collect Fees</p>
                <p className="text-[10px] text-[#766B63]">Issue receipts</p>
              </div>
            </button>

            <button
              onClick={() => router.push("/examinations")}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#2B6CB0] mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-xs font-bold text-[#29231F]">Examinations</p>
                <p className="text-[10px] text-[#766B63]">Enter marks</p>
              </div>
            </button>

            <button
              onClick={() => router.push("/announcements")}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <Megaphone className="w-4 h-4 text-[#6F4E37] mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-xs font-bold text-[#29231F]">Circular</p>
                <p className="text-[10px] text-[#766B63]">Publish notice</p>
              </div>
            </button>

            <button
              onClick={() => router.push("/library")}
              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <BookOpen className="w-4 h-4 text-[#4A3325] mb-2 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-xs font-bold text-[#29231F]">Library Loan</p>
                <p className="text-[10px] text-[#766B63]">Issue / return</p>
              </div>
            </button>
          </div>
        </div>

        {/* Charts & Analytical Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Attendance Trend Line Chart */}
          <div className="lg:col-span-2 card-premium p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#29231F]">
                  Weekly Attendance Velocity
                </h3>
                <p className="text-xs text-[#766B63]">
                  Real-time ratio of Student vs Faculty attendance
                </p>
              </div>
              <Badge variant="neutral" size="sm">
                Last 6 Days
              </Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={stats?.monthly_attendance_trend || []}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7DED5" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#766B63" }} axisLine={false} />
                  <YAxis domain={[80, 100]} tick={{ fontSize: 11, fill: "#766B63" }} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E7DED5",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Students (%)"
                    stroke="#6F4E37"
                    strokeWidth={2.5}
                    dot={{ fill: "#6F4E37", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="secondary_value"
                    name="Faculty (%)"
                    stroke="#B08968"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ fill: "#B08968", r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Enrollment by Level / Stage */}
          <div className="card-premium p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Enrollment by School Stage
                </h3>
              </div>
              <p className="text-xs text-[#766B63] mb-4">
                Distribution across academic divisions
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats?.enrollment_by_level || []}
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(stats?.enrollment_by_level || []).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E7DED5",
                        borderRadius: "0.5rem",
                        fontSize: "11px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E7DED5] grid grid-cols-2 gap-2 text-xs">
              {(stats?.enrollment_by_level || []).map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  <span className="text-[#766B63] truncate">{entry.name}:</span>
                  <span className="font-bold text-[#29231F]">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Real Audit Activities & Admissions Pipeline Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Audit Activities */}
          <div className="lg:col-span-2 card-premium p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#29231F]">
                  Institutional Audit Trail
                </h3>
                <p className="text-xs text-[#766B63]">
                  Verified chronological log of administrative operations
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/audit")}
                className="text-xs font-semibold text-[#6F4E37] hover:underline flex items-center gap-1"
              >
                <span>Full Audit Log</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7DED5] text-[#766B63]">
                    <th className="pb-2.5 font-semibold">User</th>
                    <th className="pb-2.5 font-semibold">Action</th>
                    <th className="pb-2.5 font-semibold">Entity</th>
                    <th className="pb-2.5 font-semibold text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FAF8F5]">
                  {(stats?.recent_activities || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[#766B63]">
                        No recent activity recorded
                      </td>
                    </tr>
                  ) : (
                    (stats?.recent_activities || []).map((act) => (
                      <tr key={act.id} className="hover:bg-[#FAF8F5] transition-colors">
                        <td className="py-3 font-semibold text-[#29231F]">
                          {act.user_name || "System"}
                        </td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E7DED5] font-mono text-[10px] text-[#4A3325]">
                            {act.action}
                          </span>
                        </td>
                        <td className="py-3 text-[#766B63]">
                          {act.entity_type || "System"}
                        </td>
                        <td className="py-3 text-right text-[#766B63] font-mono text-[11px]">
                          {new Date(act.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Admissions Funnel Summary Card */}
          <div className="card-premium p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Admissions Pipeline
                </h3>
                <Badge variant="info" size="sm">
                  Active Intake
                </Badge>
              </div>
              <p className="text-xs text-[#766B63] mb-4">
                Current applicant lifecycle status
              </p>

              <div className="space-y-3.5">
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#766B63] uppercase tracking-wider block">
                      Enquiries
                    </span>
                    <span className="text-xl font-bold text-[#29231F]">
                      {stats?.admission_enquiries ?? 0}
                    </span>
                  </div>
                  <Sparkles className="w-5 h-5 text-[#6F4E37]" />
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#766B63] uppercase tracking-wider block">
                      Applications Reviewing
                    </span>
                    <span className="text-xl font-bold text-[#29231F]">
                      {stats?.admission_applications ?? 0}
                    </span>
                  </div>
                  <Users className="w-5 h-5 text-[#2B6CB0]" />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push("/admissions")}
              className="w-full mt-4 erp-button-primary text-xs"
            >
              <span>Manage Admissions Pipeline</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
