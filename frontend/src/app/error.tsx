"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [reportedId, setReportedId] = useState<string>("");

  useEffect(() => {
    // Generate correlation error ID
    const incidentId = error.digest || `client_${Math.random().toString(36).substring(2, 10)}`;
    setReportedId(incidentId);

    // Report client error safely to backend monitoring endpoint
    try {
      fetch("/api/v1/monitoring/client-error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: error.message || "Unknown client error",
          stack: error.stack ? error.stack.substring(0, 500) : "",
          request_id: incidentId,
        }),
      }).catch(() => {
        // Silently ignore telemetry failure
      });
    } catch {
      // Ignore failure
    }
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#FAF8F5]">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E7DED5] p-8 shadow-sm text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-5">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-bold text-[#29231F] mb-2">
          An Unexpected Error Occurred
        </h2>
        <p className="text-sm text-[#766B63] mb-6 leading-relaxed">
          The application encountered a temporary issue while processing your request.
          Our monitoring system has logged this incident.
        </p>

        {reportedId && (
          <div className="mb-6 p-3 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] text-xs font-mono text-[#766B63]">
            Incident ID: <span className="font-semibold text-[#29231F]">{reportedId}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#6F4E37] text-white text-sm font-medium hover:bg-[#5A3E2C] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white border border-[#E7DED5] text-[#29231F] text-sm font-medium hover:bg-[#FAF8F5] transition-colors flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4 text-[#766B63]" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

