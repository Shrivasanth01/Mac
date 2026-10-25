"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, AuditLogItem } from "@/lib/api";
import { History, Search, RefreshCw, ShieldCheck, Filter, Loader2 } from "lucide-react";

export default function AuditTrailPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.getAuditLogs({
        limit: 100,
        action: actionFilter || undefined,
      });
      setLogs(data);
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Security & Compliance Audit Trail
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              Immutable ledger tracking user authentication, permission alterations, and institutional setting updates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchLogs}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#E7DED5] hover:bg-[#FAF8F5] text-[#4A3325] rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Log</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="card-premium p-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4A3325]">
            <Filter className="w-3.5 h-3.5 text-[#6F4E37]" />
            <span>Filter Action:</span>
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-md text-xs text-[#29231F]"
          >
            <option value="">All Actions</option>
            <option value="AUTH_LOGIN_SUCCESS">AUTH_LOGIN_SUCCESS</option>
            <option value="AUTH_LOGIN_FAILED">AUTH_LOGIN_FAILED</option>
            <option value="SCHOOL_SETTINGS_UPDATED">SCHOOL_SETTINGS_UPDATED</option>
            <option value="ROLE_PERMISSIONS_UPDATED">ROLE_PERMISSIONS_UPDATED</option>
            <option value="ACADEMIC_YEAR_CREATED">ACADEMIC_YEAR_CREATED</option>
            <option value="SYSTEM_INITIALIZED">SYSTEM_INITIALIZED</option>
          </select>
          <span className="text-xs text-[#766B63] ml-auto">
            Showing <strong>{logs.length}</strong> events
          </span>
        </div>

        {/* Table */}
        <div className="card-premium overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
              <p className="text-xs text-[#766B63]">Querying audit logs...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#766B63]">
              No audit logs match the current criteria.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                  <th className="p-3">Timestamp (UTC)</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Entity</th>
                  <th className="p-3">User</th>
                  <th className="p-3">IP Address</th>
                  <th className="p-3">Event Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                    <td className="p-3 text-[#766B63] font-mono text-[11px]">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className="font-semibold text-[#4A3325] px-2 py-0.5 rounded bg-[#E8DCCF]/50">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 font-medium text-[#29231F]">
                      {log.entity_type ? `${log.entity_type} #${log.entity_id || ""}` : "—"}
                    </td>
                    <td className="p-3 font-semibold text-[#29231F]">
                      {log.user_name || "System"}
                    </td>
                    <td className="p-3 text-[#766B63] font-mono text-[11px]">
                      {log.ip_address || "127.0.0.1"}
                    </td>
                    <td className="p-3 text-[#766B63] font-mono text-[10px] max-w-xs truncate">
                      {log.details ? JSON.stringify(log.details) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
