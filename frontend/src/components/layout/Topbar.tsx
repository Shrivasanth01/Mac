"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Calendar,
  ChevronDown,
  LogOut,
  User,
  Shield,
  Menu,
  School,
  ExternalLink,
} from "lucide-react";
import { UserSummary, SchoolData, removeStoredToken, api } from "@/lib/api";
import { Badge } from "../ui/Badge";

interface TopbarProps {
  user: UserSummary | null;
  school?: SchoolData | null;
  academicYear?: string;
  onMenuClick?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  user,
  school,
  academicYear = "2026-2027",
  onMenuClick,
}) => {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    } finally {
      removeStoredToken();
      router.push("/login");
    }
  };

  const primaryRole =
    user?.roles?.[0]?.name || (user?.is_superuser ? "Super Admin" : "Staff");

  const fetchNotifs = async () => {
    try {
      const [list, countRes] = await Promise.all([
        api.getNotifications(8),
        api.getUnreadNotificationsCount().catch(() => ({ unread_count: 0 })),
      ]);
      setNotifications(list || []);
      setUnreadCount(countRes.unread_count || 0);
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.is_read) {
      try {
        await api.markNotificationRead(notif.id);
        setUnreadCount((prev) => Math.max(0, prev - 1));
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
      } catch {
        // ignore
      }
    }
    setNotificationsOpen(false);
    if (notif.link_url) {
      router.push(notif.link_url);
    }
  };

  const userRoleSlugs =
    user?.roles?.map((r) => r.slug) || (user?.is_superuser ? ["super_admin"] : []);
  const isSuperOrAdmin =
    userRoleSlugs.includes("super_admin") ||
    userRoleSlugs.includes("school_admin") ||
    userRoleSlugs.includes("principal");
  const hasTeacher = userRoleSlugs.includes("teacher") || userRoleSlugs.includes("class_teacher");
  const hasParent = userRoleSlugs.includes("parent");
  const hasStudent = userRoleSlugs.includes("student");

  const profileLink =
    hasStudent && !isSuperOrAdmin
      ? "/portal"
      : hasParent && !isSuperOrAdmin
      ? "/parent"
      : hasTeacher && !isSuperOrAdmin
      ? "/teacher"
      : "/settings";

  const institutionName = school?.name || "MM Model School";

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-[#EBE3DA] flex items-center justify-between px-4 md:px-6 sticky top-0 z-30 shadow-2xs">
      {/* Left: Mobile trigger & Institution Context */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="p-2 rounded-xl text-[#7E6C60] hover:text-[#33271F] hover:bg-[#F7F4EF] md:hidden transition-colors"
          aria-label="Open sidebar navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#F7F4EF] border border-[#EBE3DA] flex items-center justify-center text-[#76533E]">
            <School className="w-3.5 h-3.5" />
          </div>
          <div className="leading-tight">
            <span className="text-xs font-semibold text-[#33271F] block truncate max-w-[200px] md:max-w-xs">
              {institutionName}
            </span>
            <span className="text-[10px] text-[#A58A73] font-medium flex items-center gap-1">
              <span>Session {academicYear}</span>
              <span>•</span>
              <span className="text-[#2E6F40] font-semibold">Active Term</span>
            </span>
          </div>
        </div>
      </div>

      {/* Right Actions: Search shortcut, Notification Drawer, Profile */}
      <div className="flex items-center gap-3">
        {/* Notifications Hub */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-2 rounded-xl text-[#7E6C60] hover:text-[#33271F] hover:bg-[#F7F4EF] border border-[#EBE3DA] relative transition-colors cursor-pointer"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#A83232] text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#EBE3DA] py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-2 border-b border-[#EBE3DA] flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-[#33271F]">Notifications</h3>
                  <p className="text-[10px] text-[#A58A73]">
                    {unreadCount} unread institutional alerts
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-medium text-[#76533E] hover:underline"
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-[#F7F4EF]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#7E6C60]">
                    No new notifications
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => handleNotificationClick(n)}
                      className={`p-3 text-xs hover:bg-[#F7F4EF] cursor-pointer transition-colors flex items-start gap-3 ${
                        !n.is_read ? "bg-[#F7F4EF]/60" : ""
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.is_read ? "bg-[#76533E]" : "bg-transparent"}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium ${!n.is_read ? "text-[#33271F] font-semibold" : "text-[#7E6C60]"}`}>
                          {n.title}
                        </p>
                        <p className="text-[11px] text-[#A58A73] truncate mt-0.5">
                          {n.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-4 py-2 border-t border-[#EBE3DA] bg-[#F7F4EF] text-center">
                <button
                  onClick={() => {
                    setNotificationsOpen(false);
                    router.push("/notifications");
                  }}
                  className="text-xs font-medium text-[#76533E] hover:underline"
                >
                  View Notifications Center
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2.5 p-1.5 pl-2.5 rounded-xl border border-[#EBE3DA] hover:bg-[#F7F4EF] transition-colors cursor-pointer"
            aria-label="User profile menu"
          >
            <div className="w-7 h-7 rounded-lg bg-[#76533E] text-white flex items-center justify-center font-semibold text-xs shrink-0 shadow-2xs">
              {user?.first_name ? user.first_name[0].toUpperCase() : "U"}
            </div>
            <div className="text-left hidden lg:block leading-tight">
              <span className="text-xs font-semibold text-[#33271F] block">
                {user?.first_name || user?.username}
              </span>
              <span className="text-[10px] text-[#A58A73] capitalize font-normal">
                {primaryRole}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#766B63] hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E7DED5] py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-2.5 border-b border-[#E7DED5]">
                <p className="text-xs font-bold text-[#29231F]">
                  {user?.first_name ? `${user.first_name} ${user.last_name || ""}` : user?.username}
                </p>
                <p className="text-[11px] text-[#766B63] truncate mt-0.5">{user?.email}</p>
                <div className="mt-1.5">
                  <Badge variant="info" size="sm">
                    {primaryRole}
                  </Badge>
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    router.push(profileLink);
                  }}
                  className="w-full px-4 py-2 text-xs text-[#29231F] hover:bg-[#FAF8F5] flex items-center gap-2.5 transition-colors text-left"
                >
                  <User className="w-3.5 h-3.5 text-[#766B63]" />
                  <span>My Portal Profile</span>
                </button>

                {isSuperOrAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      router.push("/settings");
                    }}
                    className="w-full px-4 py-2 text-xs text-[#29231F] hover:bg-[#FAF8F5] flex items-center gap-2.5 transition-colors text-left"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#766B63]" />
                    <span>School Configuration</span>
                  </button>
                )}
              </div>

              <div className="pt-1 border-t border-[#E7DED5]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-xs text-[#C53030] hover:bg-[#FEF2F2] flex items-center gap-2.5 transition-colors text-left font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
