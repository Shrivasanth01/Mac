"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { api, UserSummary, SchoolData, getStoredToken } from "@/lib/api";
import { Loader2 } from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);
  const [school, setSchool] = useState<SchoolData | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("erp_sidebar_collapsed");
      if (saved !== null) {
        setCollapsed(saved === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggle = (forceState?: boolean) => {
    setCollapsed((prev) => {
      const next = typeof forceState === "boolean" ? forceState : !prev;
      try {
        localStorage.setItem("erp_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.push("/login");
      return;
    }

    Promise.all([
      api.getMe(),
      api.getCurrentSchool().catch(() => null),
    ])
      .then(([userData, schoolData]) => {
        setUser(userData);
        if (schoolData) setSchool(schoolData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Auth check failed:", err);
        router.push("/login");
      });
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F4EF] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#76533E] text-white flex items-center justify-center shadow-xs mb-3 ring-4 ring-[#D8C5B3]/40">
          <Loader2 className="w-6 h-6 animate-spin text-[#F7F4EF]" />
        </div>
        <p className="text-sm font-semibold text-[#33271F] tracking-tight">MM Education Suite</p>
        <p className="text-xs text-[#7E6C60] mt-0.5">Initializing secure session...</p>
      </div>
    );
  }

  const roleSlugs = user?.roles.map((r) => r.slug) || (user?.is_superuser ? ["super_admin"] : []);

  return (
    <div className="min-h-screen bg-[#F7F4EF] flex text-[#33271F] selection:bg-[#76533E]/10 selection:text-[#33271F]">
      {/* Sidebar */}
      <Sidebar
        userRoles={roleSlugs}
        school={school}
        collapsed={collapsed}
        onToggle={() => handleToggle()}
        setCollapsed={handleToggle}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          collapsed ? "md:ml-20 ml-0" : "md:ml-64 ml-0"
        }`}
      >
        <Topbar user={user} school={school} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto transition-all duration-300">
          {children}
        </main>
      </div>
    </div>
  );
};
