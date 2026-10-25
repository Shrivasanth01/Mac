"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  AnnouncementItemRecord,
  NotificationItemRecord,
  ClassItem,
} from "@/lib/api";
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  Building,
  Bell,
  Send,
  Trash2,
  X,
  Loader2,
  FileText,
  ShieldAlert,
  GraduationCap,
  Users,
  Sparkles,
  ExternalLink,
  Tag,
  Radio,
} from "lucide-react";

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementItemRecord[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItemRecord | null>(null);

  // Form states
  const [createForm, setCreateForm] = useState({
    title: "",
    content: "",
    category: "Academic",
    priority: "Normal",
    target_audience: "All",
    target_class_id: 0,
    attachment_url: "",
  });

  const [broadcastForm, setBroadcastForm] = useState({
    title: "Dense Fog Weather Advisory",
    message: "Due to severe winter fog, school buses will ply 30 minutes later than regular timings tomorrow. Morning assembly stands cancelled.",
    notification_type: "Emergency",
    audience_role: "all",
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [annRes, classRes] = await Promise.all([
        api.getAnnouncements().catch(() => []),
        api.getClasses().catch(() => []),
      ]);
      setAnnouncements(annRes || []);
      setClasses(classRes || []);
    } catch (err: any) {
      console.error("Failed to load announcements:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load circulars." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((ann) => {
      const matchCat = categoryFilter === "all" || ann.category.toLowerCase() === categoryFilter.toLowerCase();
      const matchPri = priorityFilter === "all" || ann.priority.toLowerCase() === priorityFilter.toLowerCase();
      const matchSearch =
        !searchQuery ||
        ann.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ann.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchPri && matchSearch;
    });
  }, [announcements, categoryFilter, priorityFilter, searchQuery]);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await api.createAnnouncement({
        title: createForm.title,
        content: createForm.content,
        category: createForm.category as any,
        priority: createForm.priority as any,
        target_audience: createForm.target_audience as any,
        target_class_id: createForm.target_class_id > 0 ? createForm.target_class_id : undefined,
        attachment_url: createForm.attachment_url || undefined,
      });

      setShowCreateModal(false);
      setFeedback({ type: "success", message: "Official circular published and broadcast successfully!" });
      setCreateForm({
        title: "",
        content: "",
        category: "Academic",
        priority: "Normal",
        target_audience: "All",
        target_class_id: 0,
        attachment_url: "",
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to publish announcement." });
    } finally {
      setActionLoading(false);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const res = await api.broadcastNotification({
        title: broadcastForm.title,
        message: broadcastForm.message,
        notification_type: broadcastForm.notification_type,
        audience_role: broadcastForm.audience_role,
      });

      setShowBroadcastModal(false);
      setFeedback({ type: "success", message: `System notification broadcast to ${res.count} recipient accounts!` });
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to broadcast notification." });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    if (!confirm("Are you sure you want to retract and delete this circular?")) return;
    try {
      await api.deleteAnnouncement(id);
      setFeedback({ type: "success", message: "Circular retracted and removed from notice boards." });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to delete announcement." });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                Communication & Notice Board
              </span>
              <span className="text-xs text-[#766B63]">• Central Circular Hub</span>
            </div>
            <h1 className="text-2xl font-bold text-[#29231F] tracking-tight mt-1">
              Institutional Circulars & Broadcast Center
            </h1>
            <p className="text-sm text-[#766B63] mt-0.5">
              Publish school-wide announcements, academic circulars, emergency advisories, and instant multi-channel push notifications.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowBroadcastModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors shadow-xs"
            >
              <Radio className="w-4 h-4 text-[#B54747]" />
              Emergency Broadcast
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4 text-[#FAF8F5]" />
              Publish Circular
            </button>
          </div>
        </div>

        {/* Feedback alert */}
        {feedback && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
              feedback.type === "success"
                ? "bg-[#387A54]/10 border-[#387A54]/30 text-[#387A54]"
                : "bg-[#B54747]/10 border-[#B54747]/30 text-[#B54747]"
            }`}
          >
            <div className="flex items-center gap-3">
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span className="text-sm font-medium">{feedback.message}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="p-1 rounded-md hover:bg-black/5 text-current transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filters Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#766B63]" />
            <input
              type="text"
              placeholder="Search circulars by keyword, topic, or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-[#E7DED5] bg-[#FAF8F5] text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7DED5] bg-[#FAF8F5] text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
            >
              <option value="all">All Categories</option>
              <option value="Academic">Academic</option>
              <option value="Circular">Administrative Circular</option>
              <option value="Event">Events & Functions</option>
              <option value="Holiday">Holidays & Vacations</option>
              <option value="Emergency">Emergency Advisory</option>
              <option value="Sports">Sports & Co-Curricular</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7DED5] bg-[#FAF8F5] text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
            >
              <option value="all">All Priorities</option>
              <option value="Urgent">Urgent Priority</option>
              <option value="Important">Important</option>
              <option value="Normal">Normal</option>
            </select>
          </div>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#6F4E37] animate-spin" />
            <p className="text-sm text-[#766B63]">Loading official circulars and notices...</p>
          </div>
        )}

        {/* Announcements Feed Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredAnnouncements.length === 0 ? (
              <div className="col-span-2 py-16 text-center text-[#766B63] bg-white rounded-xl border border-[#E7DED5]">
                No official circulars match your selected criteria.
              </div>
            ) : (
              filteredAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  className={`bg-white rounded-xl border p-5 shadow-xs flex flex-col justify-between transition-all hover:border-[#B08968] ${
                    ann.priority === "Urgent"
                      ? "border-l-4 border-l-[#B54747] border-[#E7DED5]"
                      : ann.priority === "Important"
                      ? "border-l-4 border-l-[#B7791F] border-[#E7DED5]"
                      : "border-[#E7DED5]"
                  }`}
                >
                  <div>
                    {/* Header Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8DCCF] text-[#4A3325]">
                          {ann.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            ann.priority === "Urgent"
                              ? "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/20"
                              : ann.priority === "Important"
                              ? "bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/20"
                              : "bg-[#FAF8F5] text-[#766B63] border border-[#E7DED5]"
                          }`}
                        >
                          {ann.priority}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#766B63] flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(ann.published_date).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    {/* Title & Content */}
                    <h3 className="font-bold text-base text-[#29231F] mt-3 leading-snug">
                      {ann.title}
                    </h3>
                    <p className="text-sm text-[#766B63] mt-2 leading-relaxed whitespace-pre-line line-clamp-4">
                      {ann.content}
                    </p>
                  </div>

                  {/* Footer Information */}
                  <div className="mt-5 pt-3 border-t border-[#E7DED5] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3 text-[#766B63]">
                      <span>Audience: <strong className="text-[#4A3325]">{ann.target_audience}</strong></span>
                      {ann.target_class_name && (
                        <span>• Class: <strong className="text-[#4A3325]">{ann.target_class_name}</strong></span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedAnnouncement(ann)}
                        className="px-3 py-1 rounded-md text-xs font-semibold bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors"
                      >
                        Read Full
                      </button>
                      <button
                        onClick={() => handleDeleteAnnouncement(ann.id)}
                        className="p-1 rounded-md text-[#766B63] hover:text-[#B54747] hover:bg-black/5 transition-colors"
                        title="Delete circular"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* MODAL 1: PUBLISH OFFICIAL CIRCULAR */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Publish Official School Circular</h3>
                  <p className="text-xs text-[#766B63]">Broadcast an official notice across portals and digital notice boards</p>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateAnnouncement} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Circular Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                    placeholder="e.g. CBSE Term 2 Practical Examination Guidelines"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Category *
                    </label>
                    <select
                      value={createForm.category}
                      onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="Academic">Academic</option>
                      <option value="Circular">Administrative Circular</option>
                      <option value="Event">Event</option>
                      <option value="Holiday">Holiday & Break</option>
                      <option value="Emergency">Emergency</option>
                      <option value="Sports">Sports</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Priority Level *
                    </label>
                    <select
                      value={createForm.priority}
                      onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Important">Important</option>
                      <option value="Urgent">Urgent / Critical</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Target Audience *
                    </label>
                    <select
                      value={createForm.target_audience}
                      onChange={(e) => setCreateForm({ ...createForm, target_audience: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="All">All School (General)</option>
                      <option value="Students">Students Only</option>
                      <option value="Parents">Parents Only</option>
                      <option value="Teachers">Faculty / Staff Only</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Specific Class (Optional)
                    </label>
                    <select
                      value={createForm.target_class_id}
                      onChange={(e) => setCreateForm({ ...createForm, target_class_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value={0}>All Classes</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Circular Content / Narrative *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={createForm.content}
                    onChange={(e) => setCreateForm({ ...createForm, content: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                    placeholder="Provide full particulars, dates, instructions, and guidelines..."
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg text-[#766B63] hover:bg-[#FAF8F5] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-sm disabled:opacity-50"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Broadcast Circular
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: BROADCAST SYSTEM NOTIFICATION */}
        {showBroadcastModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Emergency Notification Broadcast</h3>
                  <p className="text-xs text-[#766B63]">Push high-priority in-app alerts to active user accounts</p>
                </div>
                <button
                  onClick={() => setShowBroadcastModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleBroadcast} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Alert Headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={broadcastForm.title}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Alert Type
                    </label>
                    <select
                      value={broadcastForm.notification_type}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, notification_type: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="Emergency">Emergency</option>
                      <option value="Attendance Alert">Attendance Alert</option>
                      <option value="Fee Reminder">Fee Reminder</option>
                      <option value="Exam Published">Exam Published</option>
                      <option value="General">General Announcement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Target Audience
                    </label>
                    <select
                      value={broadcastForm.audience_role}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, audience_role: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="all">Entire School</option>
                      <option value="parent">Parents Only</option>
                      <option value="student">Students Only</option>
                      <option value="teacher">Teachers & Staff</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Broadcast Message *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={broadcastForm.message}
                    onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowBroadcastModal(false)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg text-[#766B63] hover:bg-[#FAF8F5] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-lg bg-[#B54747] text-white hover:bg-[#923333] transition-colors shadow-sm disabled:opacity-50"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Send Immediate Broadcast
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 3: VIEW FULL CIRCULAR */}
        {selectedAnnouncement && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-[#E7DED5] bg-[#FAF8F5] flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                      {selectedAnnouncement.category}
                    </span>
                    <span className="text-xs text-[#766B63]">
                      • {new Date(selectedAnnouncement.published_date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-[#29231F] mt-2 leading-snug">
                    {selectedAnnouncement.title}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedAnnouncement(null)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="text-sm text-[#29231F] leading-relaxed whitespace-pre-line">
                  {selectedAnnouncement.content}
                </div>

                <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5] text-xs space-y-1">
                  <div className="text-[#766B63]">
                    Authorized By: <strong className="text-[#4A3325]">{selectedAnnouncement.author_name || "Office of the Principal"}</strong>
                  </div>
                  <div className="text-[#766B63]">
                    Target Distribution: <strong className="text-[#4A3325]">{selectedAnnouncement.target_audience}</strong>
                  </div>
                </div>
              </div>

              <div className="px-6 py-3 bg-[#FAF8F5] border-t border-[#E7DED5] flex justify-end">
                <button
                  onClick={() => setSelectedAnnouncement(null)}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors"
                >
                  Close Notice
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
