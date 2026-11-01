"use client";

import React from "react";
import { AlertOctagon, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-[#FAF8F5] text-[#29231F] min-h-screen flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E7DED5] p-8 shadow-sm text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center mx-auto mb-5">
            <AlertOctagon className="w-7 h-7" />
          </div>

          <h2 className="text-xl font-bold text-[#29231F] mb-2">
            Critical Application Failure
          </h2>
          <p className="text-sm text-[#766B63] mb-6 leading-relaxed">
            A critical system error prevented this page from loading. Our DevSecOps team
            has been notified.
          </p>

          <button
            onClick={() => reset()}
            className="w-full px-5 py-2.5 rounded-xl bg-[#6F4E37] text-white text-sm font-medium hover:bg-[#5A3E2C] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}

