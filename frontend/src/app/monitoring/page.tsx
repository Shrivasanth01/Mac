"use client";

import React, { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  SystemObservabilityData,
} from "@/lib/api";
import {
  Activity,
  Server,
  Database,
  HardDrive,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  AlertOctagon,
  ArrowUpRight,
  TrendingUp,
  Cpu,
  Layers,
  Search,
} from "lucide-react";

export default function SystemMonitoringPage() {
  const [data, setData] = useState<SystemObservabilityData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [integrityChecking, setIntegrityChecking] = useState<boolean>(false);
  const [integrityResult, setIntegrityResult] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.getSystemMonitoringStatus();
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to fetch system monitoring metrics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Auto-refresh timer every 10 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchStatus();
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchStatus]);

  const handleIntegrityCheck = async () => {
    setIntegrityChecking(true);
    try {
      const res = await api.runDbIntegrityCheck();
      setIntegrityResult(`Integrity Check: ${res.integrity.toUpperCase()}`);
    } catch (err: any) {
      setIntegrityResult(`Check Failed: ${err.message}`);
    } finally {
      setIntegrityChecking(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#6F4E37]/10 text-[#6F4E37] flex items-center justify-center font-bold">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-[#29231F]">
                    System Observability & Monitoring
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {data?.environment || "production"}
                  </span>
                </div>
                <p className="text-xs text-[#766B63] mt-0.5">
                  Real-time health, request throughput, latency p95, and database monitoring
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 cursor-pointer ${
                autoRefresh
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white text-[#766B63] border-[#E7DED5]"
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-neutral-400"}`} />
              {autoRefresh ? "Live (10s)" : "Paused"}
            </button>

            <button
              onClick={() => {
                setLoading(true);
                fetchStatus();
              }}
              className="px-3.5 py-1.5 rounded-lg bg-white border border-[#E7DED5] text-xs font-medium text-[#29231F] hover:bg-[#FAF8F5] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Error Alert Banner */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
            <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Observability Telemetry Error</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Active Alerts Banner */}
        {data && data.active_alerts && data.active_alerts.length > 0 && (
          <div className="space-y-2">
            {data.active_alerts.map((al, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3 text-amber-900"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-200/60 text-amber-800">
                        {al.severity}
                      </span>
                      <p className="text-sm font-semibold">{al.title}</p>
                    </div>
                    <p className="text-xs text-amber-800 mt-1">{al.message}</p>
                  </div>
                </div>
                <span className="text-[11px] text-amber-700 whitespace-nowrap">
                  {new Date(al.triggered_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Component Health Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Backend Health */}
          <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">
                Backend API
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#29231F]">FastAPI ASGI</p>
                <p className="text-xs text-[#766B63]">v{data?.version || "1.0.0"}</p>
              </div>
            </div>
            <div className="pt-2 border-t border-[#E7DED5]/60 flex items-center justify-between text-xs text-[#766B63]">
              <span>Uptime</span>
              <span className="font-semibold text-[#29231F]">{data?.uptime || "Loading..."}</span>
            </div>
          </div>

          {/* Database Health */}
          <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">
                Database Engine
              </span>
              <span className={`w-2.5 h-2.5 rounded-full ${data?.database?.status === "connected" ? "bg-emerald-500" : "bg-rose-500"}`} />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#29231F] uppercase">
                  {data?.database?.engine || "SQLite"}
                </p>
                <p className="text-xs text-[#766B63]">
                  Ping: <span className="font-semibold text-[#29231F]">{data?.database?.ping_latency_ms || 0}ms</span>
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-[#E7DED5]/60 flex items-center justify-between text-xs">
              <button
                onClick={handleIntegrityCheck}
                disabled={integrityChecking}
                className="text-[#6F4E37] hover:underline font-medium cursor-pointer"
              >
                {integrityChecking ? "Checking..." : "Verify Integrity"}
              </button>
              {integrityResult && (
                <span className="text-[11px] font-mono text-emerald-700">{integrityResult}</span>
              )}
            </div>
          </div>

          {/* Storage Health */}
          <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">
                Document Storage
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#29231F]">Local Volume</p>
                <p className="text-xs text-[#766B63]">{data?.storage?.total_files || 0} stored files</p>
              </div>
            </div>
            <div className="pt-2 border-t border-[#E7DED5]/60 flex items-center justify-between text-xs text-[#766B63]">
              <span>Storage Used</span>
              <span className="font-semibold text-[#29231F]">{data?.storage?.size_mb || 0} MB</span>
            </div>
          </div>

          {/* Disaster Recovery / Backups */}
          <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#766B63]">
                Disaster Recovery
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="truncate">
                <p className="text-sm font-bold text-[#29231F] truncate">
                  {data?.latest_backup?.filename || "Automated Active"}
                </p>
                <p className="text-xs text-[#766B63]">
                  {data?.latest_backup?.file_size_mb ? `${data.latest_backup.file_size_mb} MB` : "Ready"}
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-[#E7DED5]/60 flex items-center justify-between text-xs text-[#766B63]">
              <span>Last Snapshot</span>
              <span className="font-semibold text-[#29231F]">
                {data?.latest_backup?.created_at
                  ? new Date(data.latest_backup.created_at).toLocaleTimeString()
                  : "Verified"}
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Throughput & Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-[#E7DED5] p-4 text-center">
            <p className="text-xs text-[#766B63] uppercase tracking-wider font-semibold">Total API Requests</p>
            <p className="text-2xl font-bold text-[#29231F] mt-1">
              {data?.api_metrics?.total_requests?.toLocaleString() || 0}
            </p>
            <p className="text-[11px] text-emerald-600 mt-0.5">
              {data?.api_metrics?.successful_requests || 0} successful (2xx/3xx)
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E7DED5] p-4 text-center">
            <p className="text-xs text-[#766B63] uppercase tracking-wider font-semibold">Error Rate</p>
            <p className="text-2xl font-bold text-[#29231F] mt-1">
              {data?.api_metrics?.error_rate_percentage || 0}%
            </p>
            <p className="text-[11px] text-[#766B63] mt-0.5">
              4xx: {data?.api_metrics?.client_errors_4xx || 0} | 5xx: {data?.api_metrics?.server_errors_5xx || 0}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E7DED5] p-4 text-center">
            <p className="text-xs text-[#766B63] uppercase tracking-wider font-semibold">Average Latency</p>
            <p className="text-2xl font-bold text-[#29231F] mt-1">
              {data?.api_metrics?.latency_ms?.average || 0}ms
            </p>
            <p className="text-[11px] text-[#766B63] mt-0.5">
              p95: <span className="font-semibold text-[#29231F]">{data?.api_metrics?.latency_ms?.p95 || 0}ms</span>
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E7DED5] p-4 text-center">
            <p className="text-xs text-[#766B63] uppercase tracking-wider font-semibold">Slow Requests (&gt;1s)</p>
            <p className="text-2xl font-bold text-[#29231F] mt-1">
              {data?.api_metrics?.slow_requests_count || 0}
            </p>
            <p className="text-[11px] text-[#766B63] mt-0.5">Performance bounded</p>
          </div>
        </div>

        {/* Detailed Logs & Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Slow API Requests */}
          <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#6F4E37]" />
                <h3 className="font-bold text-sm text-[#29231F]">Slow API Requests (&gt; 1,000ms)</h3>
              </div>
              <span className="text-xs text-[#766B63]">
                {data?.api_metrics?.recent_slow_requests?.length || 0} recorded
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              {data?.api_metrics?.recent_slow_requests && data.api_metrics.recent_slow_requests.length > 0 ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E7DED5] text-[#766B63]">
                      <th className="pb-2 font-medium">Method</th>
                      <th className="pb-2 font-medium">Path</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]/50 font-mono">
                    {data.api_metrics.recent_slow_requests.map((r, i) => (
                      <tr key={i} className="hover:bg-[#FAF8F5]">
                        <td className="py-2 font-semibold text-[#6F4E37]">{r.method}</td>
                        <td className="py-2 text-[#29231F] truncate max-w-[180px]">{r.path}</td>
                        <td className="py-2">{r.status_code}</td>
                        <td className="py-2 text-amber-700 font-semibold">{r.duration_ms}ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="h-40 flex flex-col items-center justify-center text-[#766B63] text-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2 opacity-80" />
                  <p>No slow requests detected. System responding within SLA.</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent System Errors & Warnings */}
          <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="font-bold text-sm text-[#29231F]">Recent Errors & Warnings Log</h3>
              </div>
              <span className="text-xs text-[#766B63]">
                {data?.api_metrics?.recent_errors?.length || 0} errors
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              {data?.api_metrics?.recent_errors && data.api_metrics.recent_errors.length > 0 ? (
                <div className="space-y-2.5">
                  {data.api_metrics.recent_errors.map((e, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] text-xs font-mono space-y-1"
                    >
                      <div className="flex items-center justify-between font-sans">
                        <span className="font-bold text-rose-700">
                          {e.method} {e.path}
                        </span>
                        <span className="text-[11px] text-[#766B63]">
                          {new Date(e.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[#766B63]">
                        <span>Status: <strong className="text-[#29231F]">{e.status_code}</strong></span>
                        <span>ReqID: <strong className="text-[#29231F]">{e.request_id}</strong></span>
                        <span>Duration: {e.duration_ms}ms</span>
                      </div>
                      {e.error_detail && (
                        <p className="text-rose-800 font-sans text-[11px] truncate mt-1">
                          {e.error_detail}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-40 flex flex-col items-center justify-center text-[#766B63] text-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2 opacity-80" />
                  <p>Zero unhandled errors recorded in active session buffer.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

