"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ClassItem,
  StudentItem,
  AcademicYearData,
  FeeCategoryItem,
  FeeStructureItemMaster,
  StudentFeeAssignmentItem,
  InvoiceItemRecord,
  PaymentItemRecord,
  ReceiptDetailItem,
  ScholarshipItem,
  StudentFeeAdjustmentItem,
  RefundItem,
  FinanceDashboardData,
  StudentFeeStatementData,
  CollectionsReportData,
  OutstandingReportData,
  ReconciliationReportData,
  ExpenseItemRecord,
} from "@/lib/api";
import {
  Receipt,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Landmark,
  CreditCard,
  Banknote,
  Smartphone,
  ArrowUpRight,
  ArrowDownRight,
  Printer,
  X,
  Loader2,
  Calendar,
  Building,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  FileText,
  DollarSign,
  TrendingUp,
  Briefcase,
  Users,
  Percent,
  RotateCcw,
  FileSpreadsheet,
  Download,
  Check,
  Ban,
  Eye,
  HelpCircle,
  RefreshCw,
  Tag,
  BookOpen,
} from "lucide-react";

type FeeTab =
  | "dashboard"
  | "invoices"
  | "structures"
  | "assignments"
  | "payments"
  | "scholarships"
  | "refunds"
  | "reports"
  | "statement"
  | "gateway";

