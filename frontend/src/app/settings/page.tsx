"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, SchoolData, SchoolSettingData, AcademicYearData } from "@/lib/api";
import {
  Settings,
  School,
  Clock,
  Calendar,
  Receipt,
  Save,
  CheckCircle2,
  AlertCircle,
  Plus,
  Loader2,
  Check
} from "lucide-react";

export default function SchoolSettingsPage() {
  const [activeTab, setActiveTab] = useState<"profile" | "academics" | "fees" | "years">("profile");

  const [school, setSchool] = useState<SchoolData | null>(null);
  const [settings, setSettings] = useState<SchoolSettingData | null>(null);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New academic year form
  const [showAddYear, setShowAddYear] = useState(false);
  const [newYearName, setNewYearName] = useState("");
  const [newYearStart, setNewYearStart] = useState("");
  const [newYearEnd, setNewYearEnd] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [sData, settsData, yearsData] = await Promise.all([
        api.getCurrentSchool(),
        api.getSettings(),
        api.getAcademicYears(),
      ]);
      setSchool(sData);
      setSettings(settsData);
      setAcademicYears(yearsData);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load school settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const updated = await api.updateCurrentSchool(school);
      setSchool(updated);
      setSuccessMsg("School profile and affiliation details successfully updated.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update school profile");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      setSuccessMsg("School operational rules and policies successfully saved.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save operational settings");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newYearName || !newYearStart || !newYearEnd) return;
    try {
      await api.createAcademicYear({
        name: newYearName,
        start_date: newYearStart,
        end_date: newYearEnd,
        is_current: false,
      });
      setShowAddYear(false);
      setNewYearName("");
      setNewYearStart("");
      setNewYearEnd("");
      loadData();
      setSuccessMsg("Academic session created successfully.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create academic year");
    }
  };

  const handleActivateYear = async (yearId: number) => {
    try {
      await api.activateAcademicYear(yearId);
      loadData();
      setSuccessMsg("Active academic session switched successfully.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to activate academic year");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
          <p className="text-xs text-[#766B63]">Loading school configuration...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
            School Configuration & Policies
          </h1>
          <p className="text-xs text-[#766B63] mt-0.5">
            Manage institutional identity, affiliation codes, academic rules, working timings, and active sessions.
          </p>
        </div>

        {/* Notifications */}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54] animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#B54747]/10 border border-[#B54747]/20 flex items-center gap-2.5 text-xs text-[#B54747] animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Settings Navigation Tabs */}
        <div className="flex border-b border-[#E7DED5] gap-4">
          <button
            onClick={() => setActiveTab("profile")}
            className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === "profile"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <School className="w-4 h-4" />
            <span>Institution Profile & Affiliation</span>
          </button>

          <button
            onClick={() => setActiveTab("academics")}
            className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === "academics"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>School Timings & Academics</span>
          </button>

          <button
            onClick={() => setActiveTab("fees")}
            className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === "fees"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Fee & Finance Rules</span>
          </button>

          <button
            onClick={() => setActiveTab("years")}
            className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === "years"
                ? "border-[#6F4E37] text-[#6F4E37]"
                : "border-transparent text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Academic Sessions ({academicYears.length})</span>
          </button>
        </div>

        {/* Tab 1: Profile */}
        {activeTab === "profile" && school && (
          <form onSubmit={handleSaveProfile} className="card-premium p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Official School Name</label>
                <input
                  type="text"
                  value={school.name}
                  onChange={(e) => setSchool({ ...school, name: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Motto / Tagline</label>
                <input
                  type="text"
                  value={school.motto || ""}
                  onChange={(e) => setSchool({ ...school, motto: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Official Email</label>
                <input
                  type="email"
                  value={school.email}
                  onChange={(e) => setSchool({ ...school, email: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Primary Telephone</label>
                <input
                  type="text"
                  value={school.phone}
                  onChange={(e) => setSchool({ ...school, phone: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Educational Board</label>
                <select
                  value={school.board || "CBSE"}
                  onChange={(e) => setSchool({ ...school, board: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                >
                  <option value="CBSE">Central Board of Secondary Education (CBSE)</option>
                  <option value="ICSE">Council for the Indian School Certificate (ICSE/ISC)</option>
                  <option value="State">State Education Board</option>
                  <option value="IB">International Baccalaureate (IB)</option>
                  <option value="Cambridge">Cambridge Assessment International (CAIE)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Board Affiliation Number</label>
                <input
                  type="text"
                  value={school.affiliation_number || ""}
                  onChange={(e) => setSchool({ ...school, affiliation_number: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-[#4A3325] mb-1">Campus Address</label>
                <textarea
                  value={school.address}
                  onChange={(e) => setSchool({ ...school, address: e.target.value })}
                  rows={2}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg focus:ring-1 focus:ring-[#6F4E37]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">City</label>
                <input
                  type="text"
                  value={school.city}
                  onChange={(e) => setSchool({ ...school, city: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">State / Province</label>
                <input
                  type="text"
                  value={school.state}
                  onChange={(e) => setSchool({ ...school, state: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-[#E7DED5]">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-sm transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving Changes..." : "Save Institutional Profile"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Timings & Academics */}
        {activeTab === "academics" && settings && (
          <form onSubmit={handleSaveSettings} className="card-premium p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">School Starts At</label>
                <input
                  type="time"
                  value={settings.school_start_time}
                  onChange={(e) => setSettings({ ...settings, school_start_time: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">School Closes At</label>
                <input
                  type="time"
                  value={settings.school_end_time}
                  onChange={(e) => setSettings({ ...settings, school_end_time: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Grading System</label>
                <select
                  value={settings.grading_system}
                  onChange={(e) => setSettings({ ...settings, grading_system: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                >
                  <option value="CBSE_9_POINT">CBSE 9-Point Scale (A1 to E2)</option>
                  <option value="PERCENTAGE">Pure Percentage (0% - 100%)</option>
                  <option value="GPA_4">GPA 4.0 Scale</option>
                  <option value="LETTER_GRADE">Letter Grade (A+, A, B, C, D, F)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">
                  Mandatory Minimum Attendance Requirement (%)
                </label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  value={settings.min_attendance_percentage}
                  onChange={(e) => setSettings({ ...settings, min_attendance_percentage: parseInt(e.target.value) || 75 })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Timezone</label>
                <input
                  type="text"
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Date Format</label>
                <select
                  value={settings.date_format}
                  onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY (Indian Standard)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-[#E7DED5]">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-sm transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving Changes..." : "Save Academic Rules"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Fee & Finance Rules */}
        {activeTab === "fees" && settings && (
          <form onSubmit={handleSaveSettings} className="card-premium p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Currency Code</label>
                <input
                  type="text"
                  value={settings.currency_code}
                  onChange={(e) => setSettings({ ...settings, currency_code: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">Currency Symbol</label>
                <input
                  type="text"
                  value={settings.currency_symbol}
                  onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">
                  Fee Payment Grace Period (Days after Due Date)
                </label>
                <input
                  type="number"
                  min="0"
                  value={settings.fee_grace_period_days}
                  onChange={(e) => setSettings({ ...settings, fee_grace_period_days: parseInt(e.target.value) || 0 })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4A3325] mb-1">
                  Default Late Fee Fine Per Day (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={settings.late_fee_per_day}
                  onChange={(e) => setSettings({ ...settings, late_fee_per_day: parseInt(e.target.value) || 0 })}
                  className="w-full p-2.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-[#E7DED5]">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-sm transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving Changes..." : "Save Finance Rules"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 4: Academic Years Management */}
        {activeTab === "years" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-[#29231F]">Academic Sessions</h3>
                <p className="text-xs text-[#766B63]">
                  All student registrations, grade books, and fee structures are anchored to an active session.
                </p>
              </div>

              <button
                onClick={() => setShowAddYear(!showAddYear)}
                className="px-3 py-1.5 bg-[#6F4E37] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Session</span>
              </button>
            </div>

            {showAddYear && (
              <form onSubmit={handleCreateYear} className="card-premium p-4 border border-[#6F4E37]/30 bg-[#FAF8F5]">
                <h4 className="text-xs font-bold text-[#4A3325] mb-3">Create New Academic Session</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-medium text-[#29231F] mb-1">Session Name (e.g. 2027-2028)</label>
                    <input
                      type="text"
                      placeholder="2027-2028"
                      value={newYearName}
                      onChange={(e) => setNewYearName(e.target.value)}
                      className="w-full p-2 bg-white border border-[#E7DED5] rounded-md"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#29231F] mb-1">Term Start Date</label>
                    <input
                      type="date"
                      value={newYearStart}
                      onChange={(e) => setNewYearStart(e.target.value)}
                      className="w-full p-2 bg-white border border-[#E7DED5] rounded-md"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#29231F] mb-1">Term End Date</label>
                    <input
                      type="date"
                      value={newYearEnd}
                      onChange={(e) => setNewYearEnd(e.target.value)}
                      className="w-full p-2 bg-white border border-[#E7DED5] rounded-md"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddYear(false)}
                    className="px-3 py-1.5 bg-white border border-[#E7DED5] text-xs font-medium rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#6F4E37] text-white text-xs font-semibold rounded-md"
                  >
                    Save Session
                  </button>
                </div>
              </form>
            )}

            <div className="card-premium overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                    <th className="p-3">Session Name</th>
                    <th className="p-3">Start Date</th>
                    <th className="p-3">End Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7DED5]">
                  {academicYears.map((year) => (
                    <tr key={year.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                      <td className="p-3 font-bold text-[#29231F]">{year.name}</td>
                      <td className="p-3 text-[#766B63]">{year.start_date}</td>
                      <td className="p-3 text-[#766B63]">{year.end_date}</td>
                      <td className="p-3">
                        {year.is_current ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#387A54]/10 text-[#387A54] font-semibold text-[11px]">
                            <Check className="w-3 h-3" />
                            Active Default
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#FAF8F5] text-[#766B63] text-[11px]">
                            Archived
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        {!year.is_current && (
                          <button
                            onClick={() => handleActivateYear(year.id)}
                            className="px-2.5 py-1 rounded bg-[#FAF8F5] hover:bg-[#E8DCCF]/50 text-[#6F4E37] font-semibold border border-[#E7DED5] transition-all"
                          >
                            Set Active
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
