"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, SchoolMessageData } from "@/lib/api";
import {
  Mail,
  Send,
  Inbox,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Filter,
  Search,
  Plus,
  Loader2,
  X,
  ShieldCheck,
  Building,
  Check,
} from "lucide-react";

export default function MessagesPage() {
  const [messages, setMessages] = useState<SchoolMessageData[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<SchoolMessageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "high">("all");
  const [search, setSearch] = useState("");

  // Compose Modal State
  const [showCompose, setShowCompose] = useState(false);
  const [recipients, setRecipients] = useState<{ id: number; name: string; role: string; email: string }[]>([]);
  const [recipientId, setRecipientId] = useState<number | "">("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState<"Normal" | "High" | "Urgent">("Normal");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [msgList, recList] = await Promise.all([
        api.getSchoolMessages().catch(() => []),
        api.getMessageRecipients().catch(() => []),
      ]);
      setMessages(msgList || []);
      setRecipients(recList || []);
      if (msgList && msgList.length > 0 && !selectedMessage) {
        setSelectedMessage(msgList[0]);
      }
    } catch (err: any) {
      console.error("Failed to load messages:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectMessage = async (msg: SchoolMessageData) => {
    setSelectedMessage(msg);
    if (!msg.is_read) {
      try {
        await api.markSchoolMessageRead(msg.id);
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, is_read: true } : m))
        );
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId || !subject.trim() || !content.trim()) {
      setFeedback({ type: "error", message: "Please fill in all message fields." });
      return;
    }
    try {
      setSending(true);
      await api.sendSchoolMessage({
        receiver_id: Number(recipientId),
        subject: subject.trim(),
        content: content.trim(),
        priority,
      });

      setFeedback({ type: "success", message: "Message dispatched successfully." });
      setShowCompose(false);
      setSubject("");
      setContent("");
      setRecipientId("");
      const refreshed = await api.getSchoolMessages().catch(() => []);
      setMessages(refreshed);
      if (refreshed.length > 0) setSelectedMessage(refreshed[0]);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to send message." });
    } finally {
      setSending(false);
    }
  };

  const filteredMessages = messages.filter((m) => {
    if (filter === "unread" && m.is_read) return false;
    if (filter === "high" && m.priority === "Normal") return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.subject.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        m.sender_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                Internal School Messaging
              </span>
              <span className="text-xs text-[#766B63]">• Confidential Institutional Network</span>
            </div>
            <h1 className="text-2xl font-bold text-[#29231F] tracking-tight mt-1">
              Correspondence & In-App Mail
            </h1>
            <p className="text-sm text-[#766B63] mt-0.5">
              Secure, authorized communications between faculty, administration, scholars, and guardians.
            </p>
          </div>

          <button
            onClick={() => setShowCompose(true)}
            className="px-4 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Compose Message
          </button>
        </div>

        {/* Global Feedback Banner */}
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

        {/* Main Interface Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
          {/* Left Column: Filter & Message List (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E7DED5] p-4 shadow-xs flex flex-col">
            {/* Filter controls */}
            <div className="space-y-3 pb-3 border-b border-[#E7DED5]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#766B63] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search correspondence..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#E7DED5] text-xs focus:outline-none focus:border-[#6F4E37]"
                />
              </div>

              <div className="flex rounded-xl bg-[#FAF8F5] border border-[#E7DED5] p-0.5">
                <button
                  onClick={() => setFilter("all")}
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-all ${
                    filter === "all" ? "bg-white text-[#4A3325] shadow-xs" : "text-[#766B63]"
                  }`}
                >
                  All ({messages.length})
                </button>
                <button
                  onClick={() => setFilter("unread")}
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-all ${
                    filter === "unread" ? "bg-white text-[#4A3325] shadow-xs" : "text-[#766B63]"
                  }`}
                >
                  Unread ({messages.filter((m) => !m.is_read).length})
                </button>
                <button
                  onClick={() => setFilter("high")}
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-all ${
                    filter === "high" ? "bg-white text-[#4A3325] shadow-xs" : "text-[#766B63]"
                  }`}
                >
                  Priority
                </button>
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#E7DED5] mt-2">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 text-[#6F4E37] animate-spin" />
                  <p className="text-xs text-[#766B63]">Loading messages...</p>
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="p-8 text-center text-[#766B63] text-xs">
                  No correspondence found in this folder.
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const isSelected = selectedMessage?.id === msg.id;
                  return (
                    <div
                      key={msg.id}
                      onClick={() => handleSelectMessage(msg)}
                      className={`p-3.5 cursor-pointer transition-all rounded-xl mt-1 text-left ${
                        isSelected
                          ? "bg-[#FAF8F5] border border-[#6F4E37]/30 shadow-xs"
                          : "hover:bg-[#FAF8F5]/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              !msg.is_read ? "bg-[#6F4E37]" : "bg-transparent"
                            }`}
                          />
                          <span className={`text-xs ${!msg.is_read ? "font-bold text-[#29231F]" : "text-[#766B63]"}`}>
                            {msg.sender_name}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#766B63] shrink-0">
                          {new Date(msg.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>

                      <div className="mt-1 pl-4">
                        <div className="text-xs font-bold text-[#4A3325] truncate">
                          {msg.subject}
                        </div>
                        <div className="text-[11px] text-[#766B63] truncate mt-0.5">
                          {msg.content}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Message Detail Pane (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs flex flex-col justify-between">
            {selectedMessage ? (
              <div className="space-y-6">
                {/* Message Header */}
                <div className="border-b border-[#E7DED5] pb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#6F4E37] bg-[#E8DCCF] px-2.5 py-0.5 rounded-full">
                      Priority: {selectedMessage.priority}
                    </span>
                    <span className="text-xs text-[#766B63] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(selectedMessage.created_at).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#29231F] mt-3">
                    {selectedMessage.subject}
                  </h2>

                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-[#FAF8F5]">
                    <div className="w-10 h-10 rounded-xl bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center font-bold text-sm">
                      {selectedMessage.sender_name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#29231F]">
                        {selectedMessage.sender_name}
                      </div>
                      <div className="text-[11px] text-[#766B63]">
                        Institutional Role: {selectedMessage.sender_role}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Message Content */}
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] text-xs text-[#29231F] leading-relaxed whitespace-pre-line min-h-[180px]">
                  {selectedMessage.content}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#E7DED5] text-xs text-[#766B63]">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                    Digitally signed & recorded in institutional audit log
                  </span>
                  <button
                    onClick={() => {
                      setRecipientId(selectedMessage.sender_id);
                      setSubject(`Re: ${selectedMessage.subject}`);
                      setShowCompose(true);
                    }}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-bold rounded-xl hover:bg-[#5C3F2B] transition-colors"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-[#766B63]">
                <Mail className="w-12 h-12 text-[#E8DCCF] mb-3" />
                <h3 className="font-bold text-sm text-[#29231F]">No Message Selected</h3>
                <p className="text-xs mt-1">Select a correspondence item from the left pane to view content.</p>
              </div>
            )}
          </div>
        </div>

        {/* COMPOSE MODAL */}
        {showCompose && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E7DED5] pb-3">
                <h3 className="font-bold text-base text-[#29231F] flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#6F4E37]" />
                  Compose School Message
                </h3>
                <button
                  onClick={() => setShowCompose(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendMessage} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Recipient
                  </label>
                  <select
                    required
                    value={recipientId}
                    onChange={(e) => setRecipientId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="">Select recipient...</option>
                    {recipients.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.role}) - {r.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e: any) => setPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent Priority</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Message subject..."
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                    Message Content
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Type institutional message here..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCompose(false)}
                    className="px-4 py-2 bg-[#FAF8F5] text-[#766B63] text-xs font-bold rounded-xl hover:bg-[#E8DCCF]/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sending}
                    className="px-5 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Send Message
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
