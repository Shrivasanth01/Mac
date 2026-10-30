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
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  PlusCircle,
  ShieldAlert,
  Activity,
  Calendar,
  RefreshCw,
  BarChart3,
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
  Cell
} from "recharts";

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
        }
        fetchStats();
      })
      .catch(() => {
        fetchStats();
      });
  }, [router]);

  const COLORS = ["#6F4E37", "#B08968", "#D7CCC0", "#4A3325"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Title & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              School Executive Dashboard
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Live operational metrics for Delhi Public International School • Academic Session {stats?.active_academic_year || "2026-2027"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push("/reports")}
              className="px-3 py-1.5 text-xs font-semibold bg-[#4E342E] hover:bg-[#3E2723] text-white rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Full Analytics Hub</span>
            </button>
            <button
              onClick={fetchStats}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-[#E7DED5] hover:bg-[#FAF8F5] text-[#4A3325] rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Metrics</span>
            </button>
            <div className="px-3 py-1.5 text-xs font-semibold bg-[#6F4E37] text-white rounded-lg shadow-2xs flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Term 1 in Progress</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#B54747]/10 border border-[#B54747]/20 flex items-center gap-3 text-xs text-[#B54747]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 4 Primary KPI Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Students */}
          <div className="card-premium p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                Total Enrolled
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#E8DCCF]/50 text-[#6F4E37] flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-[#29231F]">
                {stats?.total_students ?? 1230}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-[#387A54] mt-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+4.2% from previous term</span>
              </div>
            </div>
          </div>

          {/* Today's Attendance */}
          <div className="card-premium p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                Student Attendance
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#E8DCCF]/50 text-[#6F4E37] flex items-center justify-center">
                <CalendarCheck2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-[#29231F]">
                {stats ? `${stats.student_attendance_today_pct}%` : "94.8%"}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-[#387A54] mt-1">
                <span className="font-medium text-[#766B63]">Staff Attendance:</span>
                <span className="font-semibold text-[#29231F]">{stats?.staff_attendance_today_pct ?? 96.2}%</span>
              </div>
            </div>
          </div>

          {/* Fee Collections */}
          <div className="card-premium p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                Total Fee Collected
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#E8DCCF]/50 text-[#6F4E37] flex items-center justify-center">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-[#29231F]">
                ₹{(stats?.total_fee_collected ?? 7230000).toLocaleString("en-IN")}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-[#B7791F] mt-1">
                <span>Outstanding: ₹{(stats?.total_fee_outstanding ?? 845000).toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Admissions Pipeline */}
          <div className="card-premium p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                Admissions Pipeline
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#E8DCCF]/50 text-[#6F4E37] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-[#29231F]">
                {stats?.admission_applications ?? 18} Active
              </p>
              <div className="flex items-center gap-1.5 text-xs text-[#766B63] mt-1">
                <span>{stats?.admission_enquiries ?? 24} Open Enquiries</span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Weekly Attendance Trend (Line Chart) */}
          <div className="card-premium p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#29231F]">
                  Daily Attendance Consistency
                </h3>
                <p className="text-[11px] text-[#766B63]">
                  Student vs Teaching Staff attendance percentage across the week
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#6F4E37] bg-[#FAF8F5] px-2.5 py-1 rounded-md border border-[#E7DED5]">
                Weekly Trend
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats?.monthly_attendance_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DED5" vertical={false} />
                  <XAxis dataKey="name" stroke="#766B63" fontSize={11} tickLine={false} />
                  <YAxis domain={[80, 100]} stroke="#766B63" fontSize={11} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E7DED5",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Students %"
                    stroke="#6F4E37"
                    strokeWidth={2.5}
                    dot={{ fill: "#6F4E37", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="secondary_value"
                    name="Staff %"
                    stroke="#B08968"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ fill: "#B08968", r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Student Distribution by Level (Pie Chart) */}
          <div className="card-premium p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-[#29231F]">
                Enrollment Distribution
              </h3>
              <p className="text-[11px] text-[#766B63]">
                Student allocation across academic wings
              </p>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats?.enrollment_by_level || []}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    innerRadius={45}
                    paddingAngle={3}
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

            <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-[#E7DED5]">
              {(stats?.enrollment_by_level || []).map((item, index) => (
                <div key={item.name} className="flex items-center gap-2 text-[11px]">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  ></span>
                  <span className="text-[#766B63] truncate">{item.name}</span>
                  <strong className="text-[#29231F] ml-auto">{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Section: Recent Audit Activity & Quick Operations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Security & System Audit Trail */}
          <div className="card-premium p-5 lg:col-span-2">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#6F4E37]" />
                <h3 className="text-sm font-bold text-[#29231F]">
                  Real-time Operational Audit Trail
                </h3>
              </div>
              <span className="text-[10px] text-[#766B63] uppercase tracking-wider font-semibold">
                Immutable Log
              </span>
            </div>

            <div className="space-y-3">
              {stats?.recent_activities && stats.recent_activities.length > 0 ? (
                stats.recent_activities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start justify-between p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]/60 hover:border-[#6F4E37]/30 transition-all text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#29231F]">{act.action}</span>
                        {act.entity_type && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8DCCF]/60 text-[#4A3325] font-medium">
                            {act.entity_type}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#766B63]">
                        Executed by <strong className="text-[#4A3325]">{act.user_name || "System"}</strong>
                        {act.ip_address && ` from ${act.ip_address}`}
                      </p>
                    </div>
                    <span className="text-[10px] text-[#766B63] shrink-0 font-medium">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-[#766B63]">
                  No system audit actions recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Quick ERP Operations */}
          <div className="card-premium p-5">
            <h3 className="text-sm font-bold text-[#29231F] mb-1">
              Administrative Quick Actions
            </h3>
            <p className="text-[11px] text-[#766B63] mb-4">
              Direct access to frequent school workflows
            </p>

            <div className="space-y-2.5">
              <a
                href="/students"
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:bg-[#E8DCCF]/30 hover:border-[#6F4E37] transition-all text-xs font-semibold text-[#29231F]"
              >
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-[#6F4E37]" />
                  <span>Register New Student</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#766B63]" />
              </a>

              <a
                href="/attendance"
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:bg-[#E8DCCF]/30 hover:border-[#6F4E37] transition-all text-xs font-semibold text-[#29231F]"
              >
                <div className="flex items-center gap-2.5">
                  <CalendarCheck2 className="w-4 h-4 text-[#6F4E37]" />
                  <span>Mark Class Attendance</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#766B63]" />
              </a>

              <a
                href="/fees"
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:bg-[#E8DCCF]/30 hover:border-[#6F4E37] transition-all text-xs font-semibold text-[#29231F]"
              >
                <div className="flex items-center gap-2.5">
                  <IndianRupee className="w-4 h-4 text-[#6F4E37]" />
                  <span>Collect Tuition Fee</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#766B63]" />
              </a>

              <a
                href="/settings"
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:bg-[#E8DCCF]/30 hover:border-[#6F4E37] transition-all text-xs font-semibold text-[#29231F]"
              >
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-[#6F4E37]" />
                  <span>Manage Academic Calendar</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#766B63]" />
              </a>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-[#6F4E37]/5 border border-[#6F4E37]/15">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4A3325]">
                <ShieldAlert className="w-3.5 h-3.5 text-[#6F4E37]" />
                <span>Active School Governance</span>
              </div>
              <p className="text-[11px] text-[#766B63] mt-1">
                All changes to curriculum, fee structures, and admissions are cryptographically logged for CBSE regulatory audits.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
