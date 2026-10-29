"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Search, Bell, Calendar, ChevronDown, LogOut, User, Shield, Menu, Compass, Briefcase, UserCheck, LayoutDashboard } from "lucide-react";
import { UserSummary, removeStoredToken, api } from "@/lib/api";

interface TopbarProps {
  user: UserSummary | null;
  academicYear?: string;
  onMenuClick?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ user, academicYear = "2026-2027", onMenuClick }) => {
  const router = useRouter();
  const pathname = usePathname();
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

  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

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
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.is_read) {
      try {
        await api.markNotificationRead(notif.id);
        setUnreadCount(prev => Math.max(0, prev - 1));
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
      } catch {
        // ignore
      }
    }
    setNotificationsOpen(false);
    if (notif.link_url) {
      router.push(notif.link_url);
    }
  };

  const userRoleSlugs = user?.roles?.map((r) => r.slug) || (user?.is_superuser ? ["super_admin"] : []);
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

  return (
    <header className="h-16 bg-white border-b border-[#E7DED5] flex items-center justify-between px-4 md:px-6 sticky top-0 z-30 shadow-xs">
      {/* Left Area: Mobile Menu Toggle & Search */}
      <div className="flex items-center gap-2 sm:gap-3">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="md:hidden p-2 rounded-lg text-[#766B63] hover:text-[#4A3325] hover:bg-[#FAF8F5] transition-colors"
            title="Open menu"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="relative w-44 sm:w-64 md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search students, records (Ctrl+K)..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#6F4E37] focus:border-[#6F4E37] text-[#29231F] placeholder-[#766B63]"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Academic Session Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E7DED5] rounded-full text-xs font-medium text-[#4A3325]">
          <Calendar className="w-3.5 h-3.5 text-[#6F4E37]" />
          <span>Session: <strong className="font-semibold">{academicYear}</strong></span>
        </div>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              if (!notificationsOpen) fetchNotifs();
            }}
            className="p-2 rounded-lg text-[#766B63] hover:text-[#4A3325] hover:bg-[#FAF8F5] relative transition-colors cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#B54747] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-white border border-[#E7DED5] rounded-xl shadow-lg p-3 z-50 animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center justify-between pb-2 border-b border-[#E7DED5]">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-[#29231F]">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#6F4E37]/10 text-[#6F4E37] text-[10px] font-semibold">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
                <button
                  onClick={handleMarkAllRead}
                  className="text-[10px] text-[#6F4E37] hover:underline font-medium cursor-pointer"
                >
                  Mark all read
                </button>
              </div>

              <div className="py-2 space-y-1.5 max-h-72 overflow-y-auto text-xs">
                {notifications.length === 0 ? (
                  <p className="text-center py-4 text-[#766B63] text-xs">No notifications right now.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => handleNotificationClick(n)}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                        n.is_read
                          ? "bg-white border-transparent hover:bg-[#FAF8F5]"
                          : "bg-[#FAF8F5] border-[#E8DCCF] hover:border-[#6F4E37]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <p className={`text-xs ${n.is_read ? "font-medium text-[#29231F]" : "font-bold text-[#4A3325]"}`}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6F4E37]"></span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#766B63] line-clamp-2">{n.message}</p>
                      <span className="text-[9px] text-[#B08968] font-medium mt-1 inline-block">
                        {n.created_at ? new Date(n.created_at).toLocaleDateString() : "Recent"}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 mt-1 border-t border-[#E7DED5] flex items-center justify-between text-[11px]">
                <button
                  onClick={() => {
                    setNotificationsOpen(false);
                    router.push("/notifications");
                  }}
                  className="text-[#6F4E37] font-semibold hover:underline cursor-pointer flex items-center gap-1"
                >
                  View All Notifications &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-[1px] bg-[#E7DED5]"></div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 sm:gap-3 p-1.5 rounded-lg hover:bg-[#FAF8F5] transition-colors"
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
            <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E7DED5] rounded-xl shadow-lg p-2 z-50">
              <div className="px-3 py-2 border-b border-[#E7DED5] mb-1">
                <p className="text-xs font-semibold text-[#29231F]">{user?.email}</p>
                <p className="text-[11px] text-[#766B63]">Active Role: {primaryRole}</p>
              </div>

              {/* Role / Portal Switcher if applicable */}
              {(isSuperOrAdmin || (hasTeacher && hasParent)) && (
                <div className="px-2 py-1 mb-1 border-b border-[#E7DED5]">
                  <p className="px-1 text-[10px] uppercase font-bold text-[#766B63] tracking-wider mb-1">
                    Switch Workspace
                  </p>
                  {isSuperOrAdmin && (
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        router.push("/dashboard");
                      }}
                      className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                        pathname === "/dashboard"
                          ? "bg-[#6F4E37] text-white font-semibold"
                          : "text-[#29231F] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                      <span>Admin Dashboard</span>
                    </button>
                  )}
                  {(isSuperOrAdmin || hasTeacher) && (
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        router.push("/teacher");
                      }}
                      className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                        pathname === "/teacher"
                          ? "bg-[#6F4E37] text-white font-semibold"
                          : "text-[#29231F] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <Briefcase className="w-3.5 h-3.5 shrink-0" />
                      <span>Teacher Workspace</span>
                    </button>
                  )}
                  {(isSuperOrAdmin || hasParent) && (
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        router.push("/parent");
                      }}
                      className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                        pathname === "/parent"
                          ? "bg-[#6F4E37] text-white font-semibold"
                          : "text-[#29231F] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Parent Portal</span>
                    </button>
                  )}
                  {(isSuperOrAdmin || hasStudent) && (
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        router.push("/portal");
                      }}
                      className={`w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                        pathname === "/portal"
                          ? "bg-[#6F4E37] text-white font-semibold"
                          : "text-[#29231F] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                      <span>Student Portal</span>
                    </button>
                  )}
                </div>
              )}

              <button
                onClick={() => {
                  setProfileOpen(false);
                  router.push(profileLink);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#29231F] hover:bg-[#FAF8F5] rounded-lg transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#766B63]" />
                <span>My Profile & Settings</span>
              </button>

              <button
                onClick={() => {
                  setProfileOpen(false);
                  router.push("/notifications?tab=preferences");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#29231F] hover:bg-[#FAF8F5] rounded-lg transition-colors"
              >
                <Bell className="w-3.5 h-3.5 text-[#766B63]" />
                <span>Notification Preferences</span>
              </button>

              <div className="my-1 border-t border-[#E7DED5]"></div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#B54747] hover:bg-[#FAF8F5] rounded-lg transition-colors font-medium cursor-pointer"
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
