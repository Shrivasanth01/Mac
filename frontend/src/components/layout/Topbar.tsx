"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, Calendar, ChevronDown, LogOut, User, Shield } from "lucide-react";
import { UserSummary, removeStoredToken, api } from "@/lib/api";

interface TopbarProps {
  user: UserSummary | null;
  academicYear?: string;
}

export const Topbar: React.FC<TopbarProps> = ({ user, academicYear = "2026-2027" }) => {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) {
      // ignore
    } finally {
      removeStoredToken();
      router.push("/login");
    }
  };

  const primaryRole = user?.roles?.[0]?.name || (user?.is_superuser ? "Super Admin" : "Staff");

  return (
    <header className="h-16 bg-white border-b border-[#E7DED5] flex items-center justify-between px-6 sticky top-0 z-30 shadow-xs">
      {/* Search Input */}
      <div className="flex items-center gap-3 w-96">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search students, staff, admission IDs, or invoices (Ctrl+K)..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#6F4E37] focus:border-[#6F4E37] text-[#29231F] placeholder-[#766B63]"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Academic Session Pill */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E7DED5] rounded-full text-xs font-medium text-[#4A3325]">
          <Calendar className="w-3.5 h-3.5 text-[#6F4E37]" />
          <span>Session: <strong className="font-semibold">{academicYear}</strong></span>
        </div>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-2 rounded-lg text-[#766B63] hover:text-[#4A3325] hover:bg-[#FAF8F5] relative transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B54747] ring-2 ring-white"></span>
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E7DED5] rounded-xl shadow-lg p-3 z-50 animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center justify-between pb-2 border-b border-[#E7DED5]">
                <h3 className="text-xs font-semibold text-[#29231F]">Notifications</h3>
                <span className="text-[10px] text-[#6F4E37] font-medium cursor-pointer">Mark all read</span>
              </div>
              <div className="py-2 space-y-2 text-xs">
                <div className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]/60">
                  <p className="font-semibold text-[#29231F]">Fee Collection Milestone</p>
                  <p className="text-[11px] text-[#766B63]">Q1 fee collection passed 85% target.</p>
                  <span className="text-[9px] text-[#B08968]">10m ago</span>
                </div>
                <div className="p-2 rounded-lg hover:bg-[#FAF8F5]">
                  <p className="font-semibold text-[#29231F]">Admission Enquiry</p>
                  <p className="text-[11px] text-[#766B63]">3 new class XI applications received.</p>
                  <span className="text-[9px] text-[#766B63]">1h ago</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-[1px] bg-[#E7DED5]"></div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-[#FAF8F5] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center font-bold text-xs border border-[#D7CCC0]">
              {user ? user.first_name[0] + user.last_name[0] : "AD"}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-[#29231F] leading-tight">
                {user ? `${user.first_name} ${user.last_name}` : "Administrator"}
              </p>
              <div className="flex items-center gap-1">
                <Shield className="w-2.5 h-2.5 text-[#6F4E37]" />
                <span className="text-[10px] text-[#766B63] font-medium">{primaryRole}</span>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#766B63]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E7DED5] rounded-xl shadow-lg p-2 z-50">
              <div className="px-3 py-2 border-b border-[#E7DED5] mb-1">
                <p className="text-xs font-semibold text-[#29231F]">{user?.email}</p>
                <p className="text-[11px] text-[#766B63]">Logged in as {primaryRole}</p>
              </div>

              <button
                onClick={() => {
                  setProfileOpen(false);
                  router.push("/settings");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#29231F] hover:bg-[#FAF8F5] rounded-lg transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#766B63]" />
                <span>Account Profile</span>
              </button>

              <div className="my-1 border-t border-[#E7DED5]"></div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#B54747] hover:bg-[#FAF8F5] rounded-lg transition-colors font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
