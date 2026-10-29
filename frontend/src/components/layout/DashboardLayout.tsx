"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { api, UserSummary, getStoredToken } from "@/lib/api";
import { Loader2 } from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("erp_sidebar_collapsed");
      if (saved !== null) {
        setCollapsed(saved === "true");
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const handleToggle = (forceState?: boolean) => {
    setCollapsed((prev) => {
      const next = typeof forceState === "boolean" ? forceState : !prev;
      try {
        localStorage.setItem("erp_sidebar_collapsed", String(next));
      } catch (e) {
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

    api
      .getMe()
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Auth check failed:", err);
        router.push("/login");
      });
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center shadow-md animate-pulse mb-4">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <p className="text-sm font-medium text-[#4A3325]">Authenticating School ERP...</p>
        <p className="text-xs text-[#766B63] mt-1">Delhi Public International School</p>
      </div>
    );
  }

  const roleSlugs = user?.roles.map((r) => r.slug) || (user?.is_superuser ? ["super_admin"] : []);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex">
      {/* Sidebar */}
      <Sidebar
        userRoles={roleSlugs}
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
        <Topbar user={user} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto transition-all duration-300">{children}</main>
      </div>
    </div>
  );
};
