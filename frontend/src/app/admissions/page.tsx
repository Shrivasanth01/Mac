"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api, AdmissionItem, ClassItem, AcademicYearData } from "@/lib/api";
import {
  Sparkles,
  Search,
  Filter,
  Plus,
  Calendar,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  ArrowRight,
  UserPlus,
  Phone,
  Mail,
  Award,
  Clock
} from "lucide-react";

export default function AdmissionsPage() {
  const [admissions, setAdmissions] = useState<AdmissionItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedStage, setSelectedStage] = useState<string>("");
  const [selectedClass, setSelectedClass] = useState<number | "">("");

  // Modals
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showStageModal, setShowStageModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [activeApplication, setActiveApplication] = useState<AdmissionItem | null>(null);

  // Forms
  const [newApplication, setNewApplication] = useState({
    first_name: "",
    last_name: "",
    date_of_birth: "",
    gender: "Male",
    blood_group: "B+",
    nationality: "Indian",
    category: "General",
    address: "Vasant Kunj, New Delhi",
    city: "New Delhi",
    state: "Delhi",
    postal_code: "110070",
    parent_name: "",
    parent_relationship: "Father",
    parent_phone: "",
    parent_email: "",
    parent_occupation: "",
    target_academic_year_id: 1,
    target_class_id: 1,
    previous_school: "",
    previous_class: "",
    previous_marks_percentage: 85.0,
    stage: "Applied",
  });

  const [stageUpdateData, setStageUpdateData] = useState({
    stage: "Interview Scheduled",
    interview_date: "",
    assessment_score: 90.0,
    reviewer_remarks: "",
  });

  const [enrollData, setEnrollData] = useState({
    section_id: undefined as number | undefined,
    roll_number: undefined as number | undefined,
    admission_date: new Date().toISOString().split("T")[0],
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const STAGES = [
    "Enquiry",
    "Applied",
    "Under Review",
    "Interview Scheduled",
    "Assessment Passed",
    "Selected",
    "Admission Confirmed",
    "Enrolled",
    "Rejected",
  ];

  const loadData = async () => {
    setLoading(true);
    try {
      const [admData, clsData, ayData] = await Promise.all([
        api.getAdmissions({
          stage: selectedStage || undefined,
          class_id: selectedClass ? Number(selectedClass) : undefined,
          search: search || undefined,
        }),
        api.getClasses(),
        api.getAcademicYears(),
      ]);
      setAdmissions(admData);
      setClasses(clsData);
      setAcademicYears(ayData);

      if (ayData.length > 0 && newApplication.target_academic_year_id === 1) {
        const curYear = ayData.find((y) => y.is_current) || ayData[0];
        setNewApplication((prev) => ({ ...prev, target_academic_year_id: curYear.id }));
      }
      if (clsData.length > 0 && newApplication.target_class_id === 1) {
        setNewApplication((prev) => ({ ...prev, target_class_id: clsData[0].id }));
      }
    } catch (err: any) {
      console.error("Failed to load admissions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedStage, selectedClass]);

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await api.submitApplication({
        ...newApplication,
        target_academic_year_id: Number(newApplication.target_academic_year_id),
        target_class_id: Number(newApplication.target_class_id),
        previous_marks_percentage: Number(newApplication.previous_marks_percentage),
      });
      setSuccessMsg(`Application "${created.application_number}" submitted for ${created.applicant_full_name}.`);
      setShowApplyModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to submit admission application");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApplication) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.updateAdmissionStage(activeApplication.id, {
        stage: stageUpdateData.stage,
        interview_date: stageUpdateData.interview_date || undefined,
        assessment_score: stageUpdateData.assessment_score ? Number(stageUpdateData.assessment_score) : undefined,
        reviewer_remarks: stageUpdateData.reviewer_remarks || undefined,
      });
      setSuccessMsg(`Application ${activeApplication.application_number} advanced to "${stageUpdateData.stage}".`);
      setShowStageModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update admission stage");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnrollApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApplication) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.enrollApplicant(activeApplication.id, {
        section_id: enrollData.section_id ? Number(enrollData.section_id) : undefined,
        roll_number: enrollData.roll_number ? Number(enrollData.roll_number) : undefined,
        admission_date: enrollData.admission_date,
      });
      setSuccessMsg(`Applicant ${activeApplication.applicant_full_name} successfully enrolled as a student!`);
      setShowEnrollModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to complete enrollment");
    } finally {
      setSubmitting(false);
    }
  };

  const targetClassObj = classes.find((c) => c.id === activeApplication?.target_class_id);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#29231F] tracking-tight">
              Admissions Governance & Applicant Pipeline
            </h1>
            <p className="text-xs text-[#766B63] mt-0.5">
              7-Stage admissions funnel: Enquiry → Application → Review → Interview → Assessment → Selection → Enrollment.
            </p>
          </div>

          <button
            onClick={() => setShowApplyModal(true)}
            className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Admission / Enquiry</span>
          </button>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Stage Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 border-b border-[#E7DED5]">
          <button
            onClick={() => setSelectedStage("")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              selectedStage === ""
                ? "bg-[#6F4E37] text-white shadow-xs"
                : "bg-white border border-[#E7DED5] text-[#766B63] hover:text-[#29231F]"
            }`}
          >
            All Stages ({admissions.length})
          </button>
          {STAGES.map((stg) => {
            const count = admissions.filter((a) => a.stage === stg).length;
            return (
              <button
                key={stg}
                onClick={() => setSelectedStage(stg)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedStage === stg
                    ? "bg-[#6F4E37] text-white shadow-xs"
                    : "bg-white border border-[#E7DED5] text-[#766B63] hover:text-[#29231F]"
                }`}
              >
                {stg} {count > 0 && `(${count})`}
              </button>
            );
          })}
        </div>

        {/* Toolbar */}
        <div className="card-premium p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#766B63] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by applicant name, application number, or parent phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-[#29231F]"
            />
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value ? Number(e.target.value) : "")}
            className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg text-xs text-[#29231F]"
          >
            <option value="">All Target Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Applications Table */}
        <div className="card-premium overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
              <p className="text-xs text-[#766B63]">Querying admission applicants...</p>
            </div>
          ) : admissions.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#766B63]">
              No admission applications found for this criteria.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63] font-semibold">
                  <th className="p-3">Applicant & App No</th>
                  <th className="p-3">Target Grade</th>
                  <th className="p-3">Parent / Guardian</th>
                  <th className="p-3">Prior Marks / Score</th>
                  <th className="p-3">Pipeline Stage</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DED5]">
                {admissions.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                    <td className="p-3">
                      <div>
                        <p className="font-bold text-[#29231F] leading-tight">{a.applicant_full_name}</p>
                        <p className="text-[10px] text-[#766B63] font-mono">{a.application_number} • {a.gender}</p>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="font-semibold text-[#4A3325] bg-[#E8DCCF]/40 px-2 py-0.5 rounded text-[11px]">
                        {a.target_class_name}
                      </span>
                    </td>
                    <td className="p-3">
                      <div>
                        <p className="font-medium text-[#29231F]">{a.parent_name}</p>
                        <p className="text-[10px] text-[#766B63]">{a.parent_phone}</p>
                      </div>
                    </td>
                    <td className="p-3">
                      {a.assessment_score ? (
                        <span className="font-semibold text-[#387A54] bg-[#387A54]/10 px-2 py-0.5 rounded text-[11px]">
                          Entrance: {a.assessment_score}%
                        </span>
                      ) : (
                        <span className="text-[#766B63]">Prior: {a.previous_marks_percentage ?? "—"}%</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          a.stage === "Enrolled"
                            ? "bg-[#387A54]/15 text-[#387A54]"
                            : a.stage === "Selected" || a.stage === "Admission Confirmed"
                            ? "bg-[#6F4E37]/15 text-[#6F4E37]"
                            : a.stage === "Rejected"
                            ? "bg-[#B54747]/15 text-[#B54747]"
                            : "bg-[#B7791F]/15 text-[#B7791F]"
                        }`}
                      >
                        {a.stage}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {a.stage !== "Enrolled" && (
                          <button
                            onClick={() => {
                              setActiveApplication(a);
                              setStageUpdateData({
                                stage: a.stage,
                                interview_date: a.interview_date || "",
                                assessment_score: a.assessment_score || 90.0,
                                reviewer_remarks: a.reviewer_remarks || "",
                              });
                              setShowStageModal(true);
                            }}
                            className="px-2 py-1 bg-white hover:bg-[#FAF8F5] text-[#6F4E37] border border-[#E7DED5] rounded text-[11px] font-semibold transition-colors flex items-center gap-1"
                          >
                            <span>Stage</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {a.stage !== "Enrolled" && (
                          <button
                            onClick={() => {
                              setActiveApplication(a);
                              setShowEnrollModal(true);
                            }}
                            className="px-2.5 py-1 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded text-[11px] font-semibold transition-colors flex items-center gap-1"
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>Enroll</span>
                          </button>
                        )}

                        {a.stage === "Enrolled" && (
                          <span className="text-[10px] text-[#387A54] font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active Student</span>
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Submit Application Modal */}
        {showApplyModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">Submit Admission Application / Enquiry</h3>
                <button
                  onClick={() => setShowApplyModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitApplication} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Applicant First Name *</label>
                    <input
                      type="text"
                      value={newApplication.first_name}
                      onChange={(e) => setNewApplication({ ...newApplication, first_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Applicant Last Name *</label>
                    <input
                      type="text"
                      value={newApplication.last_name}
                      onChange={(e) => setNewApplication({ ...newApplication, last_name: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Date of Birth *</label>
                    <input
                      type="date"
                      value={newApplication.date_of_birth}
                      onChange={(e) => setNewApplication({ ...newApplication, date_of_birth: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Gender *</label>
                    <select
                      value={newApplication.gender}
                      onChange={(e) => setNewApplication({ ...newApplication, gender: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Target Class *</label>
                    <select
                      value={newApplication.target_class_id}
                      onChange={(e) =>
                        setNewApplication({ ...newApplication, target_class_id: Number(e.target.value) })
                      }
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      required
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Pipeline Entry Stage</label>
                    <select
                      value={newApplication.stage}
                      onChange={(e) => setNewApplication({ ...newApplication, stage: e.target.value })}
                      className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    >
                      <option value="Enquiry">Enquiry</option>
                      <option value="Applied">Applied</option>
                      <option value="Under Review">Under Review</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl space-y-2">
                  <h4 className="font-bold text-[#4A3325]">Parent / Guardian Information</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Parent Full Name *</label>
                      <input
                        type="text"
                        value={newApplication.parent_name}
                        onChange={(e) => setNewApplication({ ...newApplication, parent_name: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Parent Telephone *</label>
                      <input
                        type="text"
                        value={newApplication.parent_phone}
                        onChange={(e) => setNewApplication({ ...newApplication, parent_phone: e.target.value })}
                        className="w-full p-2 bg-white border border-[#E7DED5] rounded-lg"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowApplyModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg"
                  >
                    Submit Application
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Advance Stage Modal */}
        {showStageModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Advance Stage: {activeApplication.application_number}
                </h3>
                <button
                  onClick={() => setShowStageModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateStage} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Select Next Stage</label>
                  <select
                    value={stageUpdateData.stage}
                    onChange={(e) => setStageUpdateData({ ...stageUpdateData, stage: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg font-medium"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Interview Date & Time (Optional)</label>
                  <input
                    type="datetime-local"
                    value={stageUpdateData.interview_date}
                    onChange={(e) =>
                      setStageUpdateData({ ...stageUpdateData, interview_date: e.target.value })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Assessment / Entrance Score (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={stageUpdateData.assessment_score}
                    onChange={(e) =>
                      setStageUpdateData({ ...stageUpdateData, assessment_score: Number(e.target.value) })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Reviewer Remarks</label>
                  <textarea
                    rows={2}
                    value={stageUpdateData.reviewer_remarks}
                    onChange={(e) =>
                      setStageUpdateData({ ...stageUpdateData, reviewer_remarks: e.target.value })
                    }
                    placeholder="Interview feedback and admission committee recommendation..."
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowStageModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg"
                  >
                    Confirm Stage Progression
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Convert to Enrollment Modal */}
        {showEnrollModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#29231F]">Confirm Student Enrollment</h3>
                  <p className="text-[11px] text-[#766B63]">
                    Converts {activeApplication.applicant_full_name} into an official active student record.
                  </p>
                </div>
                <button
                  onClick={() => setShowEnrollModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEnrollApplicant} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Assigned Grade</label>
                  <input
                    type="text"
                    value={activeApplication.target_class_name}
                    disabled
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg font-medium text-[#766B63]"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Classroom Section</label>
                  <select
                    value={enrollData.section_id || ""}
                    onChange={(e) =>
                      setEnrollData({ ...enrollData, section_id: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="">Select Section</option>
                    {targetClassObj?.sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        Section {sec.name} ({sec.student_count}/{sec.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Roll Number</label>
                  <input
                    type="number"
                    placeholder="e.g. 15"
                    value={enrollData.roll_number || ""}
                    onChange={(e) =>
                      setEnrollData({ ...enrollData, roll_number: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Official Admission Date</label>
                  <input
                    type="date"
                    value={enrollData.admission_date}
                    onChange={(e) => setEnrollData({ ...enrollData, admission_date: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowEnrollModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#387A54] text-white font-semibold rounded-lg flex items-center gap-1.5"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm & Create Student</span>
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