export default function FeesManagementPage() {
  const [activeTab, setActiveTab] = useState<FeeTab>("dashboard");

  // Core Data
  const [dashboard, setDashboard] = useState<FinanceDashboardData | null>(null);
  const [categories, setCategories] = useState<FeeCategoryItem[]>([]);
  const [structures, setStructures] = useState<FeeStructureItemMaster[]>([]);
  const [assignments, setAssignments] = useState<StudentFeeAssignmentItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItemRecord[]>([]);
  const [receipts, setReceipts] = useState<PaymentItemRecord[]>([]);
  const [scholarships, setScholarships] = useState<ScholarshipItem[]>([]);
  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<number>(0);
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>("all");
  const [classFilter, setClassFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");

  // Reports States
  const [collectionsReport, setCollectionsReport] = useState<CollectionsReportData | null>(null);
  const [outstandingReport, setOutstandingReport] = useState<OutstandingReportData | null>(null);
  const [reconciliationReport, setReconciliationReport] = useState<ReconciliationReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Statement State
  const [statementStudentId, setStatementStudentId] = useState<number>(0);
  const [studentStatement, setStudentStatement] = useState<StudentFeeStatementData | null>(null);
  const [statementLoading, setStatementLoading] = useState(false);

  // Modal States
  const [showIssueInvoiceModal, setShowIssueInvoiceModal] = useState(false);
  const [showBulkInvoiceModal, setShowBulkInvoiceModal] = useState(false);
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState(false);
  const [showCreateCategoryModal, setShowCreateCategoryModal] = useState(false);
  const [showCreateStructureModal, setShowCreateStructureModal] = useState(false);
  const [showAssignFeeModal, setShowAssignFeeModal] = useState(false);
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [showScholarshipModal, setShowScholarshipModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showLateFeeModal, setShowLateFeeModal] = useState(false);
  const [showCancelInvoiceModal, setShowCancelInvoiceModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showInvoiceDetailModal, setShowInvoiceDetailModal] = useState(false);
  const [showGatewayTestModal, setShowGatewayTestModal] = useState(false);

  // Selections
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItemRecord | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentItemRecord | null>(null);
  const [receiptDetail, setReceiptDetail] = useState<ReceiptDetailItem | null>(null);

  // Forms
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    code: "",
    description: "",
    is_active: true,
  });

  const [structureForm, setStructureForm] = useState({
    name: "Middle School Standard Composite Fee",
    code: "FEE-MID-2026",
    description: "Standard tuition and laboratory fee composite",
    class_id: 0,
    section_id: 0,
    frequency: "Annual",
    academic_year_id: 1,
    items: [
      { name: "Tuition Fee", category: "Tuition", amount: 25000, is_optional: false, description: "Instructional tuition" },
      { name: "STEM Laboratory", category: "Laboratory", amount: 5000, is_optional: false, description: "Lab consumables" },
      { name: "Library & Digital", category: "Library", amount: 2000, is_optional: false, description: "Library access" },
      { name: "Examination", category: "Examination", amount: 3000, is_optional: false, description: "Term assessments" },
      { name: "Sports & Co-curricular", category: "Sports", amount: 2000, is_optional: true, description: "Sports grounds & coaching" },
    ],
  });

  const [singleAssignForm, setSingleAssignForm] = useState({
    student_id: 0,
    fee_structure_id: 0,
    academic_year_id: 1,
    billing_frequency: "Annual",
  });

  const [bulkAssignForm, setBulkAssignForm] = useState({
    class_id: 0,
    section_id: 0,
    fee_structure_id: 0,
    academic_year_id: 1,
    billing_frequency: "Annual",
    exclude_withdrawn: true,
  });

  const [invoiceForm, setInvoiceForm] = useState({
    student_id: 0,
    academic_year_id: 1,
    title: "Term 1 Composite School Fee (2026-27)",
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    discount_amount: 0,
    late_fee: 0,
    tax_amount: 0,
    items: [
      { fee_head: "Tuition Fee", category: "Tuition", amount: 20000 },
      { fee_head: "Laboratory Consumables", category: "Laboratory", amount: 6000 },
      { fee_head: "Library Resources", category: "Library", amount: 2000 },
      { fee_head: "Examination Fee", category: "Examination", amount: 4000 },
    ],
  });

  const [bulkInvoiceForm, setBulkInvoiceForm] = useState({
    academic_year_id: 1,
    class_id: 0,
    section_id: 0,
    fee_structure_id: 0,
    title: "Term Composite School Fee (2026-27)",
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  });

  const [paymentForm, setPaymentForm] = useState({
    amount_paid: 0,
    payment_mode: "UPI",
    transaction_reference: "",
    remarks: "Term fee installment",
  });

  const [scholarshipForm, setScholarshipForm] = useState({
    student_id: 0,
    name: "Merit Academic Concession",
    discount_type: "Percentage",
    discount_value: 20,
    applicable_fee_category: "Tuition Fee",
    academic_year_id: 1,
    reason: "Top 5% class ranking scholarship",
  });

  const [adjustmentForm, setAdjustmentForm] = useState({
    student_id: 0,
    invoice_id: 0,
    adjustment_type: "Concession",
    amount: 1000,
    reason: "Sibling fee concession waiver",
  });

  const [refundForm, setRefundForm] = useState({
    payment_id: 0,
    invoice_id: 0,
    student_id: 0,
    amount: 0,
    reason: "Duplicate payment reversal / admission withdrawal adjustment",
  });

  const [lateFeeForm, setLateFeeForm] = useState({
    amount: 500,
    percentage: 0,
    reason: "Standard 30-day overdue assessment",
  });

  const [cancelReason, setCancelReason] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Load Initial Financial Records
  const loadAllFinanceData = async () => {
    try {
      setLoading(true);
      const [
        dashRes,
        catRes,
        structRes,
        assignRes,
        invRes,
        recRes,
        scholRes,
        refRes,
        classRes,
        studRes,
        yearRes,
      ] = await Promise.all([
        api.getFinanceDashboard().catch(() => null),
        api.getFeeCategories().catch(() => []),
        api.getFeeStructures().catch(() => []),
        api.getFeeAssignments().catch(() => []),
        api.getInvoices().catch(() => []),
        api.getReceipts().catch(() => []),
        api.getScholarships().catch(() => []),
        api.getRefunds().catch(() => []),
        api.getClasses().catch(() => []),
        api.getStudents().catch(() => []),
        api.getAcademicYears().catch(() => []),
      ]);

      if (dashRes) setDashboard(dashRes);
      setCategories(catRes || []);
      setStructures(structRes || []);
      setAssignments(assignRes || []);
      setInvoices(invRes || []);
      setReceipts(recRes || []);
      setScholarships(scholRes || []);
      setRefunds(refRes || []);
      setClasses(classRes || []);
      setStudents(studRes || []);
      setAcademicYears(yearRes || []);

      if (yearRes && yearRes.length > 0 && selectedAcademicYear === 0) {
        const cur = yearRes.find((y) => y.is_current) || yearRes[0];
        setSelectedAcademicYear(cur.id);
        setInvoiceForm((prev) => ({ ...prev, academic_year_id: cur.id }));
        setBulkInvoiceForm((prev) => ({ ...prev, academic_year_id: cur.id }));
        setStructureForm((prev) => ({ ...prev, academic_year_id: cur.id }));
        setSingleAssignForm((prev) => ({ ...prev, academic_year_id: cur.id }));
        setBulkAssignForm((prev) => ({ ...prev, academic_year_id: cur.id }));
      }
      if (studRes && studRes.length > 0) {
        if (invoiceForm.student_id === 0) setInvoiceForm((prev) => ({ ...prev, student_id: studRes[0].id }));
        if (singleAssignForm.student_id === 0) setSingleAssignForm((prev) => ({ ...prev, student_id: studRes[0].id }));
        if (scholarshipForm.student_id === 0) setScholarshipForm((prev) => ({ ...prev, student_id: studRes[0].id }));
        if (statementStudentId === 0) {
          setStatementStudentId(studRes[0].id);
          loadStudentStatement(studRes[0].id);
        }
      }
      if (structRes && structRes.length > 0) {
        if (singleAssignForm.fee_structure_id === 0) setSingleAssignForm((prev) => ({ ...prev, fee_structure_id: structRes[0].id }));
        if (bulkAssignForm.fee_structure_id === 0) setBulkAssignForm((prev) => ({ ...prev, fee_structure_id: structRes[0].id }));
        if (bulkInvoiceForm.fee_structure_id === 0) setBulkInvoiceForm((prev) => ({ ...prev, fee_structure_id: structRes[0].id }));
      }
    } catch (err: any) {
      console.error("Failed to load Phase 4 Finance Data:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load financial records." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllFinanceData();
  }, []);

  // Load Reports
  const loadReports = async () => {
    try {
      setReportLoading(true);
      const [colRes, outRes, recRes] = await Promise.all([
        api.getCollectionsReport({ academic_year_id: selectedAcademicYear || undefined }).catch(() => null),
        api.getOutstandingReport({ academic_year_id: selectedAcademicYear || undefined }).catch(() => null),
        api.getReconciliationReport().catch(() => null),
      ]);
      setCollectionsReport(colRes);
      setOutstandingReport(outRes);
      setReconciliationReport(recRes);
    } catch (err: any) {
      console.error("Failed to load reports:", err);
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "reports") {
      loadReports();
    }
  }, [activeTab, selectedAcademicYear]);

  // Load Student Statement
  const loadStudentStatement = async (studentId: number) => {
    if (!studentId) return;
    try {
      setStatementLoading(true);
      const res = await api.getStudentFeeStatement(studentId, selectedAcademicYear || undefined);
      setStudentStatement(res);
    } catch (err: any) {
      console.error("Failed to load fee statement:", err);
    } finally {
      setStatementLoading(false);
    }
  };

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchStatus = invoiceStatusFilter === "all" || inv.status.toLowerCase() === invoiceStatusFilter.toLowerCase();
      const matchClass = classFilter === 0 || inv.class_name?.toLowerCase().includes(classes.find((c) => c.id === classFilter)?.name.toLowerCase() || "");
      const matchSearch =
        !searchQuery ||
        inv.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.student_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.admission_number && inv.admission_number.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchStatus && matchClass && matchSearch;
    });
  }, [invoices, invoiceStatusFilter, classFilter, searchQuery, classes]);

  // Currency Formatter
  const formatINR = (val: number | undefined | null) => {
    if (val === undefined || val === null) return "₹0";
    return "₹" + Math.round(val).toLocaleString("en-IN");
  };

  // Helper Payment Mode Icon
  const getPaymentModeIcon = (mode: string) => {
    switch (mode) {
      case "UPI":
        return <Smartphone className="w-4 h-4 text-[#6F4E37]" />;
      case "Bank Transfer":
      case "Net Banking":
        return <Landmark className="w-4 h-4 text-[#567A9B]" />;
      case "Card":
        return <CreditCard className="w-4 h-4 text-[#B08968]" />;
      case "Cheque":
        return <FileSpreadsheet className="w-4 h-4 text-[#766B63]" />;
      default:
        return <Banknote className="w-4 h-4 text-[#387A54]" />;
    }
  };

  // Action: Open Payment Modal
  const handleOpenPaymentModal = (invoice: InvoiceItemRecord) => {
    setSelectedInvoice(invoice);
    setPaymentForm({
      amount_paid: invoice.due_amount,
      payment_mode: "UPI",
      transaction_reference: `UTR-${Math.floor(10000000 + Math.random() * 90000000)}`,
      remarks: `Payment for invoice ${invoice.invoice_number}`,
    });
    setShowRecordPaymentModal(true);
  };

  // Submit: Record Manual Payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    if (paymentForm.amount_paid <= 0) {
      setFeedback({ type: "error", message: "Amount must be greater than zero." });
      return;
    }
    if (paymentForm.amount_paid > selectedInvoice.due_amount) {
      setFeedback({ type: "error", message: `Amount exceeds outstanding due of ${formatINR(selectedInvoice.due_amount)}.` });
      return;
    }

    try {
      setActionLoading(true);
      const res = await api.recordPayment({
        invoice_id: selectedInvoice.id,
        student_id: selectedInvoice.student_id,
        amount: Number(paymentForm.amount_paid),
        payment_method: paymentForm.payment_mode,
        transaction_reference: paymentForm.transaction_reference,
        notes: paymentForm.remarks,
        allocations: [{ invoice_id: selectedInvoice.id, amount: Number(paymentForm.amount_paid) }],
      });

      setShowRecordPaymentModal(false);
      setSelectedReceipt(res);
      // Load detailed receipt
      if (res.id) {
        const det = await api.getReceiptById(res.id).catch(() => null);
        if (det) setReceiptDetail(det);
      }
      setShowReceiptModal(true);
      setFeedback({ type: "success", message: `Payment of ${formatINR(res.amount)} recorded! Receipt ${res.receipt_number} issued.` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to record payment." });
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Issue Draft Invoice
  const handleIssueInvoice = async (invoiceId: number) => {
    try {
      setActionLoading(true);
      await api.issueInvoice(invoiceId);
      setFeedback({ type: "success", message: "Invoice successfully issued and posted to student ledger." });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to issue invoice." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Cancel Invoice
  const handleCancelInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    if (!cancelReason.trim()) {
      setFeedback({ type: "error", message: "Please state an audit cancellation reason." });
      return;
    }
    try {
      setActionLoading(true);
      await api.cancelInvoice(selectedInvoice.id, cancelReason);
      setShowCancelInvoiceModal(false);
      setCancelReason("");
      setFeedback({ type: "success", message: `Invoice ${selectedInvoice.invoice_number} cancelled.` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to cancel invoice." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Assess Late Fee
  const handleAssessLateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      setActionLoading(true);
      await api.assessLateFee(selectedInvoice.id, {
        amount: Number(lateFeeForm.amount) || undefined,
        percentage: Number(lateFeeForm.percentage) || undefined,
        reason: lateFeeForm.reason,
      });
      setShowLateFeeModal(false);
      setFeedback({ type: "success", message: `Late fee assessed on invoice ${selectedInvoice.invoice_number}.` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to assess late fee." });
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Waive Late Fee
  const handleWaiveLateFee = async (invoice: InvoiceItemRecord) => {
    const reason = prompt("Enter documented reason for late fee waiver:");
    if (!reason) return;
    try {
      setActionLoading(true);
      await api.waiveLateFee(invoice.id, reason);
      setFeedback({ type: "success", message: `Late fee waived for invoice ${invoice.invoice_number}.` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to waive late fee." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Create Fee Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await api.createFeeCategory(categoryForm);
      setShowCreateCategoryModal(false);
      setCategoryForm({ name: "", code: "", description: "", is_active: true });
      setFeedback({ type: "success", message: "Fee Category created successfully!" });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to create fee category." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Create Fee Structure
  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await api.createFeeStructure({
        academic_year_id: Number(structureForm.academic_year_id) || 1,
        class_id: structureForm.class_id ? Number(structureForm.class_id) : undefined,
        section_id: structureForm.section_id ? Number(structureForm.section_id) : undefined,
        name: structureForm.name,
        code: structureForm.code,
        description: structureForm.description,
        frequency: structureForm.frequency,
        items: structureForm.items,
      });
      setShowCreateStructureModal(false);
      setFeedback({ type: "success", message: "Fee structure configured and saved!" });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to create fee structure." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Single Student Fee Assignment
  const handleAssignFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleAssignForm.student_id || !singleAssignForm.fee_structure_id) {
      setFeedback({ type: "error", message: "Please select both a student and a fee structure." });
      return;
    }
    try {
      setActionLoading(true);
      await api.assignStudentFee({
        student_id: Number(singleAssignForm.student_id),
        fee_structure_id: Number(singleAssignForm.fee_structure_id),
        academic_year_id: Number(singleAssignForm.academic_year_id) || 1,
        billing_frequency: singleAssignForm.billing_frequency,
      });
      setShowAssignFeeModal(false);
      setFeedback({ type: "success", message: "Student fee structure assigned successfully!" });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to assign student fee." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Bulk Assign Fees
  const handleBulkAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkAssignForm.fee_structure_id) {
      setFeedback({ type: "error", message: "Please select a fee structure." });
      return;
    }
    try {
      setActionLoading(true);
      const res = await api.bulkAssignStudentFees({
        academic_year_id: Number(bulkAssignForm.academic_year_id) || 1,
        fee_structure_id: Number(bulkAssignForm.fee_structure_id),
        class_id: bulkAssignForm.class_id ? Number(bulkAssignForm.class_id) : undefined,
        section_id: bulkAssignForm.section_id ? Number(bulkAssignForm.section_id) : undefined,
        billing_frequency: bulkAssignForm.billing_frequency,
        exclude_withdrawn: bulkAssignForm.exclude_withdrawn,
      });
      setShowBulkAssignModal(false);
      setFeedback({ type: "success", message: `${res.message} (${res.count} assigned, ${res.skipped} skipped)` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Bulk fee assignment failed." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Issue Single Invoice Form
  const handleCreateSingleInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.student_id) {
      setFeedback({ type: "error", message: "Please select a student." });
      return;
    }
    try {
      setActionLoading(true);
      await api.createInvoice({
        student_id: Number(invoiceForm.student_id),
        academic_year_id: Number(invoiceForm.academic_year_id) || 1,
        title: invoiceForm.title,
        due_date: invoiceForm.due_date,
        discount_amount: Number(invoiceForm.discount_amount) || 0,
        late_fee: Number(invoiceForm.late_fee) || 0,
        tax_amount: Number(invoiceForm.tax_amount) || 0,
        items: invoiceForm.items,
      });
      setShowIssueInvoiceModal(false);
      setFeedback({ type: "success", message: "Student fee invoice generated successfully!" });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to create invoice." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Bulk Invoice Generation
  const handleBulkInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const res = await api.createBulkInvoices({
        academic_year_id: Number(bulkInvoiceForm.academic_year_id) || 1,
        class_id: bulkInvoiceForm.class_id ? Number(bulkInvoiceForm.class_id) : undefined,
        section_id: bulkInvoiceForm.section_id ? Number(bulkInvoiceForm.section_id) : undefined,
        fee_structure_id: bulkInvoiceForm.fee_structure_id ? Number(bulkInvoiceForm.fee_structure_id) : undefined,
        title: bulkInvoiceForm.title,
        due_date: bulkInvoiceForm.due_date,
      });
      setShowBulkInvoiceModal(false);
      setFeedback({ type: "success", message: `${res.message} (${res.generated_count} generated, ${res.skipped_count} skipped)` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Bulk invoice generation failed." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Scholarship Application
  const handleCreateScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scholarshipForm.student_id) {
      setFeedback({ type: "error", message: "Please select a student." });
      return;
    }
    try {
      setActionLoading(true);
      await api.createScholarship({
        student_id: Number(scholarshipForm.student_id),
        name: scholarshipForm.name,
        discount_type: scholarshipForm.discount_type,
        discount_value: Number(scholarshipForm.discount_value),
        applicable_fee_category: scholarshipForm.applicable_fee_category,
        academic_year_id: Number(scholarshipForm.academic_year_id) || 1,
        reason: scholarshipForm.reason,
      });
      setShowScholarshipModal(false);
      setFeedback({ type: "success", message: "Scholarship / Concession registered for approval." });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to register scholarship." });
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Approve Scholarship
  const handleApproveScholarship = async (id: number, status: "Approved" | "Rejected") => {
    try {
      setActionLoading(true);
      await api.approveScholarship(id, status);
      setFeedback({ type: "success", message: `Scholarship concession marked as ${status}.` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Action failed." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Adjustment / Credit Note
  const handleCreateAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustmentForm.student_id) {
      setFeedback({ type: "error", message: "Please select a student." });
      return;
    }
    try {
      setActionLoading(true);
      await api.createStudentFeeAdjustment(adjustmentForm.student_id, {
        invoice_id: adjustmentForm.invoice_id ? Number(adjustmentForm.invoice_id) : undefined,
        adjustment_type: adjustmentForm.adjustment_type,
        amount: Number(adjustmentForm.amount),
        reason: adjustmentForm.reason,
      });
      setShowAdjustmentModal(false);
      setFeedback({ type: "success", message: "Credit Note / Adjustment record posted successfully!" });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to post adjustment." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit: Refund Request
  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundForm.payment_id || !refundForm.student_id) {
      setFeedback({ type: "error", message: "Payment and student references required." });
      return;
    }
    try {
      setActionLoading(true);
      await api.createRefund({
        payment_id: Number(refundForm.payment_id),
        invoice_id: refundForm.invoice_id ? Number(refundForm.invoice_id) : undefined,
        student_id: Number(refundForm.student_id),
        amount: Number(refundForm.amount),
        reason: refundForm.reason,
      });
      setShowRefundModal(false);
      setFeedback({ type: "success", message: "Refund request initiated for bursar approval." });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to create refund request." });
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Approve Refund
  const handleApproveRefund = async (id: number, status: "Approved" | "Rejected") => {
    try {
      setActionLoading(true);
      await api.approveRefund(id, status);
      setFeedback({ type: "success", message: `Refund request marked as ${status}.` });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Action failed." });
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Process Refund
  const handleProcessRefund = async (id: number) => {
    const ref = prompt("Enter bank refund reference / UTR number:");
    if (!ref) return;
    try {
      setActionLoading(true);
      await api.processRefund(id, ref);
      setFeedback({ type: "success", message: "Refund disbursed and financial ledger updated!" });
      await loadAllFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to process refund." });
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Open Detailed Receipt Modal
  const handleViewReceipt = async (rec: PaymentItemRecord) => {
    setSelectedReceipt(rec);
    try {
      const det = await api.getReceiptById(rec.id);
      setReceiptDetail(det);
    } catch {
      setReceiptDetail(null);
    }
    setShowReceiptModal(true);
  };

  // Action: Test Gateway Order
  const handleTestGatewayOrder = async (inv: InvoiceItemRecord) => {
    setSelectedInvoice(inv);
    setShowGatewayTestModal(true);
  };

  // Export CSV Helper
  const exportTableToCSV = (filename: string, rows: string[][]) => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((e) => e.map((val) => `"${(val || "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                Institutional Bursar & Finance
              </span>
              <span className="text-xs text-[#766B63] font-medium">
                • Academic Year:{" "}
                <select
                  value={selectedAcademicYear}
                  onChange={(e) => {
                    const yr = Number(e.target.value);
                    setSelectedAcademicYear(yr);
                    api.getFinanceDashboard(yr).then((d) => setDashboard(d)).catch(() => null);
                  }}
                  className="bg-transparent font-bold text-[#4A3325] border-none focus:outline-none cursor-pointer"
                >
                  {academicYears.map((ay) => (
                    <option key={ay.id} value={ay.id}>
                      {ay.name} {ay.is_current ? "(Active)" : ""}
                    </option>
                  ))}
                </select>
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#29231F] tracking-tight mt-1">
              Fees, Invoicing & Institutional Finance
            </h1>
            <p className="text-sm text-[#766B63] mt-0.5">
              Multi-tiered fee structures, student ledger allocations, UPI/Card/Bank collections, scholarship concessions, late fees, and financial audits.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowIssueInvoiceModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors shadow-xs"
            >
              <FileText className="w-3.5 h-3.5 text-[#6F4E37]" />
              Single Invoice
            </button>
            <button
              onClick={() => setShowBulkInvoiceModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors shadow-xs"
            >
              <Users className="w-3.5 h-3.5 text-[#6F4E37]" />
              Bulk Invoicing
            </button>
            <button
              onClick={() => setShowCreateCategoryModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors shadow-xs"
            >
              <Tag className="w-3.5 h-3.5 text-[#6F4E37]" />
              New Category
            </button>
            <button
              onClick={() => setShowCreateStructureModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-[#FAF8F5]" />
              Fee Structure
            </button>
          </div>
        </div>

        {/* Global Feedback Alert */}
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

        {/* Executive Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#B08968] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">Assessed Fees</span>
              <Receipt className="w-4 h-4 text-[#6F4E37]" />
            </div>
            <div className="mt-2 text-xl font-bold text-[#29231F]">
              {formatINR(dashboard?.assessed_fees)}
            </div>
            <div className="mt-1 text-[11px] text-[#766B63]">Total billings scheduled</div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#387A54] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#387A54] uppercase tracking-wider">Collected</span>
              <CheckCircle2 className="w-4 h-4 text-[#387A54]" />
            </div>
            <div className="mt-2 text-xl font-bold text-[#387A54]">
              {formatINR(dashboard?.collected_amount)}
            </div>
            <div className="mt-1 text-[11px] text-[#387A54] font-medium flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Realized in Bank</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#B7791F] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#B7791F] uppercase tracking-wider">Outstanding</span>
              <Clock className="w-4 h-4 text-[#B7791F]" />
            </div>
            <div className="mt-2 text-xl font-bold text-[#B7791F]">
              {formatINR(dashboard?.outstanding_balance)}
            </div>
            <div className="mt-1 text-[11px] text-[#766B63]">
              {dashboard?.outstanding_students_count || 0} students pending
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#B54747] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#B54747] uppercase tracking-wider">Overdue Dues</span>
              <AlertCircle className="w-4 h-4 text-[#B54747]" />
            </div>
            <div className="mt-2 text-xl font-bold text-[#B54747]">
              {formatINR(dashboard?.overdue_balance)}
            </div>
            <div className="mt-1 text-[11px] text-[#B54747] font-medium">
              {dashboard?.overdue_invoices_count || 0} invoices past due
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#6F4E37] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">Today's Inflow</span>
              <Banknote className="w-4 h-4 text-[#6F4E37]" />
            </div>
            <div className="mt-2 text-xl font-bold text-[#4A3325]">
              {formatINR(dashboard?.collections_today)}
            </div>
            <div className="mt-1 text-[11px] text-[#766B63]">
              Month: {formatINR(dashboard?.collections_this_month)}
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#4A3325] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">Settled Ratio</span>
              <GraduationCap className="w-4 h-4 text-[#4A3325]" />
            </div>
            <div className="mt-2 text-xl font-bold text-[#29231F]">
              {dashboard?.fully_paid_students_count || 0}
            </div>
            <div className="mt-1 text-[11px] text-[#387A54]">Fully cleared students</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-[#E7DED5] flex items-center justify-between overflow-x-auto">
          <div className="flex space-x-1 sm:space-x-3">
            {[
              { id: "dashboard", label: "Overview", icon: TrendingUp },
              { id: "invoices", label: `Invoices (${invoices.length})`, icon: Receipt },
              { id: "structures", label: `Structures (${structures.length})`, icon: Building },
              { id: "assignments", label: `Assignments (${assignments.length})`, icon: Users },
              { id: "payments", label: `Receipts (${receipts.length})`, icon: ShieldCheck },
              { id: "scholarships", label: `Scholarships (${scholarships.length})`, icon: Percent },
              { id: "refunds", label: `Refunds (${refunds.length})`, icon: RotateCcw },
              { id: "reports", label: "Reports & Audit", icon: FileSpreadsheet },
              { id: "statement", label: "Student Statement", icon: BookOpen },
              { id: "gateway", label: "Payment Gateway", icon: CreditCard },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as FeeTab)}
                  className={`pb-3 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-[#6F4E37] text-[#6F4E37]"
                      : "border-transparent text-[#766B63] hover:text-[#29231F]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#6F4E37] animate-spin" />
            <p className="text-sm text-[#766B63]">Loading financial records from persistent database...</p>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 1: FINANCE DASHBOARD                                  */}
        {/* ========================================================= */}
        {!loading && activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Class-wise Fee Collections */}
              <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#29231F]">Class-wise Fee Collection</h3>
                    <p className="text-xs text-[#766B63]">Breakdown of realized revenue across grade cohorts</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                    {dashboard?.class_wise_collection?.length || 0} Classes
                  </span>
                </div>
                <div className="space-y-3">
                  {(!dashboard?.class_wise_collection || dashboard.class_wise_collection.length === 0) ? (
                    <p className="text-xs text-[#766B63] py-4 text-center">No fee collections recorded yet.</p>
                  ) : (
                    dashboard.class_wise_collection.map((cls, idx) => {
                      const pct = cls.assessed > 0 ? Math.min(Math.round((cls.collected / cls.assessed) * 100), 100) : 0;
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-[#29231F]">{cls.class_name}</span>
                            <span className="text-[#766B63]">
                              {formatINR(cls.collected)} / {formatINR(cls.assessed)} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full bg-[#FAF8F5] rounded-full h-2 overflow-hidden border border-[#E7DED5]">
                            <div
                              className="bg-[#387A54] h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Outstanding Dues by Class */}
              <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-[#29231F]">Outstanding Balances by Class</h3>
                    <p className="text-xs text-[#766B63]">Unsettled dues pending recovery by department</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#FAF8F5] text-[#B7791F] border border-[#E7DED5]">
                    Dues Recovery
                  </span>
                </div>
                <div className="space-y-3">
                  {(!dashboard?.outstanding_by_class || dashboard.outstanding_by_class.length === 0) ? (
                    <p className="text-xs text-[#387A54] py-4 text-center font-medium">
                      All classes are fully settled with zero outstanding dues!
                    </p>
                  ) : (
                    dashboard.outstanding_by_class.map((cls, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E7DED5]"
                      >
                        <span className="font-semibold text-xs text-[#29231F]">{cls.class_name}</span>
                        <span className="font-bold text-xs text-[#B7791F]">{formatINR(cls.outstanding)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Upcoming Due Dates & Recent Collections Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upcoming Due Dates */}
              <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#E7DED5] flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#29231F]">Upcoming Invoice Due Dates</h3>
                  <Clock className="w-4 h-4 text-[#B7791F]" />
                </div>
                <div className="divide-y divide-[#E7DED5]">
                  {(!dashboard?.upcoming_due_dates || dashboard.upcoming_due_dates.length === 0) ? (
                    <div className="py-8 text-center text-xs text-[#766B63]">No upcoming invoice due dates found.</div>
                  ) : (
                    dashboard.upcoming_due_dates.map((item, idx) => (
                      <div key={idx} className="p-3.5 flex items-center justify-between hover:bg-[#FAF8F5]/60">
                        <div>
                          <div className="font-semibold text-xs text-[#29231F]">{item.student_name}</div>
                          <div className="text-[11px] font-mono text-[#766B63]">{item.invoice_number}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-xs text-[#B7791F]">{formatINR(item.due_amount)}</div>
                          <div className="text-[11px] text-[#766B63]">Due: {item.due_date}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Payment Receipts */}
              <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#E7DED5] flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#29231F]">Recent Fee Payments</h3>
                  <ShieldCheck className="w-4 h-4 text-[#387A54]" />
                </div>
                <div className="divide-y divide-[#E7DED5]">
                  {(!dashboard?.recent_payments || dashboard.recent_payments.length === 0) ? (
                    <div className="py-8 text-center text-xs text-[#766B63]">No payments recorded yet.</div>
                  ) : (
                    dashboard.recent_payments.slice(0, 5).map((pay) => (
                      <div key={pay.id} className="p-3.5 flex items-center justify-between hover:bg-[#FAF8F5]/60">
                        <div>
                          <div className="font-semibold text-xs text-[#29231F]">{pay.student_name}</div>
                          <div className="text-[11px] font-mono text-[#4A3325]">
                            {pay.receipt_number} • {pay.payment_method}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-xs text-[#387A54]">+{formatINR(pay.amount)}</div>
                          <div className="text-[11px] text-[#766B63]">{pay.payment_date}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: INVOICES & STUDENT BILLING LEDGER                  */}
        {/* ========================================================= */}
        {!loading && activeTab === "invoices" && (
          <div className="space-y-4">
            {/* Filter Toolbar */}
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#766B63]" />
                <input
                  type="text"
                  placeholder="Search student name, roll number, or invoice #..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-[#FAF8F5] text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(Number(e.target.value))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                >
                  <option value={0}>All Classes</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  {["all", "draft", "issued", "partially paid", "paid", "overdue", "cancelled"].map((status) => (
                    <button
                      key={status}
                      onClick={() => setInvoiceStatusFilter(status)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg capitalize transition-colors ${
                        invoiceStatusFilter === status
                          ? "bg-[#6F4E37] text-white"
                          : "bg-[#FAF8F5] text-[#766B63] hover:text-[#29231F] border border-[#E7DED5]"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Invoices Register */}
            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Title / Head</th>
                      <th className="py-3 px-4 text-right">Billed</th>
                      <th className="py-3 px-4 text-right">Paid</th>
                      <th className="py-3 px-4 text-right">Due</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {filteredInvoices.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-[#766B63] text-xs">
                          No student fee invoices match your search filters.
                        </td>
                      </tr>
                    ) : (
                      filteredInvoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-[#4A3325] text-xs">
                            {inv.invoice_number}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs text-[#29231F]">{inv.student_name}</div>
                            <div className="text-[11px] text-[#766B63]">{inv.student_code}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#766B63]">
                            {inv.class_name ? `${inv.class_name} - ${inv.section_name || "A"}` : "Unallocated"}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#29231F] font-medium max-w-xs truncate">
                            {inv.title}
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-xs text-[#29231F]">
                            {formatINR(inv.total_amount)}
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-xs text-[#387A54]">
                            {formatINR(inv.paid_amount)}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-xs text-[#B7791F]">
                            {formatINR(inv.due_amount)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                inv.status === "Paid"
                                  ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/20"
                                  : inv.status === "Partially Paid"
                                  ? "bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/20"
                                  : inv.status === "Overdue"
                                  ? "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/20"
                                  : inv.status === "Draft"
                                  ? "bg-[#766B63]/10 text-[#766B63] border border-[#766B63]/20"
                                  : inv.status === "Cancelled"
                                  ? "bg-black/10 text-black border border-black/20 line-through"
                                  : "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/20"
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#766B63]">{inv.due_date}</td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {inv.status === "Draft" && (
                                <button
                                  onClick={() => handleIssueInvoice(inv.id)}
                                  className="px-2 py-1 text-[11px] font-semibold rounded bg-[#6F4E37] text-white hover:bg-[#4A3325]"
                                >
                                  Issue
                                </button>
                              )}
                              {inv.status !== "Paid" && inv.status !== "Cancelled" && (
                                <button
                                  onClick={() => handleOpenPaymentModal(inv)}
                                  className="px-2 py-1 text-[11px] font-semibold rounded bg-[#387A54] text-white hover:bg-[#28573c]"
                                >
                                  Pay
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setSelectedInvoice(inv);
                                  setShowInvoiceDetailModal(true);
                                }}
                                className="p-1 rounded text-[#766B63] hover:text-[#4A3325] hover:bg-[#FAF8F5]"
                                title="View Breakdown"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {inv.status !== "Paid" && inv.status !== "Cancelled" && (
                                <button
                                  onClick={() => {
                                    setSelectedInvoice(inv);
                                    setShowLateFeeModal(true);
                                  }}
                                  className="p-1 rounded text-[#B7791F] hover:bg-[#B7791F]/10"
                                  title="Assess Late Fee"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {inv.status !== "Cancelled" && (
                                <button
                                  onClick={() => {
                                    setSelectedInvoice(inv);
                                    setShowCancelInvoiceModal(true);
                                  }}
                                  className="p-1 rounded text-[#B54747] hover:bg-[#B54747]/10"
                                  title="Cancel Invoice"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: FEE STRUCTURES & FEE CATEGORIES                    */}
        {/* ========================================================= */}
        {!loading && activeTab === "structures" && (
          <div className="space-y-6">
            {/* Categories Section */}
            <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-sm text-[#29231F]">Fee Heads & Categories</h3>
                  <p className="text-xs text-[#766B63]">Standard categorized accounting heads for tuition, labs, library, and exams.</p>
                </div>
                <button
                  onClick={() => setShowCreateCategoryModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                >
                  <Plus className="w-3.5 h-3.5 text-[#6F4E37]" />
                  Add Category
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-3 rounded-lg border border-[#E7DED5] bg-[#FAF8F5] flex flex-col justify-between"
                  >
                    <div>
                      <span className="font-mono text-[10px] uppercase font-bold text-[#6F4E37]">{cat.code}</span>
                      <h4 className="font-semibold text-xs text-[#29231F] mt-1">{cat.name}</h4>
                    </div>
                    <div className="mt-2 flex items-center justify-between pt-2 border-t border-[#E7DED5]/50">
                      <span
                        className={`text-[10px] font-bold ${
                          cat.is_active ? "text-[#387A54]" : "text-[#766B63]"
                        }`}
                      >
                        {cat.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fee Structures Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Configured Institutional Fee Structures</h3>
                  <p className="text-xs text-[#766B63]">Class-level fee compositions, installments, and billing frequencies.</p>
                </div>
                <button
                  onClick={() => setShowCreateStructureModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Structure
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {structures.map((struct) => (
                  <div
                    key={struct.id}
                    className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs flex flex-col justify-between hover:border-[#B08968] transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                            {struct.code}
                          </span>
                          <h4 className="font-bold text-[#29231F] mt-2 text-base leading-snug">{struct.name}</h4>
                          <p className="text-xs text-[#766B63] mt-0.5">
                            Grade: <span className="font-semibold text-[#4A3325]">{struct.class_name || "All Grades"}</span>
                          </p>
                        </div>
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#E8DCCF] text-[#4A3325]">
                          {struct.frequency}
                        </span>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E7DED5] space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#766B63] uppercase">
                          Itemized Heads ({struct.items?.length || 0})
                        </div>
                        {struct.items?.map((it, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs py-0.5">
                            <span className="text-[#29231F]">
                              {it.name} {it.is_optional && <span className="text-[10px] text-[#766B63]">(Optional)</span>}
                            </span>
                            <span className="font-semibold text-[#4A3325]">{formatINR(it.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[#E7DED5] flex items-center justify-between">
                      <span className="text-xs text-[#766B63] font-semibold uppercase">Total Tariff</span>
                      <span className="text-lg font-bold text-[#6F4E37]">{formatINR(struct.total_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: STUDENT FEE ASSIGNMENTS                            */}
        {/* ========================================================= */}
        {!loading && activeTab === "assignments" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#29231F]">Student Fee Structure Allocations</h3>
                <p className="text-xs text-[#766B63]">Active fee obligations assigned to enrolled students.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAssignFeeModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                >
                  <Plus className="w-3.5 h-3.5 text-[#6F4E37]" />
                  Individual Assign
                </button>
                <button
                  onClick={() => setShowBulkAssignModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325]"
                >
                  <Users className="w-3.5 h-3.5" />
                  Bulk Class Assign
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Admission #</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Fee Structure ID</th>
                      <th className="py-3 px-4">Billing Cadence</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {assignments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-[#766B63]">
                          No students have been assigned fee structures yet. Use "Individual Assign" or "Bulk Class Assign" above.
                        </td>
                      </tr>
                    ) : (
                      assignments.map((asg) => (
                        <tr key={asg.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs text-[#29231F]">{asg.student_name}</div>
                            <div className="text-[11px] text-[#766B63]">{asg.student_code}</div>
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-[#766B63]">{asg.admission_number || "—"}</td>
                          <td className="py-3 px-4 text-xs text-[#766B63]">{asg.class_name}</td>
                          <td className="py-3 px-4 text-xs font-mono font-medium text-[#4A3325]">
                            Structure #{asg.fee_structure_id}
                          </td>
                          <td className="py-3 px-4 text-xs">{asg.billing_frequency}</td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                asg.is_active
                                  ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/20"
                                  : "bg-[#766B63]/10 text-[#766B63]"
                              }`}
                            >
                              {asg.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: PAYMENTS & OFFICIAL RECEIPTS                       */}
        {/* ========================================================= */}
        {!loading && activeTab === "payments" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#29231F]">Official Payment Receipts Registry</h3>
                <p className="text-xs text-[#766B63]">Cryptographically verifiable fee collection receipts with cashier digital stamps.</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Receipt #</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4 text-right">Amount Paid</th>
                      <th className="py-3 px-4">Mode</th>
                      <th className="py-3 px-4">Transaction Ref</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Cashier</th>
                      <th className="py-3 px-4 text-center">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {receipts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-[#766B63]">
                          No fee payments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      receipts.map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-xs text-[#6F4E37]">{rec.receipt_number}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs text-[#29231F]">{rec.student_name}</div>
                            <div className="text-[11px] text-[#766B63]">{rec.student_code}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-xs text-[#387A54]">
                            {formatINR(rec.amount)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-[#FAF8F5] border border-[#E7DED5] text-[#4A3325]">
                              {getPaymentModeIcon(rec.payment_method)}
                              {rec.payment_method}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-[#766B63]">
                            {rec.transaction_reference || "—"}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#766B63]">{rec.payment_date}</td>
                          <td className="py-3 px-4 text-xs text-[#29231F]">{rec.collected_by_name || "Cashier"}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => handleViewReceipt(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                            >
                              <Printer className="w-3.5 h-3.5 text-[#6F4E37]" />
                              Print
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: SCHOLARSHIPS & CONCESSIONS                         */}
        {/* ========================================================= */}
        {!loading && activeTab === "scholarships" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#29231F]">Scholarships, Waivers & Concessions</h3>
                <p className="text-xs text-[#766B63]">Merit, need-based, sibling, and staff-child institutional concessions with approval workflow.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAdjustmentModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                >
                  <Tag className="w-3.5 h-3.5 text-[#6F4E37]" />
                  Credit Adjustment
                </button>
                <button
                  onClick={() => setShowScholarshipModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Grant Scholarship
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Concession Name</th>
                      <th className="py-3 px-4">Discount Type</th>
                      <th className="py-3 px-4 text-right">Value</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {scholarships.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-xs text-[#766B63]">
                          No scholarships or fee waivers have been registered yet.
                        </td>
                      </tr>
                    ) : (
                      scholarships.map((sch) => (
                        <tr key={sch.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs text-[#29231F]">{sch.student_name}</div>
                            <div className="text-[11px] text-[#766B63]">{sch.student_code}</div>
                          </td>
                          <td className="py-3 px-4 font-medium text-xs text-[#29231F]">{sch.name}</td>
                          <td className="py-3 px-4 text-xs">{sch.discount_type}</td>
                          <td className="py-3 px-4 text-right font-bold text-xs text-[#4A3325]">
                            {sch.discount_type === "Percentage" ? `${sch.discount_value}%` : formatINR(sch.discount_value)}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#766B63]">{sch.applicable_fee_category || "All Heads"}</td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                sch.status === "Approved"
                                  ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/20"
                                  : sch.status === "Pending"
                                  ? "bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/20"
                                  : "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/20"
                              }`}
                            >
                              {sch.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {sch.status === "Pending" && (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleApproveScholarship(sch.id, "Approved")}
                                  className="px-2 py-1 text-[11px] font-semibold rounded bg-[#387A54] text-white hover:bg-[#28573c]"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleApproveScholarship(sch.id, "Rejected")}
                                  className="px-2 py-1 text-[11px] font-semibold rounded bg-[#B54747] text-white hover:bg-[#8e3737]"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 7: REFUNDS & PAYMENT REVERSALS                        */}
        {/* ========================================================= */}
        {!loading && activeTab === "refunds" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#29231F]">Fee Refunds & Payment Reversals</h3>
                <p className="text-xs text-[#766B63]">Audited refund requests, administrative approvals, and bank disbursement reconciliation.</p>
              </div>
              <button
                onClick={() => {
                  if (receipts.length > 0) {
                    setRefundForm({
                      payment_id: receipts[0].id,
                      invoice_id: receipts[0].invoice_id || 0,
                      student_id: receipts[0].student_id,
                      amount: receipts[0].amount,
                      reason: "Admission cancellation / duplicate deposit refund",
                    });
                  }
                  setShowRefundModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325]"
              >
                <Plus className="w-3.5 h-3.5" />
                Initiate Refund Request
              </button>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Refund #</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Payment Ref</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {refunds.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-xs text-[#766B63]">
                          No refund requests found.
                        </td>
                      </tr>
                    ) : (
                      refunds.map((ref) => (
                        <tr key={ref.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-xs text-[#4A3325]">REF-{ref.id}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs text-[#29231F]">{ref.student_name}</div>
                            <div className="text-[11px] text-[#766B63]">{ref.student_code}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#766B63]">Payment #{ref.payment_id}</td>
                          <td className="py-3 px-4 text-right font-bold text-xs text-[#B54747]">
                            {formatINR(ref.amount)}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#29231F] max-w-xs truncate">{ref.reason}</td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                ref.status === "Processed"
                                  ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/20"
                                  : ref.status === "Approved"
                                  ? "bg-[#567A9B]/10 text-[#567A9B] border border-[#567A9B]/20"
                                  : ref.status === "Pending"
                                  ? "bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/20"
                                  : "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/20"
                              }`}
                            >
                              {ref.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {ref.status === "Pending" && (
                              <button
                                onClick={() => handleApproveRefund(ref.id, "Approved")}
                                className="px-2 py-1 text-[11px] font-semibold rounded bg-[#387A54] text-white hover:bg-[#28573c]"
                              >
                                Approve
                              </button>
                            )}
                            {ref.status === "Approved" && (
                              <button
                                onClick={() => handleProcessRefund(ref.id)}
                                className="px-2 py-1 text-[11px] font-semibold rounded bg-[#6F4E37] text-white hover:bg-[#4A3325]"
                              >
                                Disburse
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 8: FINANCE REPORTS & AUDIT RECONCILIATION             */}
        {/* ========================================================= */}
        {!loading && activeTab === "reports" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#29231F]">Financial Reports & Ledger Reconciliation</h3>
                <p className="text-xs text-[#766B63]">Real database aggregations for collections, aging analysis, and payment allocation audits.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (collectionsReport?.payments) {
                      const rows = [
                        ["Receipt Number", "Student Name", "Amount", "Method", "Date"],
                        ...collectionsReport.payments.map((p: any) => [
                          p.receipt_number,
                          p.student_name,
                          p.amount.toString(),
                          p.payment_method,
                          p.payment_date,
                        ]),
                      ];
                      exportTableToCSV(`Collections_Report_${new Date().toISOString().split("T")[0]}.csv`, rows);
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                >
                  <Download className="w-3.5 h-3.5 text-[#6F4E37]" />
                  Export CSV
                </button>
                <button
                  onClick={loadReports}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#6F4E37]" />
                  Refresh
                </button>
              </div>
            </div>

            {reportLoading ? (
              <div className="py-12 flex justify-center items-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#6F4E37]" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Reconciliation Metrics */}
                {reconciliationReport && (
                  <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                    <h4 className="font-bold text-sm text-[#29231F] mb-3">Double-Entry Payment Reconciliation</h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Total Payments</span>
                        <div className="font-bold text-sm text-[#29231F] mt-1">
                          {formatINR(reconciliationReport.total_recorded_payments)}
                        </div>
                      </div>
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Allocated to Invoices</span>
                        <div className="font-bold text-sm text-[#387A54] mt-1">
                          {formatINR(reconciliationReport.total_allocated_to_invoices)}
                        </div>
                      </div>
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Unallocated Float</span>
                        <div className="font-bold text-sm text-[#B7791F] mt-1">
                          {formatINR(reconciliationReport.total_unallocated_payments)}
                        </div>
                      </div>
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Processed Refunds</span>
                        <div className="font-bold text-sm text-[#B54747] mt-1">
                          {formatINR(reconciliationReport.total_refunded_payments)}
                        </div>
                      </div>
                      <div className="p-3 bg-[#387A54]/10 rounded-lg border border-[#387A54]/30">
                        <span className="text-[#387A54] font-semibold">Net Realized Cash</span>
                        <div className="font-black text-sm text-[#387A54] mt-1">
                          {formatINR(reconciliationReport.net_collected_realized)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Aging Schedule */}
                {outstandingReport && (
                  <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs">
                    <h4 className="font-bold text-sm text-[#29231F] mb-3">Accounts Receivable Aging Schedule</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Current (0 - 30 Days)</span>
                        <div className="font-bold text-base text-[#387A54] mt-1">
                          {formatINR(outstandingReport.aging?.["0-30"])}
                        </div>
                      </div>
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Past Due (31 - 60 Days)</span>
                        <div className="font-bold text-base text-[#B7791F] mt-1">
                          {formatINR(outstandingReport.aging?.["31-60"])}
                        </div>
                      </div>
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Late (61 - 90 Days)</span>
                        <div className="font-bold text-base text-[#B54747] mt-1">
                          {formatINR(outstandingReport.aging?.["61-90"])}
                        </div>
                      </div>
                      <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E7DED5]">
                        <span className="text-[#766B63]">Delinquent (90+ Days)</span>
                        <div className="font-bold text-base text-[#B54747] mt-1">
                          {formatINR(outstandingReport.aging?.["90+"])}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 9: STUDENT FEE STATEMENT LOOKUP                       */}
        {/* ========================================================= */}
        {!loading && activeTab === "statement" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-[#E7DED5] p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-base text-[#29231F]">Student Fee Statement of Account</h3>
                <p className="text-xs text-[#766B63]">Select any student to generate an official individual fee audit ledger.</p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={statementStudentId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setStatementStudentId(id);
                    loadStudentStatement(id);
                  }}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-[#E7DED5] bg-white text-[#29231F] min-w-[260px]"
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name} ({st.student_id}) — {st.class_name || "Enrolled"}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Statement
                </button>
              </div>
            </div>

            {statementLoading ? (
              <div className="py-12 flex justify-center items-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#6F4E37]" />
              </div>
            ) : studentStatement ? (
              <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-6 print:border-none print:shadow-none">
                {/* Statement Summary Header */}
                <div className="border-b border-[#E7DED5] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#29231F]">{studentStatement.student.name}</h2>
                    <p className="text-xs text-[#766B63] mt-0.5">
                      Admission #: <span className="font-mono text-[#4A3325]">{studentStatement.student.admission_number || "—"}</span> • Class: {studentStatement.student.class_name || "Unassigned"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#766B63]">Net Outstanding Balance:</span>
                    <div className="text-2xl font-black text-[#B7791F]">
                      {formatINR(studentStatement.summary.total_outstanding)}
                    </div>
                  </div>
                </div>

                {/* Statement Stat Boxes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                    <span className="text-[#766B63]">Total Billed</span>
                    <div className="font-bold text-sm text-[#29231F] mt-0.5">{formatINR(studentStatement.summary.total_billed)}</div>
                  </div>
                  <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                    <span className="text-[#766B63]">Total Paid</span>
                    <div className="font-bold text-sm text-[#387A54] mt-0.5">{formatINR(studentStatement.summary.total_paid)}</div>
                  </div>
                  <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                    <span className="text-[#766B63]">Concessions Granted</span>
                    <div className="font-bold text-sm text-[#4A3325] mt-0.5">{formatINR(studentStatement.summary.total_discount)}</div>
                  </div>
                  <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                    <span className="text-[#766B63]">Late Fees / Penalties</span>
                    <div className="font-bold text-sm text-[#B54747] mt-0.5">{formatINR(studentStatement.summary.total_late_fee)}</div>
                  </div>
                </div>

                {/* Itemized Invoices Table */}
                <div>
                  <h4 className="font-bold text-xs text-[#766B63] uppercase tracking-wider mb-2">Billed Invoices</h4>
                  <div className="overflow-x-auto border border-[#E7DED5] rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] font-semibold text-[#766B63]">
                        <tr>
                          <th className="p-3">Invoice #</th>
                          <th className="p-3">Title</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3 text-right">Amount</th>
                          <th className="p-3 text-right">Paid</th>
                          <th className="p-3 text-right">Due</th>
                          <th className="p-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {studentStatement.invoices.map((inv) => (
                          <tr key={inv.id}>
                            <td className="p-3 font-mono font-medium text-[#4A3325]">{inv.invoice_number}</td>
                            <td className="p-3 font-medium text-[#29231F]">{inv.title}</td>
                            <td className="p-3 text-[#766B63]">{inv.due_date}</td>
                            <td className="p-3 text-right">{formatINR(inv.total_amount)}</td>
                            <td className="p-3 text-right text-[#387A54]">{formatINR(inv.paid_amount)}</td>
                            <td className="p-3 text-right font-bold text-[#B7791F]">{formatINR(inv.due_amount)}</td>
                            <td className="p-3 text-center">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FAF8F5] border border-[#E7DED5]">
                                {inv.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Payments Table */}
                <div>
                  <h4 className="font-bold text-xs text-[#766B63] uppercase tracking-wider mb-2">Payment Receipts</h4>
                  <div className="overflow-x-auto border border-[#E7DED5] rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] font-semibold text-[#766B63]">
                        <tr>
                          <th className="p-3">Receipt #</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Mode</th>
                          <th className="p-3">UTR / Ref</th>
                          <th className="p-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {studentStatement.payments.map((pm) => (
                          <tr key={pm.id}>
                            <td className="p-3 font-mono font-bold text-[#6F4E37]">{pm.receipt_number}</td>
                            <td className="p-3 text-[#766B63]">{pm.payment_date}</td>
                            <td className="p-3">{pm.payment_method}</td>
                            <td className="p-3 font-mono text-[#766B63]">{pm.transaction_reference || "—"}</td>
                            <td className="p-3 text-right font-bold text-[#387A54]">+{formatINR(pm.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 10: PAYMENT GATEWAY & ONLINE CHECKOUT INTEGRATION     */}
        {/* ========================================================= */}
        {!loading && activeTab === "gateway" && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-white rounded-2xl border border-[#E7DED5] p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Razorpay Online Payment Gateway Integration</h3>
                  <p className="text-xs text-[#766B63]">Automated order generation, HMAC SHA-256 signature verification, and idempotent webhook listeners.</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[#29231F]">Backend Provider:</span>
                  <span className="px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold bg-[#E8DCCF] text-[#4A3325]">
                    Razorpay (Test Mode & Sandbox Safe)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[#29231F]">Order Generation Endpoint:</span>
                  <span className="font-mono text-[#6F4E37]">POST /api/v1/payments/gateway/order</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[#29231F]">Signature Verification Endpoint:</span>
                  <span className="font-mono text-[#6F4E37]">POST /api/v1/payments/gateway/verify</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[#29231F]">Webhook Listener Endpoint:</span>
                  <span className="font-mono text-[#6F4E37]">POST /api/v1/payments/gateway/webhook</span>
                </div>
              </div>

              <div className="border-t border-[#E7DED5] pt-4 space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#766B63]">Production Environment Configuration</h4>
                <p className="text-xs text-[#766B63]">
                  Configure these environment variables in your server environment (e.g. backend <code>.env</code> file):
                </p>
                <div className="p-3 bg-[#29231F] text-[#FAF8F5] font-mono text-xs rounded-xl overflow-x-auto space-y-1">
                  <div>RAZORPAY_KEY_ID="rzp_test_..."</div>
                  <div>RAZORPAY_KEY_SECRET="your_razorpay_secret"</div>
                  <div>RAZORPAY_WEBHOOK_SECRET="your_webhook_signing_secret"</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: SINGLE STUDENT INVOICE                             */}
        {/* ========================================================= */}
        {showIssueInvoiceModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Issue Student Fee Invoice</h3>
                  <p className="text-xs text-[#766B63]">Generate official billing invoice for tuition and academic facilities</p>
                </div>
                <button onClick={() => setShowIssueInvoiceModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSingleInvoice} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Select Enrolled Student *</label>
                  <select
                    value={invoiceForm.student_id}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, student_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    {students.map((stud) => (
                      <option key={stud.id} value={stud.id}>
                        {stud.full_name} ({stud.student_id}) — {stud.class_name || "Enrolled"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Invoice Title *</label>
                  <input
                    type="text"
                    required
                    value={invoiceForm.title}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={invoiceForm.due_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5] space-y-1.5 text-xs">
                  <div className="font-semibold text-[#766B63] uppercase">Included Fee Heads</div>
                  {invoiceForm.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="text-[#29231F]">{it.fee_head}</span>
                      <span className="font-semibold text-[#4A3325]">{formatINR(it.amount)}</span>
                    </div>
                  ))}
                  <div className="border-t border-[#E7DED5] pt-1.5 flex justify-between font-bold text-sm text-[#6F4E37]">
                    <span>Total Invoice:</span>
                    <span>{formatINR(invoiceForm.items.reduce((a, b) => a + b.amount, 0))}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowIssueInvoiceModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Issue Invoice
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: BULK INVOICE GENERATION                            */}
        {/* ========================================================= */}
        {showBulkInvoiceModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Bulk Invoice Generation</h3>
                  <p className="text-xs text-[#766B63]">Generate fee invoices in batch for entire classes or cohorts</p>
                </div>
                <button onClick={() => setShowBulkInvoiceModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleBulkInvoice} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Target Class</label>
                  <select
                    value={bulkInvoiceForm.class_id}
                    onChange={(e) => setBulkInvoiceForm({ ...bulkInvoiceForm, class_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    <option value={0}>All Classes (School-wide)</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Fee Structure Template (Optional)</label>
                  <select
                    value={bulkInvoiceForm.fee_structure_id}
                    onChange={(e) => setBulkInvoiceForm({ ...bulkInvoiceForm, fee_structure_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    <option value={0}>Use Student's Assigned Fee Structure</option>
                    {structures.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({formatINR(st.total_amount)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Invoice Title *</label>
                  <input
                    type="text"
                    required
                    value={bulkInvoiceForm.title}
                    onChange={(e) => setBulkInvoiceForm({ ...bulkInvoiceForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={bulkInvoiceForm.due_date}
                    onChange={(e) => setBulkInvoiceForm({ ...bulkInvoiceForm, due_date: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowBulkInvoiceModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Generate Invoices
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: RECORD FEE PAYMENT                                 */}
        {/* ========================================================= */}
        {showRecordPaymentModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Fee Collection Counter</h3>
                  <p className="text-xs text-[#766B63]">Record authenticated student fee installment</p>
                </div>
                <button onClick={() => setShowRecordPaymentModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#766B63]">Invoice:</span>
                    <span className="font-mono font-bold text-[#4A3325]">{selectedInvoice.invoice_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#766B63]">Student:</span>
                    <span className="font-semibold text-[#29231F]">{selectedInvoice.student_name}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E7DED5] pt-1 font-semibold">
                    <span className="text-[#B7791F]">Current Due Balance:</span>
                    <span className="text-[#B7791F] text-sm">{formatINR(selectedInvoice.due_amount)}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Amount to Collect (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={selectedInvoice.due_amount}
                    value={paymentForm.amount_paid}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] font-semibold text-[#29231F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Payment Method *</label>
                  <select
                    value={paymentForm.payment_mode}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_mode: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    <option value="UPI">UPI (Google Pay / PhonePe / BHIM)</option>
                    <option value="Bank Transfer">Bank Transfer / NEFT / IMPS</option>
                    <option value="Cash">Cash (Counter Deposit)</option>
                    <option value="Card">Card (POS Terminal)</option>
                    <option value="Cheque">Cheque / Demand Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Transaction Ref / UTR / Cheque #</label>
                  <input
                    type="text"
                    value={paymentForm.transaction_reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] font-mono"
                    placeholder="e.g. UTR-98217312"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Remarks</label>
                  <input
                    type="text"
                    value={paymentForm.remarks}
                    onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowRecordPaymentModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Confirm & Issue Receipt
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: CREATE FEE CATEGORY                                */}
        {/* ========================================================= */}
        {showCreateCategoryModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Create Fee Category</h3>
                  <p className="text-xs text-[#766B63]">Define institutional fee head</p>
                </div>
                <button onClick={() => setShowCreateCategoryModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                    placeholder="e.g. Laboratory Fee"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={categoryForm.code}
                    onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] font-mono uppercase"
                    placeholder="e.g. LAB"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                    placeholder="Description of the fee head"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCreateCategoryModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: CREATE FEE STRUCTURE                               */}
        {/* ========================================================= */}
        {showCreateStructureModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Configure Fee Structure</h3>
                  <p className="text-xs text-[#766B63]">Define standard composite tariff schedule for classes</p>
                </div>
                <button onClick={() => setShowCreateStructureModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateStructure} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Structure Name *</label>
                  <input
                    type="text"
                    required
                    value={structureForm.name}
                    onChange={(e) => setStructureForm({ ...structureForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">Code Identifier *</label>
                    <input
                      type="text"
                      required
                      value={structureForm.code}
                      onChange={(e) => setStructureForm({ ...structureForm, code: e.target.value })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] font-mono text-xs uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">Billing Frequency *</label>
                    <select
                      value={structureForm.frequency}
                      onChange={(e) => setStructureForm({ ...structureForm, frequency: e.target.value })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                    >
                      <option value="One-time">One-time</option>
                      <option value="Monthly">Monthly</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Half-yearly">Half-yearly</option>
                      <option value="Annual">Annual</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Target Class</label>
                  <select
                    value={structureForm.class_id}
                    onChange={(e) => setStructureForm({ ...structureForm, class_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    <option value={0}>All Classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5] space-y-1.5 text-xs">
                  <div className="font-semibold text-[#766B63] uppercase">Included Heads</div>
                  {structureForm.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="text-[#29231F]">
                        {it.name} {it.is_optional && "(Opt)"}
                      </span>
                      <span className="font-semibold text-[#4A3325]">{formatINR(it.amount)}</span>
                    </div>
                  ))}
                  <div className="border-t border-[#E7DED5] pt-1.5 flex justify-between font-bold text-sm text-[#6F4E37]">
                    <span>Total Tariff:</span>
                    <span>{formatINR(structureForm.items.reduce((a, b) => a + b.amount, 0))}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCreateStructureModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Structure
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: ASSIGN FEE TO STUDENT                              */}
        {/* ========================================================= */}
        {showAssignFeeModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Assign Student Fee Structure</h3>
                  <p className="text-xs text-[#766B63]">Bind student to a configured fee schedule</p>
                </div>
                <button onClick={() => setShowAssignFeeModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAssignFee} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Select Student *</label>
                  <select
                    value={singleAssignForm.student_id}
                    onChange={(e) => setSingleAssignForm({ ...singleAssignForm, student_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.full_name} ({st.student_id}) — {st.class_name || "Enrolled"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Select Fee Structure *</label>
                  <select
                    value={singleAssignForm.fee_structure_id}
                    onChange={(e) => setSingleAssignForm({ ...singleAssignForm, fee_structure_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    {structures.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({formatINR(st.total_amount)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowAssignFeeModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Assign Fee
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: BULK CLASS ASSIGNMENT                              */}
        {/* ========================================================= */}
        {showBulkAssignModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Bulk Class Fee Assignment</h3>
                  <p className="text-xs text-[#766B63]">Assign fee structure to all enrolled students in a cohort</p>
                </div>
                <button onClick={() => setShowBulkAssignModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleBulkAssign} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Target Class</label>
                  <select
                    value={bulkAssignForm.class_id}
                    onChange={(e) => setBulkAssignForm({ ...bulkAssignForm, class_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    <option value={0}>All Classes</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Fee Structure Template *</label>
                  <select
                    value={bulkAssignForm.fee_structure_id}
                    onChange={(e) => setBulkAssignForm({ ...bulkAssignForm, fee_structure_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    {structures.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({formatINR(st.total_amount)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="excludeWithdrawn"
                    checked={bulkAssignForm.exclude_withdrawn}
                    onChange={(e) => setBulkAssignForm({ ...bulkAssignForm, exclude_withdrawn: e.target.checked })}
                    className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]"
                  />
                  <label htmlFor="excludeWithdrawn" className="text-xs text-[#29231F]">
                    Exclude inactive or withdrawn students
                  </label>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowBulkAssignModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Bulk Assign
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: GRANT SCHOLARSHIP                                  */}
        {/* ========================================================= */}
        {showScholarshipModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Grant Scholarship / Concession</h3>
                  <p className="text-xs text-[#766B63]">Initiate concession request for administrative approval</p>
                </div>
                <button onClick={() => setShowScholarshipModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateScholarship} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Student *</label>
                  <select
                    value={scholarshipForm.student_id}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, student_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.full_name} ({st.student_id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Scholarship Title *</label>
                  <input
                    type="text"
                    required
                    value={scholarshipForm.name}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">Concession Type *</label>
                    <select
                      value={scholarshipForm.discount_type}
                      onChange={(e) => setScholarshipForm({ ...scholarshipForm, discount_type: e.target.value })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                    >
                      <option value="Percentage">Percentage (%)</option>
                      <option value="Fixed Amount">Fixed Amount (₹)</option>
                      <option value="Full Waiver">Full Waiver</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">Value *</label>
                    <input
                      type="number"
                      required
                      value={scholarshipForm.discount_value}
                      onChange={(e) => setScholarshipForm({ ...scholarshipForm, discount_value: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Reason / Notes</label>
                  <input
                    type="text"
                    value={scholarshipForm.reason}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, reason: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowScholarshipModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit for Approval
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: INITIATE REFUND REQUEST                            */}
        {/* ========================================================= */}
        {showRefundModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Initiate Refund Request</h3>
                  <p className="text-xs text-[#766B63]">Audited fee reversal against a verified receipt</p>
                </div>
                <button onClick={() => setShowRefundModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateRefund} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Select Confirmed Receipt *</label>
                  <select
                    value={refundForm.payment_id}
                    onChange={(e) => {
                      const pid = Number(e.target.value);
                      const rec = receipts.find((r) => r.id === pid);
                      setRefundForm({
                        ...refundForm,
                        payment_id: pid,
                        student_id: rec?.student_id || 0,
                        invoice_id: rec?.invoice_id || 0,
                        amount: rec?.amount || 0,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] bg-white text-[#29231F]"
                  >
                    {receipts.map((rc) => (
                      <option key={rc.id} value={rc.id}>
                        {rc.receipt_number} — {rc.student_name} ({formatINR(rc.amount)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Refund Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={refundForm.amount}
                    onChange={(e) => setRefundForm({ ...refundForm, amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5] font-semibold text-[#B54747]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Reason for Refund *</label>
                  <textarea
                    required
                    rows={2}
                    value={refundForm.reason}
                    onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowRefundModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: ASSESS LATE FEE                                    */}
        {/* ========================================================= */}
        {showLateFeeModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Assess Late Fee Surcharge</h3>
                  <p className="text-xs text-[#766B63]">Charge overdue penalty on invoice {selectedInvoice.invoice_number}</p>
                </div>
                <button onClick={() => setShowLateFeeModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAssessLateFee} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Fixed Surcharge Amount (₹)</label>
                  <input
                    type="number"
                    value={lateFeeForm.amount}
                    onChange={(e) => setLateFeeForm({ ...lateFeeForm, amount: Number(e.target.value), percentage: 0 })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Audit Justification</label>
                  <input
                    type="text"
                    value={lateFeeForm.reason}
                    onChange={(e) => setLateFeeForm({ ...lateFeeForm, reason: e.target.value })}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowLateFeeModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#B7791F] text-white hover:bg-[#8e5e18] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Assess Surcharge
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: CANCEL INVOICE                                     */}
        {/* ========================================================= */}
        {showCancelInvoiceModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#B54747]">Cancel Invoice</h3>
                  <p className="text-xs text-[#766B63]">Void financial instrument with audit log</p>
                </div>
                <button onClick={() => setShowCancelInvoiceModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCancelInvoice} className="p-6 space-y-4">
                <p className="text-xs text-[#766B63]">
                  Are you sure you want to void invoice <span className="font-mono font-bold text-[#29231F]">{selectedInvoice.invoice_number}</span>? This document will be cancelled and cannot receive payments.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">Reason for Voiding *</label>
                  <textarea
                    required
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#E7DED5]"
                    placeholder="e.g. Student transferred / Billing duplication correction"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowCancelInvoiceModal(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-[#766B63]"
                  >
                    Abort
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#B54747] text-white hover:bg-[#8e3737] disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Confirm Cancellation
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: INVOICE BREAKDOWN DRAWER                           */}
        {/* ========================================================= */}
        {showInvoiceDetailModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-[#4A3325]">{selectedInvoice.invoice_number}</span>
                  <h3 className="font-bold text-base text-[#29231F]">{selectedInvoice.title}</h3>
                </div>
                <button onClick={() => setShowInvoiceDetailModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5]">
                  <div>
                    <span className="text-[#766B63]">Student:</span>
                    <div className="font-semibold text-[#29231F]">{selectedInvoice.student_name}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Status:</span>
                    <div className="font-bold text-[#6F4E37]">{selectedInvoice.status}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Issue Date:</span>
                    <div className="text-[#29231F]">{selectedInvoice.issue_date}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Due Date:</span>
                    <div className="text-[#29231F]">{selectedInvoice.due_date}</div>
                  </div>
                </div>

                <div>
                  <div className="font-bold text-[#766B63] uppercase tracking-wider mb-2">Itemized Fee Breakdown</div>
                  <div className="border border-[#E7DED5] rounded-xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-[#FAF8F5] border-b border-[#E7DED5] text-[#766B63]">
                        <tr>
                          <th className="p-2.5">Head</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7DED5]">
                        {selectedInvoice.items?.map((it, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-medium text-[#29231F]">{it.fee_head}</td>
                            <td className="p-2.5 text-[#766B63]">{it.category}</td>
                            <td className="p-2.5 text-right font-semibold text-[#4A3325]">{formatINR(it.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#E7DED5] text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#766B63]">Subtotal:</span>
                    <span>{formatINR(selectedInvoice.subtotal)}</span>
                  </div>
                  {Number(selectedInvoice.discount_amount) > 0 && (
                    <div className="flex justify-between text-[#387A54]">
                      <span>Discount Concession:</span>
                      <span>-{formatINR(selectedInvoice.discount_amount)}</span>
                    </div>
                  )}
                  {Number(selectedInvoice.late_fee) > 0 && (
                    <div className="flex justify-between text-[#B54747]">
                      <span>Late Fee Surcharge:</span>
                      <span>+{formatINR(selectedInvoice.late_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm text-[#29231F] pt-1 border-t border-[#E7DED5]">
                    <span>Total Invoiced:</span>
                    <span>{formatINR(selectedInvoice.total_amount)}</span>
                  </div>
                  <div className="flex justify-between text-[#387A54] font-semibold">
                    <span>Paid to Date:</span>
                    <span>{formatINR(selectedInvoice.paid_amount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-[#B7791F]">
                    <span>Balance Due:</span>
                    <span>{formatINR(selectedInvoice.due_amount)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* MODAL: OFFICIAL PRINTABLE RECEIPT                         */}
        {/* ========================================================= */}
        {showReceiptModal && (selectedReceipt || receiptDetail) && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-3 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between no-print">
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-[#6F4E37]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#4A3325]">
                    Official Fee Payment Receipt
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Receipt
                  </button>
                  <button onClick={() => setShowReceiptModal(false)} className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Receipt Canvas */}
              <div className="p-8 bg-white print:p-0 space-y-6">
                <div className="text-center border-b-2 border-[#4A3325] pb-5">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-xl shadow-xs mb-2">
                    <GraduationCap className="w-7 h-7 text-[#FAF8F5]" />
                  </div>
                  <h2 className="text-xl font-black text-[#29231F] tracking-tight uppercase">
                    {receiptDetail?.school_name || "Delhi Public International School"}
                  </h2>
                  <p className="text-xs text-[#766B63] font-medium mt-0.5">
                    CBSE Affiliated Institution • Sector 14, Dwarka, New Delhi - 110078
                  </p>
                  <div className="inline-block mt-3 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-[#E8DCCF] text-[#4A3325]">
                    Official Fee Payment Receipt
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs bg-[#FAF8F5] p-4 rounded-xl border border-[#E7DED5]">
                  <div>
                    <span className="text-[#766B63]">Receipt Number:</span>
                    <div className="font-mono font-bold text-sm text-[#6F4E37] mt-0.5">
                      {receiptDetail?.receipt_number || selectedReceipt?.receipt_number}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Payment Date:</span>
                    <div className="font-semibold text-[#29231F] mt-0.5">
                      {receiptDetail?.receipt_date || selectedReceipt?.payment_date}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Student Full Name:</span>
                    <div className="font-bold text-sm text-[#29231F] mt-0.5">
                      {receiptDetail?.student_name || selectedReceipt?.student_name}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Payment Instrument:</span>
                    <div className="font-semibold text-[#29231F] mt-0.5 flex items-center gap-1.5">
                      {getPaymentModeIcon(receiptDetail?.payment_method || selectedReceipt?.payment_method || "UPI")}
                      <span>{receiptDetail?.payment_method || selectedReceipt?.payment_method}</span>
                    </div>
                  </div>
                  {(receiptDetail?.transaction_reference || selectedReceipt?.transaction_reference) && (
                    <div className="col-span-2">
                      <span className="text-[#766B63]">Transaction Reference / UTR:</span>
                      <div className="font-mono text-xs font-semibold text-[#29231F] mt-0.5">
                        {receiptDetail?.transaction_reference || selectedReceipt?.transaction_reference}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#387A54]/10 border border-[#387A54]/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#387A54]">
                      Amount Received with Thanks
                    </span>
                    <div className="text-2xl font-black text-[#387A54] mt-0.5">
                      {formatINR(receiptDetail?.total_amount || selectedReceipt?.amount)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs px-3 py-1 rounded-full font-bold bg-[#387A54] text-white">
                      OFFICIALLY CLEARED
                    </span>
                  </div>
                </div>

                <div className="pt-6 border-t border-[#E7DED5] flex items-end justify-between text-xs">
                  <div>
                    <span className="text-[#766B63]">Cashier / Received By:</span>
                    <div className="font-semibold text-[#29231F] mt-0.5">
                      {receiptDetail?.cashier_name || selectedReceipt?.collected_by_name || "Bursar & Accounts Officer"}
                    </div>
                    <p className="text-[10px] text-[#766B63] mt-1">This is a system-generated authenticated receipt.</p>
                  </div>
                  <div className="text-center">
                    <div className="w-24 border-b border-[#4A3325] mb-1"></div>
                    <span className="text-[11px] font-bold text-[#4A3325] uppercase tracking-wider">
                      Authorized Signatory
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
