"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  AdmissionItem,
  ClassItem,
  AcademicYearData,
  AdmissionDocumentItem
} from "@/lib/api";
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
  Clock,
  FileText,
  Upload,
  Check,
  CheckSquare,
  ThumbsUp,
  ThumbsDown,
  Eye,
  ShieldCheck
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
  const [applyStep, setApplyStep] = useState(1);
  const [showStageModal, setShowStageModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [activeApplication, setActiveApplication] = useState<AdmissionItem | null>(null);

  // Documents
  const [documents, setDocuments] = useState<AdmissionDocumentItem[]>([]);
  const [newDocData, setNewDocData] = useState({
    document_type: "Birth Certificate",
    file_name: "",
    file_url: "https://docs.google.com/sample_doc.pdf",
    notes: "",
  });

  // Forms
  const [newApplication, setNewApplication] = useState({
    first_name: "",
    applicant_middle_name: "",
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
    remarks: "",
  });

  const [stageUpdateData, setStageUpdateData] = useState({
    stage: "Interview Scheduled",
    interview_date: "",
    assessment_score: 90.0,
    reviewer_remarks: "",
  });

  const [rejectReason, setRejectReason] = useState("Eligibility criteria not met.");
  const [approveRemarks, setApproveRemarks] = useState("Selected based on merit and interview performance.");

  const [enrollData, setEnrollData] = useState({
    academic_year_id: 1,
    class_id: 1,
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
        setEnrollData((prev) => ({ ...prev, academic_year_id: curYear.id }));
      }
      if (clsData.length > 0 && newApplication.target_class_id === 1) {
        setNewApplication((prev) => ({ ...prev, target_class_id: clsData[0].id }));
        setEnrollData((prev) => ({ ...prev, class_id: clsData[0].id }));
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

  const loadApplicationDocuments = async (appId: number) => {
    try {
      const docs = await api.getAdmissionDocuments(appId);
      setDocuments(docs);
    } catch (err) {
      console.error("Failed to load admission documents:", err);
    }
  };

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
      setApplyStep(1);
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

  const handleApprove = async () => {
    if (!activeApplication) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.approveAdmission(activeApplication.id, approveRemarks);
      setSuccessMsg(`Application ${activeApplication.application_number} approved!`);
      setShowApproveModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to approve application");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!activeApplication) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.rejectAdmission(activeApplication.id, rejectReason);
      setSuccessMsg(`Application ${activeApplication.application_number} marked as rejected.`);
      setShowRejectModal(false);
      loadData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to reject application");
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
        academic_year_id: Number(enrollData.academic_year_id),
        class_id: Number(enrollData.class_id),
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

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApplication) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await api.uploadAdmissionDocument(activeApplication.id, {
        document_type: newDocData.document_type,
        file_name: newDocData.file_name || `${newDocData.document_type.replace(/ /g, "_")}.pdf`,
        file_url: newDocData.file_url,
        notes: newDocData.notes,
      });
      setSuccessMsg(`Document "${newDocData.document_type}" logged.`);
      setNewDocData({
        document_type: "Birth Certificate",
        file_name: "",
        file_url: "https://docs.google.com/sample_doc.pdf",
        notes: "",
      });
      await loadApplicationDocuments(activeApplication.id);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to record document");
    } finally {
      setSubmitting(false);
    }
  };

  const targetClassObj = classes.find((c) => c.id === (activeApplication?.target_class_id || enrollData.class_id));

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
              Funnel progression: Enquiry → Application → Review → Interview → Assessment → Approval → Student Enrollment.
            </p>
          </div>

          <button
            onClick={() => {
              setApplyStep(1);
              setShowApplyModal(true);
            }}
            className="px-3.5 py-2 bg-[#6F4E37] hover:bg-[#4A3325] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Admission Application</span>
          </button>
        </div>

        {/* Feedback Alert */}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#387A54]/10 border border-[#387A54]/20 flex items-center gap-2.5 text-xs text-[#387A54]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#B54747]/10 border border-[#B54747]/20 flex items-center gap-2.5 text-xs text-[#B54747]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Stage Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 border-b border-[#E7DED5]">
          <button
            onClick={() => setSelectedStage("")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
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
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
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
                  <th className="p-3">Prior Score / Entrance</th>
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
                        <button
                          onClick={async () => {
                            setActiveApplication(a);
                            await loadApplicationDocuments(a.id);
                            setShowDetailsModal(true);
                          }}
                          className="px-2 py-1 bg-white hover:bg-[#FAF8F5] text-[#766B63] border border-[#E7DED5] rounded text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                          title="View Application Dossier"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Dossier</span>
                        </button>

                        {a.stage !== "Enrolled" && a.stage !== "Rejected" && (
                          <>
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
                              className="px-2 py-1 bg-white hover:bg-[#FAF8F5] text-[#6F4E37] border border-[#E7DED5] rounded text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <span>Stage</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>

                            <button
                              onClick={() => {
                                setActiveApplication(a);
                                setApproveRemarks("Selected based on merit and assessment.");
                                setShowApproveModal(true);
                              }}
                              className="px-2 py-1 bg-[#387A54]/10 hover:bg-[#387A54]/20 text-[#387A54] rounded text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                              title="Approve Applicant"
                            >
                              <ThumbsUp className="w-3 h-3" />
                              <span>Approve</span>
                            </button>

                            <button
                              onClick={() => {
                                setActiveApplication(a);
                                setRejectReason("Eligibility criteria not fulfilled.");
                                setShowRejectModal(true);
                              }}
                              className="px-2 py-1 bg-[#B54747]/10 hover:bg-[#B54747]/20 text-[#B54747] rounded text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                              title="Reject Application"
                            >
                              <ThumbsDown className="w-3 h-3" />
                              <span>Reject</span>
                            </button>

                            <button
                              onClick={() => {
                                setActiveApplication(a);
                                setEnrollData({
                                  academic_year_id: a.target_academic_year_id,
                                  class_id: a.target_class_id,
                                  section_id: undefined,
                                  roll_number: undefined,
                                  admission_date: new Date().toISOString().split("T")[0],
                                });
                                setShowEnrollModal(true);
                              }}
                              className="px-2.5 py-1 bg-[#6F4E37] hover:bg-[#4A3325] text-white rounded text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Enroll Student</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Multi-Step New Application Modal */}
        {showApplyModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#29231F]">
                    New Admission Application — Step {applyStep} of 3
                  </h3>
                  <p className="text-[11px] text-[#766B63]">
                    {applyStep === 1 && "Step 1: Student Particulars & Academic Level"}
                    {applyStep === 2 && "Step 2: Parent / Guardian Particulars & Address"}
                    {applyStep === 3 && "Step 3: Prior Academic Record & Remarks"}
                  </p>
                </div>
                <button
                  onClick={() => setShowApplyModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step indicator */}
              <div className="flex items-center gap-2 mb-4">
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      step <= applyStep ? "bg-[#6F4E37]" : "bg-[#E7DED5]"
                    }`}
                  />
                ))}
              </div>

              <form onSubmit={handleSubmitApplication} className="space-y-4 text-xs">
                {applyStep === 1 && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Target Academic Session *</label>
                        <select
                          value={newApplication.target_academic_year_id}
                          onChange={(e) =>
                            setNewApplication({ ...newApplication, target_academic_year_id: Number(e.target.value) })
                          }
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        >
                          {academicYears.map((y) => (
                            <option key={y.id} value={y.id}>
                              {y.name} {y.is_current ? "(Current)" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Target Grade Level *</label>
                        <select
                          value={newApplication.target_class_id}
                          onChange={(e) =>
                            setNewApplication({ ...newApplication, target_class_id: Number(e.target.value) })
                          }
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        >
                          {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">First Name *</label>
                        <input
                          type="text"
                          value={newApplication.first_name}
                          onChange={(e) => setNewApplication({ ...newApplication, first_name: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Middle Name</label>
                        <input
                          type="text"
                          value={newApplication.applicant_middle_name}
                          onChange={(e) => setNewApplication({ ...newApplication, applicant_middle_name: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Last Name *</label>
                        <input
                          type="text"
                          value={newApplication.last_name}
                          onChange={(e) => setNewApplication({ ...newApplication, last_name: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Date of Birth *</label>
                        <input
                          type="date"
                          value={newApplication.date_of_birth}
                          onChange={(e) => setNewApplication({ ...newApplication, date_of_birth: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Gender *</label>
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
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Blood Group</label>
                        <select
                          value={newApplication.blood_group}
                          onChange={(e) => setNewApplication({ ...newApplication, blood_group: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        >
                          <option value="A+">A+</option>
                          <option value="B+">B+</option>
                          <option value="O+">O+</option>
                          <option value="AB+">AB+</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Category</label>
                        <select
                          value={newApplication.category}
                          onChange={(e) => setNewApplication({ ...newApplication, category: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        >
                          <option value="General">General</option>
                          <option value="OBC">OBC</option>
                          <option value="SC">SC</option>
                          <option value="ST">ST</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {applyStep === 2 && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Primary Parent / Guardian *</label>
                        <input
                          type="text"
                          value={newApplication.parent_name}
                          onChange={(e) => setNewApplication({ ...newApplication, parent_name: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          placeholder="e.g. Anand Kumar"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Relationship *</label>
                        <select
                          value={newApplication.parent_relationship}
                          onChange={(e) => setNewApplication({ ...newApplication, parent_relationship: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        >
                          <option value="Father">Father</option>
                          <option value="Mother">Mother</option>
                          <option value="Guardian">Guardian</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Parent Phone *</label>
                        <input
                          type="tel"
                          value={newApplication.parent_phone}
                          onChange={(e) => setNewApplication({ ...newApplication, parent_phone: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Parent Email</label>
                        <input
                          type="email"
                          value={newApplication.parent_email}
                          onChange={(e) => setNewApplication({ ...newApplication, parent_email: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold mb-1 text-[#29231F]">Residential Address *</label>
                        <input
                          type="text"
                          value={newApplication.address}
                          onChange={(e) => setNewApplication({ ...newApplication, address: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Postal Code</label>
                        <input
                          type="text"
                          value={newApplication.postal_code}
                          onChange={(e) => setNewApplication({ ...newApplication, postal_code: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {applyStep === 3 && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Previous School Attended</label>
                        <input
                          type="text"
                          value={newApplication.previous_school}
                          onChange={(e) => setNewApplication({ ...newApplication, previous_school: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          placeholder="e.g. St. Xavier High School"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1 text-[#29231F]">Previous Class / Grade</label>
                        <input
                          type="text"
                          value={newApplication.previous_class}
                          onChange={(e) => setNewApplication({ ...newApplication, previous_class: e.target.value })}
                          className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                          placeholder="e.g. Class 9"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Prior Academic Marks (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={newApplication.previous_marks_percentage}
                        onChange={(e) =>
                          setNewApplication({ ...newApplication, previous_marks_percentage: Number(e.target.value) })
                        }
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-[#29231F]">Application Remarks / Special Notes</label>
                      <textarea
                        rows={2}
                        value={newApplication.remarks}
                        onChange={(e) => setNewApplication({ ...newApplication, remarks: e.target.value })}
                        className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                        placeholder="Additional applicant notes or sibling references..."
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center pt-3 border-t border-[#E7DED5]">
                  {applyStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setApplyStep((prev) => prev - 1)}
                      className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                    >
                      Previous
                    </button>
                  ) : <div />}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowApplyModal(false)}
                      className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                    >
                      Cancel
                    </button>

                    {applyStep < 3 ? (
                      <button
                        type="button"
                        onClick={() => setApplyStep((prev) => prev + 1)}
                        className="px-4 py-1.5 bg-[#6F4E37] text-white font-semibold rounded-lg cursor-pointer"
                      >
                        Next Step
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                      >
                        {submitting ? "Submitting..." : "Submit Application"}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Stage Progression */}
        {showStageModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Advance Stage: {activeApplication.applicant_full_name}
                </h3>
                <button
                  onClick={() => setShowStageModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateStage} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Target Pipeline Stage</label>
                  <select
                    value={stageUpdateData.stage}
                    onChange={(e) => setStageUpdateData({ ...stageUpdateData, stage: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg font-semibold"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Interview / Interaction Date</label>
                  <input
                    type="date"
                    value={stageUpdateData.interview_date}
                    onChange={(e) => setStageUpdateData({ ...stageUpdateData, interview_date: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Assessment Score (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={stageUpdateData.assessment_score}
                    onChange={(e) => setStageUpdateData({ ...stageUpdateData, assessment_score: Number(e.target.value) })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Reviewer Observations</label>
                  <textarea
                    rows={2}
                    value={stageUpdateData.reviewer_remarks}
                    onChange={(e) => setStageUpdateData({ ...stageUpdateData, reviewer_remarks: e.target.value })}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="Candidate interaction feedback..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowStageModal(false)}
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Saving..." : "Update Pipeline Stage"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Approve Application */}
        {showApproveModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-sm w-full p-6 shadow-xl animate-in fade-in">
              <h3 className="text-sm font-bold text-[#29231F] mb-2">
                Approve Application #{activeApplication.application_number}
              </h3>
              <p className="text-xs text-[#766B63] mb-3">
                Approve {activeApplication.applicant_full_name} for admission to {activeApplication.target_class_name}.
              </p>
              <div className="mb-4 text-xs">
                <label className="block font-semibold mb-1 text-[#29231F]">Approval Remarks</label>
                <input
                  type="text"
                  value={approveRemarks}
                  onChange={(e) => setApproveRemarks(e.target.value)}
                  className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowApproveModal(false)}
                  className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={submitting}
                  className="px-4 py-1.5 bg-[#387A54] hover:bg-[#2b6042] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {submitting ? "Approving..." : "Confirm Approval"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Reject Application */}
        {showRejectModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-sm w-full p-6 shadow-xl animate-in fade-in">
              <h3 className="text-sm font-bold text-[#29231F] mb-2">
                Reject Application #{activeApplication.application_number}
              </h3>
              <p className="text-xs text-[#766B63] mb-3">
                Specify rejection reason for {activeApplication.applicant_full_name}.
              </p>
              <div className="mb-4 text-xs">
                <label className="block font-semibold mb-1 text-[#29231F]">Rejection Reason *</label>
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={submitting}
                  className="px-4 py-1.5 bg-[#B54747] hover:bg-[#8e3737] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {submitting ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Enroll Student */}
        {showEnrollModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-md w-full p-6 shadow-xl animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <h3 className="text-sm font-bold text-[#29231F]">
                  Convert to Enrolled Student: {activeApplication.applicant_full_name}
                </h3>
                <button
                  onClick={() => setShowEnrollModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEnrollApplicant} className="space-y-3 text-xs">
                <p className="text-[#766B63]">
                  Auto-generates student ID, links parent/guardian, and marks application as "Enrolled".
                </p>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Assigned Class</label>
                  <input
                    type="text"
                    disabled
                    value={activeApplication.target_class_name || "Assigned Class"}
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg font-semibold text-[#29231F]"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Section Allocation</label>
                  <select
                    value={enrollData.section_id || ""}
                    onChange={(e) =>
                      setEnrollData({ ...enrollData, section_id: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                  >
                    <option value="">Select Classroom Section</option>
                    {targetClassObj?.sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        Section {s.name} ({s.student_count}/{s.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Roll Number</label>
                  <input
                    type="number"
                    value={enrollData.roll_number || ""}
                    onChange={(e) =>
                      setEnrollData({ ...enrollData, roll_number: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="w-full p-2 bg-[#FAF8F5] border border-[#E7DED5] rounded-lg"
                    placeholder="e.g. 15"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#29231F]">Formal Admission Date</label>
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
                    className="px-3.5 py-1.5 bg-white border border-[#E7DED5] rounded-lg font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    {submitting ? "Enrolling..." : "Enroll Student"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Application Details & Documents Dossier */}
        {showDetailsModal && activeApplication && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E7DED5] max-w-2xl w-full p-6 shadow-2xl animate-in fade-in max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7DED5] mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#29231F]">
                      {activeApplication.applicant_full_name} — #{activeApplication.application_number}
                    </h3>
                    <p className="text-[11px] text-[#766B63]">
                      Applied for {activeApplication.target_class_name} • Stage: <strong>{activeApplication.stage}</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-1 rounded-md hover:bg-[#FAF8F5] text-[#766B63] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Particulars Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-[#FAF8F5] border border-[#E7DED5] rounded-xl">
                  <div>
                    <span className="text-[#766B63] text-[10px]">DOB & Gender:</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{activeApplication.date_of_birth} ({activeApplication.gender})</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px]">Parent:</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{activeApplication.parent_name}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px]">Parent Contact:</span>
                    <p className="font-semibold text-[#29231F] mt-0.5">{activeApplication.parent_phone}</p>
                  </div>
                  <div>
                    <span className="text-[#766B63] text-[10px]">Prior Percentage:</span>
                    <p className="font-semibold text-[#387A54] mt-0.5">{activeApplication.previous_marks_percentage ?? "—"}%</p>
                  </div>
                </div>

                {/* Documents Section */}
                <div>
                  <h4 className="font-bold text-[#4A3325] text-xs mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#6F4E37]" />
                    <span>Submitted Documents & Verification</span>
                  </h4>

                  <div className="space-y-2 mb-4">
                    {documents.length === 0 ? (
                      <p className="text-center text-[#766B63] py-3 bg-[#FAF8F5] rounded-lg">
                        No documents logged yet for this applicant.
                      </p>
                    ) : (
                      documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-2.5 rounded-lg border border-[#E7DED5] bg-[#FAF8F5] flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#6F4E37]" />
                            <div>
                              <p className="font-semibold text-[#29231F]">{doc.document_type}</p>
                              <p className="text-[10px] text-[#766B63]">{doc.file_name}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#387A54]/15 text-[#387A54]">
                            Verified
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Document Log */}
                  <form onSubmit={handleUploadDocument} className="p-3 bg-white border border-[#E7DED5] rounded-xl space-y-2">
                    <p className="font-semibold text-[#29231F]">Log & Verify New Document</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={newDocData.document_type}
                        onChange={(e) => setNewDocData({ ...newDocData, document_type: e.target.value })}
                        className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded text-xs"
                      >
                        <option value="Birth Certificate">Birth Certificate</option>
                        <option value="Previous Report Card">Previous Report Card</option>
                        <option value="Transfer Certificate">Transfer Certificate</option>
                        <option value="Address Proof">Address Proof</option>
                        <option value="Medical Certificate">Medical Certificate</option>
                      </select>
                      <input
                        type="text"
                        placeholder="File name (e.g. birth_cert.pdf)"
                        value={newDocData.file_name}
                        onChange={(e) => setNewDocData({ ...newDocData, file_name: e.target.value })}
                        className="p-1.5 bg-[#FAF8F5] border border-[#E7DED5] rounded text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1 bg-[#6F4E37] text-white rounded text-xs font-semibold cursor-pointer"
                    >
                      {submitting ? "Logging..." : "Record & Verify Document"}
                    </button>
                  </form>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#E7DED5] mt-4">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-1.5 bg-[#FAF8F5] border border-[#E7DED5] text-xs font-semibold rounded-lg text-[#4A3325] cursor-pointer"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
