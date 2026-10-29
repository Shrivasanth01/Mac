"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  NotificationItemRecord,
  NotificationPreferenceRecord,
  NotificationDeliveryLogRecord,
  UserSummary,
} from "@/lib/api";
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Clock,
  Filter,
  CheckCheck,
  Send,
  Sliders,
  FileText,
  Mail,
  Smartphone,
  Radio,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldAlert,
  Search,
} from "lucide-react";

function NotificationsContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "inbox";

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [currentUser, setCurrentUser] = useState<UserSummary | null>(null);

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationItemRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Pagination & Filter State
  const [page, setPage] = useState<number>(1);
  const pageSize = 15;
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [readFilter, setReadFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Preferences State
  const [preferences, setPreferences] = useState<NotificationPreferenceRecord | null>(null);
  const [prefLoading, setPrefLoading] = useState<boolean>(false);
  const [prefSaving, setPrefSaving] = useState<boolean>(false);
  const [prefSuccess, setPrefSuccess] = useState<string | null>(null);

  // Delivery Logs State (Admin only)
  const [deliveryLogs, setDeliveryLogs] = useState<NotificationDeliveryLogRecord[]>([]);
  const [logsLoading, setLogsLoading] = useState<boolean>(false);
  const [logChannelFilter, setLogChannelFilter] = useState<string>("all");

  // Test Dispatch Form
  const [testChannel, setTestChannel] = useState<string>("Email");
  const [testRecipient, setTestRecipient] = useState<string>("");
  const [testTemplate, setTestTemplate] = useState<string>("attendance_absent");
  const [testTitle, setTestTitle] = useState<string>("Urgent Academic Notice");
  const [testMessage, setTestMessage] = useState<string>("This is an institutional test message.");
  const [testDispatching, setTestDispatching] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  // Check roles
  const isAdmin = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.is_superuser) return true;
    const slugs = (currentUser.roles || []).map((r: any) =>
      typeof r === "string" ? r.toLowerCase() : r.slug ? r.slug.toLowerCase() : ""
    );
    return slugs.some((s: string) => ["super_admin", "school_admin", "principal"].includes(s));
  }, [currentUser]);

  // Load User & Preferences
  useEffect(() => {
    const init = async () => {
      try {
        const u = await api.getMe();
        setCurrentUser(u);
      } catch (err) {
        console.error("Failed to load user info", err);
      }
    };
    init();
  }, []);

  // Fetch Notifications
  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const skip = (page - 1) * pageSize;
      const res = await api.getNotificationHistory({
        skip,
        limit: pageSize,
        type: typeFilter !== "all" ? typeFilter : undefined,
        is_read: readFilter === "unread" ? false : readFilter === "read" ? true : undefined,
        priority: priorityFilter !== "all" ? priorityFilter : undefined,
      });
      setNotifications(res.items || []);
      setTotalCount(res.total || 0);
      setUnreadCount(res.unread_count || 0);
    } catch (err) {
      console.error("Failed to fetch notification history", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "inbox") {
      fetchNotifications();
    }
  }, [page, typeFilter, readFilter, priorityFilter, activeTab]);

  // Load Preferences
  useEffect(() => {
    if (activeTab === "preferences") {
      const loadPref = async () => {
        setPrefLoading(true);
        try {
          const p = await api.getNotificationPreferences();
          setPreferences(p);
        } catch (err) {
          console.error("Failed to load notification preferences", err);
        } finally {
          setPrefLoading(false);
        }
      };
      loadPref();
    }
  }, [activeTab]);

  // Load Delivery Logs
  useEffect(() => {
    if (activeTab === "logs" && isAdmin) {
      const loadLogs = async () => {
        setLogsLoading(true);
        try {
          const logs = await api.getDeliveryLogs({
            channel: logChannelFilter !== "all" ? logChannelFilter : undefined,
            limit: 50,
          });
          setDeliveryLogs(logs || []);
        } catch (err) {
          console.error("Failed to load delivery logs", err);
        } finally {
          setLogsLoading(false);
        }
      };
      loadLogs();
    }
  }, [activeTab, logChannelFilter, isAdmin]);

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error("Failed to mark notification read", err);
    }
  };

  const handleMarkAllRead = async () => {
    setActionLoading(true);
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!preferences) return;
    setPrefSaving(true);
    setPrefSuccess(null);
    try {
      const updated = await api.updateNotificationPreferences({
        in_app_enabled: preferences.in_app_enabled,
        email_enabled: preferences.email_enabled,
        sms_enabled: preferences.sms_enabled,
        push_enabled: preferences.push_enabled,
        attendance_alerts: preferences.attendance_alerts,
        fee_reminders: preferences.fee_reminders,
        exam_updates: preferences.exam_updates,
        homework_alerts: preferences.homework_alerts,
        announcements: preferences.announcements,
        messages: preferences.messages,
      });
      setPreferences(updated);
      setPrefSuccess("Notification preferences successfully updated.");
      setTimeout(() => setPrefSuccess(null), 4000);
    } catch (err) {
      console.error("Failed to update preferences", err);
    } finally {
      setPrefSaving(false);
    }
  };

  const handleSendTestDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestDispatching(true);
    setTestResult(null);
    try {
      const res = await api.testNotificationSend({
        channel: testChannel,
        recipient: testRecipient,
        template_type: testTemplate,
        title: testTitle,
        message: testMessage,
      });
      setTestResult(res);
    } catch (err: any) {
      setTestResult({
        success: false,
        status: "Failed",
        message: err.message || "Dispatch execution failed",
      });
    } finally {
      setTestDispatching(false);
    }
  };

  // Filtered notifications
  const filteredNotifications = useMemo(() => {
    if (!searchQuery.trim()) return notifications;
    const q = searchQuery.toLowerCase();
    return notifications.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        n.type.toLowerCase().includes(q)
    );
  }, [notifications, searchQuery]);

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const getTypeBadge = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("attendance"))
      return "bg-[#FBEAE8] text-[#B54747] border-[#F2C2BD]";
    if (t.includes("fee") || t.includes("invoice"))
      return "bg-[#FEF6EE] text-[#B7791F] border-[#F9DBAF]";
    if (t.includes("exam") || t.includes("result") || t.includes("mark"))
      return "bg-[#EEF4FF] text-[#3538CD] border-[#C7D7FE]";
    if (t.includes("homework"))
      return "bg-[#F4F3FF] text-[#5925DC] border-[#D9D6FE]";
    if (t.includes("announcement"))
      return "bg-[#FDF2FA] text-[#C11574] border-[#FCE7F6]";
    return "bg-[#F4F0EC] text-[#6F4E37] border-[#E8DCCF]";
  };

  const getPriorityBadge = (priority?: string) => {
    const p = (priority || "Normal").toLowerCase();
    if (p === "urgent")
      return "bg-[#B54747] text-white font-bold";
    if (p === "important")
      return "bg-[#B7791F] text-white font-medium";
    return "bg-[#E7DED5] text-[#4A3325]";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#6F4E37]/10 flex items-center justify-center text-[#6F4E37]">
                <Bell className="w-4 h-4" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#29231F]">
                Institutional Notifications & Communication
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#766B63] mt-1">
              Multi-channel delivery alerts, school circulars, preferences, and delivery audit logs
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "inbox" && unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={actionLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#5C3E28] transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="w-3.5 h-3.5" />
                )}
                <span>Mark All Read ({unreadCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#E7DED5] gap-4 overflow-x-auto text-sm">
          <button
            onClick={() => setActiveTab("inbox")}
            className={`pb-3 font-semibold transition-colors flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === "inbox"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notification History</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#B54747] text-white font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("preferences")}
            className={`pb-3 font-semibold transition-colors flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === "preferences"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Notification Preferences</span>
          </button>

          {isAdmin && (
            <>
              <button
                onClick={() => setActiveTab("logs")}
                className={`pb-3 font-semibold transition-colors flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeTab === "logs"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Delivery Logs Audit</span>
              </button>

              <button
                onClick={() => setActiveTab("test_send")}
                className={`pb-3 font-semibold transition-colors flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeTab === "test_send"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Send className="w-4 h-4" />
                <span>Send Test Dispatch</span>
              </button>
            </>
          )}
        </div>

        {/* TAB 1: NOTIFICATION HISTORY */}
        {activeTab === "inbox" && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="bg-[#FAF8F5] border border-[#E7DED5] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Search */}
                <div className="relative min-w-[200px]">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#766B63]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search in notifications..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                {/* Type Filter */}
                <select
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="bg-white border border-[#E7DED5] rounded-lg px-2.5 py-1.5 text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Categories</option>
                  <option value="Attendance">Attendance Alerts</option>
                  <option value="Fee">Fee Reminders</option>
                  <option value="Exam">Exam Updates</option>
                  <option value="Homework">Homework</option>
                  <option value="Announcement">Announcements</option>
                </select>

                {/* Read / Unread Filter */}
                <select
                  value={readFilter}
                  onChange={(e) => {
                    setReadFilter(e.target.value);
                    setPage(1);
                  }}
                  className="bg-white border border-[#E7DED5] rounded-lg px-2.5 py-1.5 text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Status</option>
                  <option value="unread">Unread Only</option>
                  <option value="read">Read Only</option>
                </select>

                {/* Priority Filter */}
                <select
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setPage(1);
                  }}
                  className="bg-white border border-[#E7DED5] rounded-lg px-2.5 py-1.5 text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Priorities</option>
                  <option value="Normal">Normal</option>
                  <option value="Important">Important</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div className="text-xs text-[#766B63] font-medium">
                Showing {filteredNotifications.length} of {totalCount} records
              </div>
            </div>

            {/* List */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-7 h-7 animate-spin text-[#6F4E37]" />
                <p className="text-xs text-[#766B63]">Loading notification history...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="bg-white border border-[#E7DED5] rounded-xl p-12 text-center">
                <div className="w-12 h-12 rounded-full bg-[#FAF8F5] text-[#766B63] flex items-center justify-center mx-auto mb-3">
                  <Bell className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-[#29231F]">No notifications found</h3>
                <p className="text-xs text-[#766B63] mt-1 max-w-sm mx-auto">
                  You are all caught up. Notifications related to attendance, examination, homework, and finance will show up here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      notif.is_read
                        ? "bg-white border-[#E7DED5] hover:bg-[#FAF8F5]"
                        : "bg-[#FAF8F5] border-[#D9C4B2] shadow-xs"
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div
                        className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                          notif.is_read ? "bg-transparent" : "bg-[#6F4E37]"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getTypeBadge(
                              notif.type
                            )}`}
                          >
                            {notif.type}
                          </span>
                          {notif.priority && notif.priority !== "Normal" && (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] ${getPriorityBadge(
                                notif.priority
                              )}`}
                            >
                              {notif.priority}
                            </span>
                          )}
                          <span className="text-[10px] text-[#766B63] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(notif.created_at).toLocaleString([], {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>

                        <h4
                          className={`text-sm ${
                            notif.is_read
                              ? "font-medium text-[#29231F]"
                              : "font-bold text-[#4A3325]"
                          }`}
                        >
                          {notif.title}
                        </h4>
                        <p className="text-xs text-[#766B63] mt-0.5 whitespace-pre-wrap leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {notif.link_url && (
                        <a
                          href={notif.link_url}
                          onClick={() => !notif.is_read && handleMarkAsRead(notif.id)}
                          className="px-2.5 py-1 text-xs rounded-lg border border-[#E7DED5] text-[#6F4E37] hover:bg-white flex items-center gap-1 font-medium"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {!notif.is_read && (
                        <button
                          onClick={() => handleMarkAsRead(notif.id)}
                          title="Mark as read"
                          className="p-1.5 rounded-lg text-[#766B63] hover:text-[#6F4E37] hover:bg-white transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E7DED5] pt-4">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E7DED5] text-xs font-medium text-[#29231F] disabled:opacity-40 hover:bg-[#FAF8F5] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="text-xs text-[#766B63]">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E7DED5] text-xs font-medium text-[#29231F] disabled:opacity-40 hover:bg-[#FAF8F5] cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PREFERENCES */}
        {activeTab === "preferences" && (
          <div className="bg-white border border-[#E7DED5] rounded-xl p-6 max-w-3xl space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#29231F]">User Notification Preferences</h2>
              <p className="text-xs text-[#766B63] mt-0.5">
                Configure your preferred delivery channels and which event categories send alerts
              </p>
            </div>

            {prefSuccess && (
              <div className="p-3 bg-[#EEF8F1] border border-[#BDE3C8] rounded-lg text-xs text-[#1E7E34] font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{prefSuccess}</span>
              </div>
            )}

            {prefLoading || !preferences ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#6F4E37]" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Channels */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#766B63] mb-3">
                    Active Delivery Channels
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center justify-between p-3.5 border border-[#E7DED5] rounded-xl cursor-pointer hover:bg-[#FAF8F5] transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#6F4E37]/10 text-[#6F4E37] flex items-center justify-center">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#29231F]">In-App Alerts</p>
                          <p className="text-[11px] text-[#766B63]">Top bell and notification center</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.in_app_enabled}
                        onChange={(e) =>
                          setPreferences({ ...preferences, in_app_enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 border border-[#E7DED5] rounded-xl cursor-pointer hover:bg-[#FAF8F5] transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#6F4E37]/10 text-[#6F4E37] flex items-center justify-center">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#29231F]">Email Dispatch</p>
                          <p className="text-[11px] text-[#766B63]">Official templates to verified email</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.email_enabled}
                        onChange={(e) =>
                          setPreferences({ ...preferences, email_enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 border border-[#E7DED5] rounded-xl cursor-pointer hover:bg-[#FAF8F5] transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#6F4E37]/10 text-[#6F4E37] flex items-center justify-center">
                          <Smartphone className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#29231F]">SMS Alerts</p>
                          <p className="text-[11px] text-[#766B63]">Urgent alerts to verified mobile</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.sms_enabled}
                        onChange={(e) =>
                          setPreferences({ ...preferences, sms_enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3.5 border border-[#E7DED5] rounded-xl cursor-pointer hover:bg-[#FAF8F5] transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#6F4E37]/10 text-[#6F4E37] flex items-center justify-center">
                          <Radio className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#29231F]">Web Push</p>
                          <p className="text-[11px] text-[#766B63]">Browser push notification popups</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.push_enabled}
                        onChange={(e) =>
                          setPreferences({ ...preferences, push_enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </label>
                  </div>
                </div>

                {/* Event Categories */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#766B63] mb-3">
                    Event Categories
                  </h3>
                  <div className="space-y-2 border border-[#E7DED5] rounded-xl p-3 divide-y divide-[#E7DED5]">
                    <div className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-xs font-semibold text-[#29231F]">Attendance Alerts</p>
                        <p className="text-[11px] text-[#766B63]">Absence and consecutive leave notices</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.attendance_alerts}
                        onChange={(e) =>
                          setPreferences({ ...preferences, attendance_alerts: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-xs font-semibold text-[#29231F]">Fee & Invoice Reminders</p>
                        <p className="text-[11px] text-[#766B63]">Invoice issue notices & payment due alerts</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.fee_reminders}
                        onChange={(e) =>
                          setPreferences({ ...preferences, fee_reminders: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-xs font-semibold text-[#29231F]">Examinations & Results</p>
                        <p className="text-[11px] text-[#766B63]">Timetable releases & marks publication</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.exam_updates}
                        onChange={(e) =>
                          setPreferences({ ...preferences, exam_updates: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-xs font-semibold text-[#29231F]">Homework & Curriculum</p>
                        <p className="text-[11px] text-[#766B63]">Assignment notices and submission deadlines</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.homework_alerts}
                        onChange={(e) =>
                          setPreferences({ ...preferences, homework_alerts: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-xs font-semibold text-[#29231F]">Circulars & Announcements</p>
                        <p className="text-[11px] text-[#766B63]">General, holiday, and event circulars</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={preferences.announcements}
                        onChange={(e) =>
                          setPreferences({ ...preferences, announcements: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#6F4E37]"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleSavePreferences}
                    disabled={prefSaving}
                    className="px-5 py-2 rounded-lg bg-[#6F4E37] text-white text-xs font-semibold hover:bg-[#5C3E28] transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {prefSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Preference Settings</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DELIVERY LOGS AUDIT (ADMIN ONLY) */}
        {activeTab === "logs" && isAdmin && (
          <div className="space-y-4">
            <div className="bg-[#FAF8F5] border border-[#E7DED5] rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#29231F]">Channel Filter:</span>
                <select
                  value={logChannelFilter}
                  onChange={(e) => setLogChannelFilter(e.target.value)}
                  className="bg-white border border-[#E7DED5] rounded-lg px-2.5 py-1 text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Channels</option>
                  <option value="Email">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="In-App">In-App</option>
                  <option value="Push">Push</option>
                </select>
              </div>
              <span className="text-xs text-[#766B63]">{deliveryLogs.length} logged dispatches</span>
            </div>

            {logsLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-[#6F4E37]" />
              </div>
            ) : deliveryLogs.length === 0 ? (
              <div className="bg-white border border-[#E7DED5] rounded-xl p-8 text-center text-xs text-[#766B63]">
                No delivery logs recorded yet.
              </div>
            ) : (
              <div className="bg-white border border-[#E7DED5] rounded-xl overflow-x-auto shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Timestamp</th>
                      <th className="py-2.5 px-3">Channel</th>
                      <th className="py-2.5 px-3">Event Type</th>
                      <th className="py-2.5 px-3">Recipient</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Provider ID / Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5]">
                    {deliveryLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 px-3 text-[#766B63]">
                          {new Date(log.created_at).toLocaleString([], {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#29231F]">{log.channel}</span>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#4A3325]">{log.event_type}</td>
                        <td className="py-2.5 px-3 text-[#766B63] font-mono text-[11px]">
                          {log.recipient_address || "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              log.status === "Delivered" || log.status === "Sent"
                                ? "bg-[#EEF8F1] text-[#1E7E34]"
                                : log.status === "Skipped"
                                ? "bg-[#F4F0EC] text-[#766B63]"
                                : "bg-[#FBEAE8] text-[#B54747]"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#766B63] font-mono text-[10px]">
                          {log.error_message ? (
                            <span className="text-[#B54747]">{log.error_message}</span>
                          ) : (
                            log.provider_message_id || "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TEST DISPATCH TOOL (ADMIN ONLY) */}
        {activeTab === "test_send" && isAdmin && (
          <div className="bg-white border border-[#E7DED5] rounded-xl p-6 max-w-2xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-[#29231F]">Test Multi-Channel Dispatch Pipeline</h2>
              <p className="text-xs text-[#766B63] mt-0.5">
                Verify provider configuration and template rendering in development mode without incurring provider charges
              </p>
            </div>

            <form onSubmit={handleSendTestDispatch} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Channel
                  </label>
                  <select
                    value={testChannel}
                    onChange={(e) => setTestChannel(e.target.value)}
                    className="w-full bg-white border border-[#E7DED5] rounded-lg p-2 text-xs focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="Email">Email (SMTP)</option>
                    <option value="SMS">SMS Gateway</option>
                    <option value="Push">Web Push</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Template Variant
                  </label>
                  <select
                    value={testTemplate}
                    onChange={(e) => setTestTemplate(e.target.value)}
                    className="w-full bg-white border border-[#E7DED5] rounded-lg p-2 text-xs focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="attendance_absent">Attendance Absent Notice</option>
                    <option value="fee_reminder">Fee Invoice Due Reminder</option>
                    <option value="exam_schedule">Examination Schedule</option>
                    <option value="homework_assigned">Homework Assignment</option>
                    <option value="announcement">Official Circular</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#29231F] mb-1">
                  Recipient Address ({testChannel === "Email" ? "Email Address" : "Phone Number"})
                </label>
                <input
                  type="text"
                  required
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  placeholder={
                    testChannel === "Email" ? "principal@school.edu.in" : "+919876543210"
                  }
                  className="w-full bg-white border border-[#E7DED5] rounded-lg p-2 text-xs focus:outline-none focus:border-[#6F4E37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#29231F] mb-1">Title</label>
                <input
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="w-full bg-white border border-[#E7DED5] rounded-lg p-2 text-xs focus:outline-none focus:border-[#6F4E37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#29231F] mb-1">Message Body</label>
                <textarea
                  rows={3}
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  className="w-full bg-white border border-[#E7DED5] rounded-lg p-2 text-xs focus:outline-none focus:border-[#6F4E37]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={testDispatching}
                  className="px-5 py-2 rounded-lg bg-[#6F4E37] text-white text-xs font-semibold hover:bg-[#5C3E28] transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {testDispatching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Dispatch Test Message</span>
                </button>
              </div>
            </form>

            {testResult && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-1 ${
                  testResult.success
                    ? "bg-[#EEF8F1] border-[#BDE3C8] text-[#1E7E34]"
                    : "bg-[#FBEAE8] border-[#F2C2BD] text-[#B54747]"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  <span>Status: {testResult.status}</span>
                </div>
                <p>{testResult.message}</p>
                {testResult.recipient && (
                  <p className="font-mono text-[11px]">Recipient: {testResult.recipient}</p>
                )}
                {testResult.delivery_log_id && (
                  <p className="font-mono text-[11px]">Audit Log ID: {testResult.delivery_log_id}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function NotificationsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-screen w-full items-center justify-center bg-[#FAF8F5]">
          <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37]" />
        </div>
      }
    >
      <NotificationsContent />
    </React.Suspense>
  );
}
