"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ClassItem,
  SectionItem,
  StudentAttendanceSheetData,
  StudentAttendanceSheetItem,
  LowAttendanceAlertItem
} from "@/lib/api";
import {
  CheckSquare,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Clock,
  UserCheck,
  UserX,
  PhoneCall,
  Save,
  GraduationCap,
  Sparkles,
  HelpCircle,
  ShieldAlert
} from "lucide-react";

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  const [sheet, setSheet] = useState<StudentAttendanceSheetData | null>(null);
  const [records, setRecords] = useState<StudentAttendanceSheetItem[]>([]);
  const [lowAttendanceAlerts, setLowAttendanceAlerts] = useState<LowAttendanceAlertItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAlertDrawer, setShowAlertDrawer] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize classes and alerts
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [clsList, alerts] = await Promise.all([
          api.getClasses(),
          api.getLowAttendanceAlerts(),
        ]);
        setClasses(clsList);
        setLowAttendanceAlerts(alerts);

        let targetCls = clsList.find((c) => c.name.includes("Class 10")) || clsList[0];
        let targetSec = targetCls?.sections?.[0];

        if (targetCls && targetSec) {
          setSelectedClassId(targetCls.id);
          setSelectedSectionId(targetSec.id);
          await loadAttendance(targetCls.id, targetSec.id, selectedDate);
        }
      } catch (err: any) {
        console.error("Failed to initialize attendance:", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadAttendance = async (classId: number, sectionId: number, dateStr: string) => {
    try {
      const data = await api.getStudentAttendanceSheet(classId, sectionId, dateStr);
      setSheet(data);
      setRecords(data.records);
    } catch (err: any) {
      console.error("Failed to load attendance sheet:", err);
      setErrorMsg(err.message || "Failed to load attendance records");
    }
  };

  const handleClassChange = (classId: number) => {
    setSelectedClassId(classId);
    const cls = classes.find((c) => c.id === classId);
    if (cls && cls.sections.length > 0) {
      const secId = cls.sections[0].id;
      setSelectedSectionId(secId);
      loadAttendance(classId, secId, selectedDate);
    }
  };

  const handleSectionChange = (sectionId: number) => {
    setSelectedSectionId(sectionId);
    if (selectedClassId) {
      loadAttendance(selectedClassId, sectionId, selectedDate);
    }
  };

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    if (selectedClassId && selectedSectionId) {
      loadAttendance(selectedClassId, selectedSectionId, newDate);
    }
  };

  const handleStatusChange = (studentId: number, status: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.student_id === studentId ? { ...r, status } : r))
    );
  };

  const handleRemarksChange = (studentId: number, remarks: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.student_id === studentId ? { ...r, remarks } : r))
    );
  };

  const handleMarkAll = (status: string) => {
    setRecords((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSaveAttendance = async () => {
    if (!selectedClassId || !selectedSectionId) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.saveBulkStudentAttendance({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        date: selectedDate,
        records: records.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          remarks: r.remarks || undefined,
        })),
      });

      setSuccessMsg(`Attendance successfully recorded for ${records.length} students on ${selectedDate}.`);
      // Reload alerts in case any changed
      const updatedAlerts = await api.getLowAttendanceAlerts();
      setLowAttendanceAlerts(updatedAlerts);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  // Real-time calculated counts from current edited state
  const presentCount = records.filter((r) => r.status === "Present").length;
  const absentCount = records.filter((r) => r.status === "Absent").length;
  const lateCount = records.filter((r) => r.status === "Late").length;
  const leaveCount = records.filter((r) => r.status === "Leave").length;
  const totalCount = records.length;
  const calculatedPercentage =
    totalCount > 0 ? Math.round((presentCount / totalCount) * 1000) / 10 : 100;

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentSection = currentClass?.sections.find((s) => s.id === selectedSectionId);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header and Breadcrumbs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#766B63] mb-1">
              <span>Home</span>
              <span>/</span>
              <span>Academics</span>
              <span>/</span>
              <span className="text-[#6F4E37] font-semibold">Attendance Roster</span>
            </div>
            <h1 className="text-2xl font-bold text-[#4A3325]">Daily Student Attendance</h1>
            <p className="text-sm text-[#766B63]">
              Daily class registers, period tracking, and automated parent deficit escalation alerts
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAlertDrawer(true)}
              className="px-4 py-2 border border-[#B54747] text-[#B54747] hover:bg-[#B54747]/10 rounded-lg text-sm font-medium flex items-center gap-2 transition-all shadow-sm"
            >
              <ShieldAlert className="w-4 h-4" />
              Low Attendance Alerts ({lowAttendanceAlerts.length})
            </button>
            <button
              onClick={handleSaveAttendance}
              disabled={saving || records.length === 0}
              className="px-5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded-lg text-sm font-semibold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Attendance Sheet
            </button>
          </div>
        </div>

        {/* Success / Error Alerts */}
        {successMsg && (
          <div className="p-3 bg-[#387A54]/10 border border-[#387A54]/20 rounded-lg flex items-center justify-between text-xs text-[#387A54] animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-[#B54747]/10 border border-[#B54747]/20 rounded-lg flex items-center justify-between text-xs text-[#B54747] animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#766B63]">Class:</span>
              <select
                value={selectedClassId}
                onChange={(e) => handleClassChange(Number(e.target.value))}
                className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#766B63]">Section:</span>
              <select
                value={selectedSectionId}
                onChange={(e) => handleSectionChange(Number(e.target.value))}
                className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
              >
                {currentClass?.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name} ({s.room_number || "Room"})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#766B63]">Date:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs font-semibold text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#766B63]">Quick Actions:</span>
            <button
              onClick={() => handleMarkAll("Present")}
              className="px-3 py-1 text-xs font-semibold bg-[#387A54]/10 text-[#387A54] hover:bg-[#387A54]/20 border border-[#387A54]/30 rounded-md transition-colors"
            >
              Mark All Present
            </button>
            <button
              onClick={() => handleMarkAll("Absent")}
              className="px-3 py-1 text-xs font-semibold bg-[#B54747]/10 text-[#B54747] hover:bg-[#B54747]/20 border border-[#B54747]/30 rounded-md transition-colors"
            >
              Mark All Absent
            </button>
          </div>
        </div>

        {/* Real-time Status Counter Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white p-4 rounded-xl border border-[#E7DED5] shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#766B63]">Enrolled</p>
            <p className="text-2xl font-bold text-[#4A3325] mt-1">{totalCount}</p>
            <p className="text-[10px] text-[#766B63]">Students on register</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#387A54]/20 shadow-xs bg-[#387A54]/5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#387A54]">Present</p>
              <UserCheck className="w-4 h-4 text-[#387A54]" />
            </div>
            <p className="text-2xl font-bold text-[#387A54] mt-1">{presentCount}</p>
            <p className="text-[10px] text-[#387A54]">
              {totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0}% attendance
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#B54747]/20 shadow-xs bg-[#B54747]/5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B54747]">Absent</p>
              <UserX className="w-4 h-4 text-[#B54747]" />
            </div>
            <p className="text-2xl font-bold text-[#B54747] mt-1">{absentCount}</p>
            <p className="text-[10px] text-[#B54747]">Unexcused absences</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#B7791F]/20 shadow-xs bg-[#B7791F]/5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B7791F]">Late</p>
              <Clock className="w-4 h-4 text-[#B7791F]" />
            </div>
            <p className="text-2xl font-bold text-[#B7791F] mt-1">{lateCount}</p>
            <p className="text-[10px] text-[#B7791F]">Tardy arrivals</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-[#567A9B]/20 shadow-xs bg-[#567A9B]/5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#567A9B]">Leave</p>
              <Calendar className="w-4 h-4 text-[#567A9B]" />
            </div>
            <p className="text-2xl font-bold text-[#567A9B] mt-1">{leaveCount}</p>
            <p className="text-[10px] text-[#567A9B]">Excused / Medical</p>
          </div>
        </div>

        {/* Attendance Roster Table */}
        <div className="bg-white rounded-xl border border-[#E7DED5] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E7DED5] flex items-center justify-between bg-[#FAF8F5]">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#6F4E37]" />
              <h2 className="text-sm font-bold text-[#4A3325]">
                {currentClass?.name || "Class"} — Section {currentSection?.name || "A"} Register (
                {selectedDate})
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#766B63]">Daily Average:</span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-bold ${
                  calculatedPercentage >= 75
                    ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/30"
                    : "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/30"
                }`}
              >
                {calculatedPercentage}%
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7DED5] bg-[#FAF8F5]/80 text-[11px] font-semibold text-[#766B63] uppercase tracking-wider">
                  <th className="py-3 px-4 w-16 text-center">Roll</th>
                  <th className="py-3 px-4">Student Information</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Remarks / Excuse</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-[#766B63]">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6F4E37] mb-2" />
                      Loading class roster...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-[#766B63]">
                      No active students found in this class section.
                    </td>
                  </tr>
                ) : (
                  records.map((student) => (
                    <tr key={student.student_id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                      <td className="py-3 px-4 text-center font-mono font-bold text-[#6F4E37]">
                        <span className="w-7 h-7 rounded-full bg-[#FAF8F5] border border-[#E7DED5] inline-flex items-center justify-center">
                          {student.roll_number || "-"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-sm text-[#29231F]">
                          {student.full_name}
                        </div>
                        <div className="font-mono text-[11px] text-[#766B63]">
                          {student.student_code}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {(["Present", "Absent", "Late", "Leave"] as const).map((st) => {
                            const isSelected = student.status === st;

                            let baseStyle = "border px-2.5 py-1 rounded-md text-xs font-semibold transition-all ";
                            if (st === "Present") {
                              baseStyle += isSelected
                                ? "bg-[#387A54] text-white border-[#387A54] shadow-xs"
                                : "text-[#387A54] border-[#387A54]/30 hover:bg-[#387A54]/10 bg-white";
                            } else if (st === "Absent") {
                              baseStyle += isSelected
                                ? "bg-[#B54747] text-white border-[#B54747] shadow-xs"
                                : "text-[#B54747] border-[#B54747]/30 hover:bg-[#B54747]/10 bg-white";
                            } else if (st === "Late") {
                              baseStyle += isSelected
                                ? "bg-[#B7791F] text-white border-[#B7791F] shadow-xs"
                                : "text-[#B7791F] border-[#B7791F]/30 hover:bg-[#B7791F]/10 bg-white";
                            } else if (st === "Leave") {
                              baseStyle += isSelected
                                ? "bg-[#567A9B] text-white border-[#567A9B] shadow-xs"
                                : "text-[#567A9B] border-[#567A9B]/30 hover:bg-[#567A9B]/10 bg-white";
                            }

                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleStatusChange(student.student_id, st)}
                                className={baseStyle}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <input
                          type="text"
                          placeholder="Optional remarks (e.g. sick note, late bus)"
                          value={student.remarks || ""}
                          onChange={(e) => handleRemarksChange(student.student_id, e.target.value)}
                          className="w-full px-3 py-1.5 bg-[#FAF8F5]/80 border border-[#E7DED5] rounded-md text-xs text-[#29231F] focus:outline-none focus:border-[#6F4E37] focus:bg-white"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Attendance Escalation Alerts Modal / Drawer */}
        {showAlertDrawer && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-2xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-[#E7DED5] bg-[#FAF8F5]">
                <div className="flex items-center gap-2 text-[#4A3325]">
                  <ShieldAlert className="w-5 h-5 text-[#B54747]" />
                  <div>
                    <h3 className="font-bold text-base">Low Attendance Escalation Alerts</h3>
                    <p className="text-xs text-[#766B63]">
                      Students falling below the mandatory 75% minimum threshold
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAlertDrawer(false)}
                  className="text-[#766B63] hover:text-[#29231F] p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3 flex-1">
                {lowAttendanceAlerts.length === 0 ? (
                  <div className="text-center py-10 text-[#766B63]">
                    <CheckCircle2 className="w-10 h-10 text-[#387A54] mx-auto mb-2" />
                    <p className="font-semibold text-sm text-[#4A3325]">No Attendance Deficits</p>
                    <p className="text-xs">All active students meet the minimum attendance requirement.</p>
                  </div>
                ) : (
                  lowAttendanceAlerts.map((alert) => (
                    <div
                      key={alert.student_id}
                      className="p-3.5 rounded-lg border border-[#B54747]/20 bg-[#B54747]/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#4A3325]">{alert.full_name}</span>
                          <span className="font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-[#E7DED5] text-[#6F4E37]">
                            {alert.student_code}
                          </span>
                        </div>
                        <p className="text-xs text-[#766B63] mt-0.5">
                          {alert.class_name} {alert.section_name ? `— Section ${alert.section_name}` : ""}
                        </p>
                        <p className="text-[11px] text-[#766B63] mt-1">
                          Attended <strong className="text-[#4A3325]">{alert.days_present}</strong> of{" "}
                          <strong>{alert.total_working_days}</strong> academic days
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#B54747] text-white">
                          {alert.attendance_percentage}% Attendance
                        </span>
                        {alert.parent_phone && (
                          <a
                            href={`tel:${alert.parent_phone}`}
                            className="text-xs font-medium text-[#6F4E37] hover:underline flex items-center gap-1"
                          >
                            <PhoneCall className="w-3 h-3" />
                            {alert.parent_phone}
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3 bg-[#FAF8F5] border-t border-[#E7DED5] flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowAlertDrawer(false)}
                  className="px-4 py-1.5 bg-[#6F4E37] text-white rounded-lg text-xs font-semibold hover:bg-[#4A3325] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
