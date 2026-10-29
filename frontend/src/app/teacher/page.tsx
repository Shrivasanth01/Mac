"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  TeacherPortalOverviewData,
  TeacherAssignedClassData,
  SchoolMessageData,
} from "@/lib/api";
import {
  GraduationCap,
  Calendar,
  CheckCircle2,
  Clock,
  BookOpen,
  Award,
  AlertCircle,
  Megaphone,
  UserCheck,
  Users,
  Search,
  Check,
  X,
  Mail,
  Send,
  Loader2,
  ShieldCheck,
  Briefcase,
  Phone,
  Edit3,
  Save,
} from "lucide-react";

export default function TeacherPortalPage() {
  const [overview, setOverview] = useState<TeacherPortalOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "classes" | "attendance" | "marks" | "messages" | "profile"
  >("overview");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (
        tabParam &&
        ["overview", "classes", "attendance", "marks", "messages", "profile"].includes(tabParam)
      ) {
        setActiveTab(tabParam as any);
      }
    }
  }, []);

  // Feedback alert
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Classes & Student Roster
  const [classes, setClasses] = useState<TeacherAssignedClassData[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");

  // Attendance Workspace
  const [attClassId, setAttClassId] = useState<number | null>(null);
  const [attSectionId, setAttSectionId] = useState<number | null>(null);
  const [attDate, setAttDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [attRoster, setAttRoster] = useState<{ student_id: number; name: string; roll: string; status: string; remarks: string }[]>([]);
  const [attLoading, setAttLoading] = useState(false);
  const [attSubmitting, setAttSubmitting] = useState(false);

  // Marks Workspace
  const [examTasks, setExamTasks] = useState<any[]>([]);
  const [selectedExamTask, setSelectedExamTask] = useState<any | null>(null);
  const [marksRoster, setMarksRoster] = useState<any[]>([]);
  const [marksLoading, setMarksLoading] = useState(false);
  const [marksSubmitting, setMarksSubmitting] = useState(false);

  // Messages Workspace
  const [messages, setMessages] = useState<SchoolMessageData[]>([]);
  const [messageFilter, setMessageFilter] = useState<"all" | "unread">("all");
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [recipients, setRecipients] = useState<{ id: number; name: string; role: string; email: string }[]>([]);
  const [composeRecipientId, setComposeRecipientId] = useState<number | "">("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeContent, setComposeContent] = useState("");
  const [composePriority, setComposePriority] = useState<string>("Normal");
  const [sendingMessage, setSendingMessage] = useState(false);

  // Profile Edit State
  const [editProfileMode, setEditProfileMode] = useState(false);
  const [profilePhone, setProfilePhone] = useState("");
  const [profileEmergencyPhone, setProfileEmergencyPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadTeacherData = async () => {
    try {
      setLoading(true);
      const [overviewData, classesData, examTasksData, msgData, recList] = await Promise.all([
        api.getTeacherPortalOverview().catch(() => null),
        api.getTeacherClasses().catch(() => []),
        api.getTeacherExaminationTasks().catch(() => []),
        api.getSchoolMessages().catch(() => []),
        api.getMessageRecipients().catch(() => []),
      ]);

      setOverview(overviewData);
      setClasses(classesData || []);
      setExamTasks(examTasksData || []);
      setMessages(msgData || []);
      setRecipients(recList || []);

      const teacherProfile = overviewData?.teacher || overviewData?.profile;
      if (teacherProfile) {
        setProfilePhone(teacherProfile.phone || "");
        setProfileEmergencyPhone(teacherProfile.emergency_contact || "");
      }

      if (classesData && classesData.length > 0) {
        const first = classesData[0];
        setSelectedClassId(first.class_id);
        setSelectedSectionId(first.section_id ?? null);
        setAttClassId(first.class_id);
        setAttSectionId(first.section_id ?? null);
        if (first.section_id) {
          loadClassStudents(first.class_id, first.section_id);
        }
      }
    } catch (err: any) {
      console.error("Failed to load teacher portal data:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load faculty workspace." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeacherData();
  }, []);

  // Load students for a section
  const loadClassStudents = async (cId: number, sId: number) => {
    try {
      setStudentsLoading(true);
      const res = await api.getTeacherSectionStudents(cId, sId);
      setStudents(res?.students || []);
    } catch (err: any) {
      console.error("Failed to load section students:", err);
    } finally {
      setStudentsLoading(false);
    }
  };

  const handleSelectClass = (cls: TeacherAssignedClassData) => {
    setSelectedClassId(cls.class_id);
    setSelectedSectionId(cls.section_id ?? null);
    if (cls.section_id) {
      loadClassStudents(cls.class_id, cls.section_id);
    }
  };

  // Load attendance roster
  const loadAttendanceRoster = async (cId: number, sId: number, dateStr: string) => {
    try {
      setAttLoading(true);
      const res = await api.getTeacherSectionStudents(cId, sId);
      const studentList = res?.students || [];

      // Check daily sheet if any
      const dailySheet = await api.getDailyAttendanceSheet(cId, sId, dateStr).catch(() => null);
      const existingMap = new Map<number, any>();
      if (dailySheet && Array.isArray((dailySheet as any).records)) {
        (dailySheet as any).records.forEach((rec: any) => existingMap.set(rec.student_id, rec));
      }

      const roster = studentList.map((s: any) => {
        const found = existingMap.get(s.id);
        return {
          student_id: s.id,
          name: s.full_name,
          roll: s.roll_number || "—",
          status: found ? found.status : "Present",
          remarks: found ? found.remarks || "" : "",
        };
      });
      setAttRoster(roster);
    } catch (err: any) {
      console.error("Failed to load attendance roster:", err);
    } finally {
      setAttLoading(false);
    }
  };

  useEffect(() => {
    if (attClassId && attSectionId && activeTab === "attendance") {
      loadAttendanceRoster(attClassId, attSectionId, attDate);
    }
  }, [attClassId, attSectionId, attDate, activeTab]);

  const handleSetAllAttendanceStatus = (status: string) => {
    setAttRoster((prev) => prev.map((item) => ({ ...item, status })));
  };

  const handleToggleStudentStatus = (studentId: number, status: string) => {
    setAttRoster((prev) =>
      prev.map((item) => (item.student_id === studentId ? { ...item, status } : item))
    );
  };

  const handleSubmitAttendance = async () => {
    if (!attClassId || !attSectionId) return;
    try {
      setAttSubmitting(true);
      await api.saveBulkStudentAttendance({
        class_id: attClassId,
        section_id: attSectionId,
        date: attDate,
        records: attRoster.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          remarks: r.remarks || undefined,
        })),
      });

      setFeedback({
        type: "success",
        message: `Attendance marked successfully for ${attRoster.length} students on ${attDate}.`,
      });
      const updated = await api.getTeacherPortalOverview().catch(() => null);
      if (updated) setOverview(updated);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to submit attendance." });
    } finally {
      setAttSubmitting(false);
    }
  };

  // Open Marks Entry for a specific exam subject
  const handleOpenMarksEntry = async (task: any) => {
    setSelectedExamTask(task);
    try {
      setMarksLoading(true);
      const sheet = await api.getExamSubjectMarksSheet(task.exam_subject_id || task.schedule_id);
      setMarksRoster(sheet.records || []);
    } catch (err: any) {
      console.error("Failed to load marks sheet:", err);
      setFeedback({ type: "error", message: "Failed to load marks sheet for this subject." });
    } finally {
      setMarksLoading(false);
    }
  };

  const handleSaveMarks = async () => {
    if (!selectedExamTask) return;
    try {
      setMarksSubmitting(true);
      const examSubjectId = selectedExamTask.exam_subject_id || selectedExamTask.schedule_id;
      const records = marksRoster.map((m: any) => ({
        student_id: m.student_id,
        marks_obtained: Number(m.marks_obtained) || 0,
        is_absent: Boolean(m.is_absent),
        remarks: m.remarks || "",
      }));

      await api.saveExamSubjectMarks(examSubjectId, records);
      setFeedback({
        type: "success",
        message: `Marks saved successfully for ${selectedExamTask.subject_name || "Exam"}!`,
      });

      const updatedTasks = await api.getTeacherExaminationTasks().catch(() => []);
      setExamTasks(updatedTasks);
      setSelectedExamTask(null);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to save marks." });
    } finally {
      setMarksSubmitting(false);
    }
  };

  // Send Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeRecipientId || !composeSubject.trim() || !composeContent.trim()) {
      setFeedback({ type: "error", message: "Please fill in all message fields." });
      return;
    }
    try {
      setSendingMessage(true);
      await api.sendSchoolMessage({
        recipient_id: Number(composeRecipientId),
        subject: composeSubject.trim(),
        content: composeContent.trim(),
        priority: composePriority,
      });

      setFeedback({ type: "success", message: "School message dispatched successfully." });
      setShowComposeModal(false);
      setComposeSubject("");
      setComposeContent("");
      setComposeRecipientId("");
      const refreshed = await api.getSchoolMessages().catch(() => []);
      setMessages(refreshed);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to send message." });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleMarkMessageRead = async (id: number) => {
    try {
      await api.markSchoolMessageRead(id);
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, is_read: true } : m))
      );
    } catch (err) {
      console.error(err);
    }
  };

  // Save Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await api.updatePortalProfile({
        phone: profilePhone,
        emergency_contact: profileEmergencyPhone,
      });
      setFeedback({ type: "success", message: "Faculty contact details updated successfully." });
      setEditProfileMode(false);
      const updated = await api.getTeacherPortalOverview().catch(() => null);
      if (updated) setOverview(updated);
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to update profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  const teacherProfile = overview?.teacher || (overview as any)?.profile;
  const todayTimetable = overview?.today_timetable || overview?.today_schedule || [];
  const weeklyTimetable = overview?.weekly_timetable || overview?.weekly_schedule || [];
  const pendingAttendance = overview?.pending_attendance_sections || overview?.pending_attendance_tasks || [];
  const pendingMarks = overview?.examination_tasks || overview?.pending_marks_submissions || [];

  const filteredStudents = students.filter(
    (s) =>
      s.full_name?.toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.roll_number && String(s.roll_number).toLowerCase().includes(studentSearch.toLowerCase())) ||
      s.admission_number?.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const displayedMessages = messages.filter((m) => {
    if (messageFilter === "unread") return !m.is_read;
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Banner / Teacher Info */}
        {teacherProfile && (
          <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-2xl shadow-sm shrink-0">
                  {teacherProfile.full_name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                      Faculty Member • {teacherProfile.designation || "Senior Educator"}
                    </span>
                    <span className="text-xs text-[#766B63]">• Employee ID: {teacherProfile.employee_id}</span>
                  </div>
                  <h1 className="text-2xl font-bold text-[#29231F] mt-1">
                    {teacherProfile.full_name}
                  </h1>
                  <p className="text-xs text-[#766B63] mt-0.5">
                    Dept: <strong className="text-[#4A3325]">{teacherProfile.department || "Academics"}</strong> • Specialization: <strong className="text-[#4A3325]">{teacherProfile.specialization || teacherProfile.subject_specialization || "General"}</strong> • Session: <strong className="text-[#4A3325]">2026-2027</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] text-center">
                  <div className="text-xs text-[#766B63] font-medium">Class Teacher</div>
                  <div className="text-sm font-bold text-[#4A3325]">
                    {teacherProfile.class_teacher_of || "Assigned Mentor"}
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] text-center">
                  <div className="text-xs text-[#766B63] font-medium">Assigned Classes</div>
                  <div className="text-sm font-bold text-[#387A54]">
                    {classes.length} Sections
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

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

        {/* Loading Spinner */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#6F4E37] animate-spin" />
            <p className="text-sm text-[#766B63]">Loading faculty workspace...</p>
          </div>
        )}

        {!loading && overview && (
          <div className="space-y-6">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Assigned Classes</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] text-[#6F4E37] flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#29231F]">
                  {classes.length}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">Active academic sections</div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Weekly Periods</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] text-[#6F4E37] flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#6F4E37]">
                  {weeklyTimetable.length}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">Scheduled instructional periods</div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Pending Attendance</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] text-[#B7791F] flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#B7791F]">
                  {pendingAttendance.length}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">Sections requiring daily marking</div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#766B63] uppercase">Exam Assessments</span>
                  <div className="w-8 h-8 rounded-lg bg-[#E8DCCF] text-[#4A3325] flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-bold text-[#4A3325]">
                  {pendingMarks.length}
                </div>
                <div className="mt-1 text-xs text-[#766B63]">Assigned exam evaluations</div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="border-b border-[#E7DED5] flex items-center space-x-2 md:space-x-4 overflow-x-auto pb-1">
              <button
                onClick={() => setActiveTab("overview")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "overview"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Clock className="w-4 h-4" />
                Schedule & Overview
              </button>

              <button
                onClick={() => setActiveTab("classes")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "classes"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Users className="w-4 h-4" />
                My Classes & Students
              </button>

              <button
                onClick={() => setActiveTab("attendance")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "attendance"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                Attendance Workspace
                {pendingAttendance.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#B7791F]/10 text-[#B7791F] font-bold">
                    {pendingAttendance.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab("marks")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "marks"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Award className="w-4 h-4" />
                Marks & Grading
                {pendingMarks.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#4A3325]/10 text-[#4A3325] font-bold">
                    {pendingMarks.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab("messages")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "messages"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Mail className="w-4 h-4" />
                Staff & Parent Messages
                {messages.filter((m) => !m.is_read).length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#6F4E37] text-white font-bold">
                    {messages.filter((m) => !m.is_read).length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab("profile")}
                className={`pb-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "profile"
                    ? "border-[#6F4E37] text-[#6F4E37]"
                    : "border-transparent text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                <Briefcase className="w-4 h-4" />
                Faculty Profile
              </button>
            </div>

            {/* TAB 1: SCHEDULE & OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Today's Schedule Card */}
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-[#6F4E37]" />
                        <h2 className="text-base font-bold text-[#29231F]">
                          Today's Teaching Schedule
                        </h2>
                      </div>
                      <span className="text-xs text-[#766B63] bg-[#FAF8F5] px-2.5 py-1 rounded-md border border-[#E7DED5]">
                        {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>

                    {todayTimetable.length === 0 ? (
                      <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63]">
                        No teaching periods scheduled for today.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {todayTimetable.map((slot: any) => (
                          <div
                            key={slot.id}
                            className="flex items-center justify-between p-4 rounded-xl border border-[#E7DED5] hover:border-[#6F4E37] transition-all bg-[#FAF8F5]/50"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-[#E8DCCF] text-[#4A3325] flex flex-col items-center justify-center font-bold shrink-0">
                                <span className="text-[10px] uppercase font-semibold text-[#766B63]">Period</span>
                                <span className="text-base">{slot.period_number}</span>
                              </div>
                              <div>
                                <h3 className="font-bold text-[#29231F] text-sm">
                                  {slot.subject_name}
                                </h3>
                                <p className="text-xs text-[#766B63]">
                                  Class: <strong className="text-[#4A3325]">{slot.class_name} - {slot.section_name}</strong> • Room: <strong className="text-[#4A3325]">{slot.room_number || "Main Wing"}</strong>
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xs font-semibold text-[#6F4E37] flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {slot.start_time} - {slot.end_time}
                              </div>
                              <span className="text-[11px] text-[#387A54] bg-[#387A54]/10 px-2 py-0.5 rounded-full font-medium inline-block mt-1">
                                Scheduled
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pending Tasks */}
                  <div className="space-y-6">
                    {/* Attendance Action Card */}
                    <div className="bg-white rounded-2xl border border-[#E7DED5] p-5 shadow-xs">
                      <h3 className="font-bold text-[#29231F] text-sm mb-3 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#387A54]" />
                        Daily Attendance Tasks
                      </h3>
                      {pendingAttendance.length === 0 ? (
                        <div className="text-xs text-[#387A54] bg-[#387A54]/10 p-3 rounded-xl flex items-center gap-2">
                          <Check className="w-4 h-4" />
                          Attendance submitted for assigned sections today!
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {pendingAttendance.map((task: any, idx: number) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-between"
                            >
                              <div>
                                <div className="text-xs font-bold text-[#29231F]">
                                  {task.class_name} - {task.section_name}
                                </div>
                                <div className="text-[11px] text-[#B7791F]">Status: {task.status}</div>
                              </div>
                              <button
                                onClick={() => {
                                  setAttClassId(task.class_id);
                                  setAttSectionId(task.section_id);
                                  setActiveTab("attendance");
                                }}
                                className="px-3 py-1 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-semibold rounded-lg transition-colors"
                              >
                                Mark Now
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pending Marks Card */}
                    <div className="bg-white rounded-2xl border border-[#E7DED5] p-5 shadow-xs">
                      <h3 className="font-bold text-[#29231F] text-sm mb-3 flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#6F4E37]" />
                        Examination Grading Tasks
                      </h3>
                      {pendingMarks.length === 0 ? (
                        <div className="text-xs text-[#766B63] bg-[#FAF8F5] p-3 rounded-xl">
                          No pending marks submissions required at this time.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {pendingMarks.map((task: any, idx: number) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] flex items-center justify-between"
                            >
                              <div>
                                <div className="text-xs font-bold text-[#29231F]">
                                  {task.examination_name || task.exam_name} • {task.subject_name}
                                </div>
                                <div className="text-[11px] text-[#766B63]">
                                  Class: {task.class_name}
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setActiveTab("marks");
                                  handleOpenMarksEntry(task);
                                }}
                                className="px-3 py-1 bg-[#E8DCCF] hover:bg-[#D9C8B5] text-[#4A3325] text-xs font-semibold rounded-lg transition-colors"
                              >
                                Enter Marks
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Weekly Timetable Grid */}
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#6F4E37]" />
                      <h2 className="text-base font-bold text-[#29231F]">
                        Weekly Teaching Roster
                      </h2>
                    </div>
                    <span className="text-xs text-[#766B63]">
                      Total: {weeklyTimetable.length} Periods Scheduled
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#FAF8F5] text-[#766B63] border-b border-[#E7DED5]">
                          <th className="py-2.5 px-3 font-semibold">Day</th>
                          <th className="py-2.5 px-3 font-semibold">Period</th>
                          <th className="py-2.5 px-3 font-semibold">Timing</th>
                          <th className="py-2.5 px-3 font-semibold">Subject</th>
                          <th className="py-2.5 px-3 font-semibold">Class & Section</th>
                          <th className="py-2.5 px-3 font-semibold">Room</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {weeklyTimetable.map((entry: any) => (
                          <tr key={entry.id} className="hover:bg-[#FAF8F5]/60">
                            <td className="py-2.5 px-3 font-bold text-[#4A3325]">{entry.day_of_week}</td>
                            <td className="py-2.5 px-3 font-semibold text-[#29231F]">Period {entry.period_number}</td>
                            <td className="py-2.5 px-3 text-[#766B63]">{entry.start_time} - {entry.end_time}</td>
                            <td className="py-2.5 px-3 font-bold text-[#6F4E37]">{entry.subject_name}</td>
                            <td className="py-2.5 px-3 font-medium text-[#29231F]">{entry.class_name} - {entry.section_name}</td>
                            <td className="py-2.5 px-3 text-[#766B63]">{entry.room_number || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MY CLASSES & STUDENTS */}
            {activeTab === "classes" && (
              <div className="space-y-6">
                {/* Class & Section Switcher */}
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-5 shadow-xs">
                  <div className="text-xs font-semibold text-[#766B63] uppercase tracking-wider mb-3">
                    Assigned Classes & Subjects ({classes.length} Enrolled Sections)
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {classes.map((cls) => {
                      const isSelected =
                        cls.class_id === selectedClassId && cls.section_id === selectedSectionId;
                      return (
                        <button
                          key={`${cls.class_id}-${cls.section_id}-${cls.subject_name}`}
                          onClick={() => handleSelectClass(cls)}
                          className={`px-4 py-2.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                            isSelected
                              ? "bg-[#6F4E37] text-white border-[#6F4E37] shadow-sm"
                              : "bg-[#FAF8F5] text-[#29231F] border-[#E7DED5] hover:border-[#6F4E37]"
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isSelected
                                ? "bg-white/20 text-white"
                                : "bg-[#E8DCCF] text-[#4A3325]"
                            }`}
                          >
                            {cls.class_name.replace("Class ", "")}
                          </div>
                          <div>
                            <div className="font-bold text-xs">
                              {cls.class_name} - Section {cls.section_name}
                            </div>
                            <div
                              className={`text-[11px] ${
                                isSelected ? "text-white/80" : "text-[#766B63]"
                              }`}
                            >
                              Subject: {cls.subject_name} • {cls.room_number ? `Room ${cls.room_number}` : "Main Wing"}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Student Roster Table */}
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-[#29231F]">
                        Enrolled Scholars Roster
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        Showing scholars enrolled in selected class & section.
                      </p>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[#766B63] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search student or roll no..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#E7DED5] text-xs focus:outline-none focus:border-[#6F4E37]"
                      />
                    </div>
                  </div>

                  {studentsLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 text-[#6F4E37] animate-spin" />
                      <p className="text-xs text-[#766B63]">Loading student roster...</p>
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63] text-xs">
                      No scholars found matching your search.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F5] text-[#766B63] border-b border-[#E7DED5]">
                            <th className="py-2.5 px-3 font-semibold">Adm No</th>
                            <th className="py-2.5 px-3 font-semibold">Roll No</th>
                            <th className="py-2.5 px-3 font-semibold">Student Name</th>
                            <th className="py-2.5 px-3 font-semibold">Gender</th>
                            <th className="py-2.5 px-3 font-semibold">Guardian Name</th>
                            <th className="py-2.5 px-3 font-semibold">Guardian Phone</th>
                            <th className="py-2.5 px-3 font-semibold">Academic Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E7DED5]">
                          {filteredStudents.map((st) => (
                            <tr key={st.id} className="hover:bg-[#FAF8F5]/60">
                              <td className="py-2.5 px-3 font-mono text-[#4A3325]">{st.admission_number}</td>
                              <td className="py-2.5 px-3 font-bold text-[#29231F]">{st.roll_number || "—"}</td>
                              <td className="py-2.5 px-3 font-bold text-[#6F4E37]">{st.full_name}</td>
                              <td className="py-2.5 px-3 text-[#766B63]">{st.gender || "—"}</td>
                              <td className="py-2.5 px-3 text-[#29231F] font-medium">{st.guardian_name || "—"}</td>
                              <td className="py-2.5 px-3 text-[#766B63]">{st.guardian_phone || "—"}</td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#387A54]/10 text-[#387A54]">
                                  {st.status || "Active"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: ATTENDANCE WORKSPACE */}
            {activeTab === "attendance" && (
              <div className="space-y-6">
                {/* Control Header */}
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-5 shadow-xs">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                          Select Assigned Section
                        </label>
                        <select
                          value={`${attClassId}-${attSectionId}`}
                          onChange={(e) => {
                            const [cId, sId] = e.target.value.split("-").map(Number);
                            setAttClassId(cId);
                            setAttSectionId(sId);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-[#E7DED5] text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        >
                          {classes.map((cls) => (
                            <option
                              key={`${cls.class_id}-${cls.section_id}`}
                              value={`${cls.class_id}-${cls.section_id}`}
                            >
                              {cls.class_name} - Section {cls.section_name} ({cls.subject_name})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#766B63] uppercase mb-1">
                          Attendance Date
                        </label>
                        <input
                          type="date"
                          value={attDate}
                          onChange={(e) => setAttDate(e.target.value)}
                          max={new Date().toISOString().split("T")[0]}
                          className="px-3 py-1.5 rounded-xl border border-[#E7DED5] text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSetAllAttendanceStatus("Present")}
                        className="px-3 py-1.5 bg-[#387A54]/10 hover:bg-[#387A54]/20 text-[#387A54] text-xs font-bold rounded-xl transition-colors"
                      >
                        Mark All Present
                      </button>
                      <button
                        onClick={() => handleSetAllAttendanceStatus("Absent")}
                        className="px-3 py-1.5 bg-[#B54747]/10 hover:bg-[#B54747]/20 text-[#B54747] text-xs font-bold rounded-xl transition-colors"
                      >
                        Mark All Absent
                      </button>
                    </div>
                  </div>
                </div>

                {/* Attendance Marking Table */}
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-[#29231F]">
                        Section Attendance Ledger
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        Date: {attDate} • Scholars: {attRoster.length} Total
                      </p>
                    </div>

                    <button
                      onClick={handleSubmitAttendance}
                      disabled={attSubmitting || attRoster.length === 0}
                      className="px-4 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                      {attSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save & Submit Official Attendance
                    </button>
                  </div>

                  {attLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 text-[#6F4E37] animate-spin" />
                      <p className="text-xs text-[#766B63]">Loading attendance roster...</p>
                    </div>
                  ) : attRoster.length === 0 ? (
                    <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63] text-xs">
                      No students enrolled in this section.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F5] text-[#766B63] border-b border-[#E7DED5]">
                            <th className="py-2.5 px-3 font-semibold">Roll No</th>
                            <th className="py-2.5 px-3 font-semibold">Student Name</th>
                            <th className="py-2.5 px-3 font-semibold text-center">Status Selection</th>
                            <th className="py-2.5 px-3 font-semibold">Teacher Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E7DED5]">
                          {attRoster.map((item) => (
                            <tr key={item.student_id} className="hover:bg-[#FAF8F5]/60">
                              <td className="py-2.5 px-3 font-bold text-[#29231F]">{item.roll}</td>
                              <td className="py-2.5 px-3 font-bold text-[#6F4E37]">{item.name}</td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  {(["Present", "Absent", "Late", "Excused"] as const).map((st) => {
                                    const isSelected = item.status === st;
                                    let activeColor = "bg-[#387A54] text-white";
                                    if (st === "Absent") activeColor = "bg-[#B54747] text-white";
                                    if (st === "Late") activeColor = "bg-[#B7791F] text-white";
                                    if (st === "Excused") activeColor = "bg-[#4A3325] text-white";

                                    return (
                                      <button
                                        key={st}
                                        onClick={() => handleToggleStudentStatus(item.student_id, st)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                                          isSelected
                                            ? activeColor
                                            : "bg-[#FAF8F5] text-[#766B63] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                                        }`}
                                      >
                                        {st}
                                      </button>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <input
                                  type="text"
                                  placeholder="Optional remark..."
                                  value={item.remarks}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setAttRoster((prev) =>
                                      prev.map((r) =>
                                        r.student_id === item.student_id
                                          ? { ...r, remarks: val }
                                          : r
                                      )
                                    );
                                  }}
                                  className="w-full px-2.5 py-1 rounded-lg border border-[#E7DED5] text-xs focus:outline-none focus:border-[#6F4E37]"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: MARKS & GRADING */}
            {activeTab === "marks" && (
              <div className="space-y-6">
                {!selectedExamTask && (
                  <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                    <div>
                      <h2 className="text-base font-bold text-[#29231F]">
                        Assigned Examination Subjects
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        Enter marks and submit grades for enrolled class subjects.
                      </p>
                    </div>

                    {examTasks.length === 0 ? (
                      <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63] text-xs">
                        No examination subjects currently assigned to your faculty profile.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {examTasks.map((task, idx) => (
                          <div
                            key={task.exam_subject_id || task.schedule_id || idx}
                            className="bg-[#FAF8F5] border border-[#E7DED5] rounded-xl p-5 hover:border-[#6F4E37] transition-all flex flex-col justify-between gap-4"
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-[#6F4E37] uppercase bg-[#E8DCCF] px-2 py-0.5 rounded-md">
                                  {task.examination_name || task.exam_name || "Examination"}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    task.status === "Approved"
                                      ? "bg-[#387A54]/10 text-[#387A54]"
                                      : task.status === "Submitted"
                                      ? "bg-[#B7791F]/10 text-[#B7791F]"
                                      : "bg-[#766B63]/10 text-[#766B63]"
                                  }`}
                                >
                                  {task.status || "Draft"}
                                </span>
                              </div>
                              <h3 className="font-bold text-[#29231F] text-sm mt-2">
                                {task.subject_name}
                              </h3>
                              <p className="text-xs text-[#766B63] mt-1">
                                Class: <strong className="text-[#4A3325]">{task.class_name}</strong>
                              </p>
                              <p className="text-xs text-[#766B63]">
                                Enrolled: <strong className="text-[#4A3325]">{task.total_students || 0} scholars</strong> • Entered: <strong className="text-[#4A3325]">{task.entered_marks || 0}</strong>
                              </p>
                            </div>

                            <button
                              onClick={() => handleOpenMarksEntry(task)}
                              className="w-full py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Open Marks Entry
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {selectedExamTask && (
                  <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7DED5] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedExamTask(null)}
                            className="text-xs text-[#6F4E37] hover:underline font-semibold flex items-center gap-1"
                          >
                            ← Back to Assigned Tasks
                          </button>
                        </div>
                        <h2 className="text-lg font-bold text-[#29231F] mt-1">
                          Marks Entry: {selectedExamTask.subject_name} ({selectedExamTask.class_name})
                        </h2>
                        <p className="text-xs text-[#766B63]">
                          Exam: {selectedExamTask.examination_name || selectedExamTask.exam_name} • Scholars: {marksRoster.length}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleSaveMarks}
                          disabled={marksSubmitting}
                          className="px-4 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                        >
                          {marksSubmitting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          Save Subject Marks
                        </button>
                      </div>
                    </div>

                    {marksLoading ? (
                      <div className="py-12 flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 text-[#6F4E37] animate-spin" />
                        <p className="text-xs text-[#766B63]">Loading marks roster...</p>
                      </div>
                    ) : marksRoster.length === 0 ? (
                      <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63] text-xs">
                        No enrolled scholars found for this examination subject.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#FAF8F5] text-[#766B63] border-b border-[#E7DED5]">
                              <th className="py-2.5 px-3 font-semibold">Roll No</th>
                              <th className="py-2.5 px-3 font-semibold">Student Name</th>
                              <th className="py-2.5 px-3 font-semibold">Absent?</th>
                              <th className="py-2.5 px-3 font-semibold">Marks Obtained</th>
                              <th className="py-2.5 px-3 font-semibold">Teacher Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E7DED5]">
                            {marksRoster.map((entry, index) => (
                              <tr key={entry.student_id} className="hover:bg-[#FAF8F5]/60">
                                <td className="py-2.5 px-3 font-bold text-[#29231F]">{entry.roll_number || "—"}</td>
                                <td className="py-2.5 px-3 font-bold text-[#6F4E37]">{entry.full_name || entry.student_name}</td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(entry.is_absent)}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      setMarksRoster((prev) =>
                                        prev.map((m, idx) =>
                                          idx === index
                                            ? { ...m, is_absent: checked, marks_obtained: checked ? 0 : m.marks_obtained }
                                            : m
                                        )
                                      );
                                    }}
                                    className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                                  />
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="number"
                                    disabled={Boolean(entry.is_absent)}
                                    min="0"
                                    value={entry.marks_obtained ?? ""}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setMarksRoster((prev) =>
                                        prev.map((m, idx) =>
                                          idx === index ? { ...m, marks_obtained: val } : m
                                        )
                                      );
                                    }}
                                    className="w-24 px-2.5 py-1 rounded-lg border border-[#E7DED5] text-xs font-bold text-[#29231F] focus:outline-none focus:border-[#6F4E37] disabled:bg-gray-100"
                                  />
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    placeholder="Remarks..."
                                    value={entry.remarks || ""}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setMarksRoster((prev) =>
                                        prev.map((m, idx) =>
                                          idx === index ? { ...m, remarks: val } : m
                                        )
                                      );
                                    }}
                                    className="w-full px-2.5 py-1 rounded-lg border border-[#E7DED5] text-xs focus:outline-none focus:border-[#6F4E37]"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: STAFF & PARENT MESSAGES */}
            {activeTab === "messages" && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-[#29231F]">
                        School Internal Messages
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        Institutional communication with enrolled parents, faculty colleagues, and administration.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-xl bg-[#FAF8F5] border border-[#E7DED5] p-0.5">
                        <button
                          onClick={() => setMessageFilter("all")}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                            messageFilter === "all"
                              ? "bg-white text-[#4A3325] shadow-xs"
                              : "text-[#766B63]"
                          }`}
                        >
                          All ({messages.length})
                        </button>
                        <button
                          onClick={() => setMessageFilter("unread")}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                            messageFilter === "unread"
                              ? "bg-white text-[#4A3325] shadow-xs"
                              : "text-[#766B63]"
                          }`}
                        >
                          Unread ({messages.filter((m) => !m.is_read).length})
                        </button>
                      </div>

                      <button
                        onClick={() => setShowComposeModal(true)}
                        className="px-4 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Compose Message
                      </button>
                    </div>
                  </div>

                  {displayedMessages.length === 0 ? (
                    <div className="p-8 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E7DED5] text-[#766B63] text-xs">
                      No messages found in this category.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E7DED5]">
                      {displayedMessages.map((msg) => (
                        <div
                          key={msg.id}
                          onClick={() => handleMarkMessageRead(msg.id)}
                          className={`p-4 transition-all cursor-pointer rounded-xl hover:bg-[#FAF8F5] ${
                            !msg.is_read ? "bg-[#FAF8F5]/80 font-medium" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                                  !msg.is_read ? "bg-[#6F4E37]" : "bg-transparent"
                                }`}
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#29231F] text-sm">
                                    {msg.sender_name}
                                  </span>
                                  <span className="text-[11px] text-[#766B63]">
                                    ({msg.sender_role})
                                  </span>
                                </div>
                                <h4 className="text-xs font-bold text-[#4A3325] mt-1">
                                  {msg.subject}
                                </h4>
                                <p className="text-xs text-[#766B63] mt-1 whitespace-pre-line">
                                  {msg.content}
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] text-[#766B63] shrink-0">
                              {new Date(msg.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compose Message Modal */}
                {showComposeModal && (
                  <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] p-6 shadow-xl space-y-4">
                      <div className="flex items-center justify-between border-b border-[#E7DED5] pb-3">
                        <h3 className="font-bold text-base text-[#29231F] flex items-center gap-2">
                          <Send className="w-4 h-4 text-[#6F4E37]" />
                          Compose School Message
                        </h3>
                        <button
                          onClick={() => setShowComposeModal(false)}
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
                            value={composeRecipientId}
                            onChange={(e) => setComposeRecipientId(Number(e.target.value))}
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
                            value={composePriority}
                            onChange={(e: any) => setComposePriority(e.target.value)}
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
                            value={composeSubject}
                            onChange={(e) => setComposeSubject(e.target.value)}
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
                            value={composeContent}
                            onChange={(e) => setComposeContent(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowComposeModal(false)}
                            className="px-4 py-2 bg-[#FAF8F5] text-[#766B63] text-xs font-bold rounded-xl hover:bg-[#E8DCCF]/50 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={sendingMessage}
                            className="px-5 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                          >
                            {sendingMessage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Send Message
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: FACULTY PROFILE */}
            {activeTab === "profile" && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-6">
                  <div className="flex items-center justify-between border-b border-[#E7DED5] pb-4">
                    <div>
                      <h2 className="text-base font-bold text-[#29231F]">
                        Official Faculty Credentials
                      </h2>
                      <p className="text-xs text-[#766B63]">
                        Institutional employment record and contact parameters.
                      </p>
                    </div>

                    {!editProfileMode ? (
                      <button
                        onClick={() => setEditProfileMode(true)}
                        className="px-4 py-1.5 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 border border-[#E7DED5] text-[#4A3325] text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Contact Info
                      </button>
                    ) : (
                      <button
                        onClick={() => setEditProfileMode(false)}
                        className="px-4 py-1.5 bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 text-[#766B63] text-xs font-bold rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {!editProfileMode ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-[#6F4E37]" />
                            Employment & Role Details
                          </h4>
                          <div className="grid grid-cols-2 gap-2 pt-2">
                            <div>
                              <span className="text-[#766B63] block">Employee ID</span>
                              <strong className="text-[#29231F] font-mono">{teacherProfile.employee_id}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Designation</span>
                              <strong className="text-[#29231F]">{teacherProfile.designation || "Senior Educator"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Department</span>
                              <strong className="text-[#29231F]">{teacherProfile.department || "Academics"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Joining Date</span>
                              <strong className="text-[#29231F]">{teacherProfile.joining_date || "2024-04-01"}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-[#6F4E37]" />
                            Academic Qualifications
                          </h4>
                          <p className="text-[#29231F] font-medium pt-1">
                            {teacherProfile.qualification || "M.Sc. Mathematics, B.Ed (CBSE Certified)"}
                          </p>
                          <div className="text-[#766B63] pt-1">
                            Specialization: <strong className="text-[#4A3325]">{teacherProfile.specialization || teacherProfile.subject_specialization || "Higher Secondary Mathematics"}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <Phone className="w-4 h-4 text-[#6F4E37]" />
                            Authorized Contact Coordinates
                          </h4>
                          <div className="space-y-2 pt-2">
                            <div>
                              <span className="text-[#766B63] block">Official Email</span>
                              <strong className="text-[#29231F]">{teacherProfile.email}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Contact Number</span>
                              <strong className="text-[#29231F]">{teacherProfile.phone || "—"}</strong>
                            </div>
                            <div>
                              <span className="text-[#766B63] block">Emergency Contact</span>
                              <strong className="text-[#29231F]">{teacherProfile.emergency_contact || "—"}</strong>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2">
                          <h4 className="font-bold text-[#4A3325] text-sm flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                            Assigned Class Responsibilities
                          </h4>
                          <div className="pt-1">
                            <span className="text-[#766B63] block">Class Teacher Status:</span>
                            <span className="font-bold text-[#387A54]">
                              {teacherProfile.class_teacher_of ? `In-Charge of ${teacherProfile.class_teacher_of}` : "Assigned Subject Faculty"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveProfile} className="max-w-md space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                          Phone Number
                        </label>
                        <input
                          type="text"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#766B63] uppercase mb-1">
                          Emergency Contact Number
                        </label>
                        <input
                          type="text"
                          value={profileEmergencyPhone}
                          onChange={(e) => setProfileEmergencyPhone(e.target.value)}
                          placeholder="e.g. 9811223344"
                          className="w-full px-3 py-2 rounded-xl border border-[#E7DED5] text-xs font-medium text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="px-5 py-2 bg-[#6F4E37] hover:bg-[#5C3F2B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                        >
                          {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditProfileMode(false)}
                          className="px-4 py-2 bg-[#FAF8F5] text-[#766B63] text-xs font-bold rounded-xl hover:bg-[#E8DCCF]/50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
