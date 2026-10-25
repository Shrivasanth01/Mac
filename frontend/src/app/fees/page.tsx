"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  api,
  ClassItem,
  StudentItem,
  AcademicYearData,
  FeeStructureItemMaster,
  InvoiceItemRecord,
  PaymentItemRecord,
  ExpenseItemRecord,
  FinancialSummaryData,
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
} from "lucide-react";

export default function FeesManagementPage() {
  const [activeTab, setActiveTab] = useState<"invoices" | "structures" | "receipts" | "accounting">("invoices");

  // Data states
  const [summary, setSummary] = useState<FinancialSummaryData | null>(null);
  const [invoices, setInvoices] = useState<InvoiceItemRecord[]>([]);
  const [structures, setStructures] = useState<FeeStructureItemMaster[]>([]);
  const [receipts, setReceipts] = useState<PaymentItemRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItemRecord[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>("all");

  // Modals
  const [showIssueInvoiceModal, setShowIssueInvoiceModal] = useState(false);
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState(false);
  const [showCreateStructureModal, setShowCreateStructureModal] = useState(false);
  const [showRecordExpenseModal, setShowRecordExpenseModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Active selections
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItemRecord | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentItemRecord | null>(null);

  // Form states
  const [paymentForm, setPaymentForm] = useState({
    amount_paid: 0,
    payment_mode: "UPI",
    transaction_reference: "",
    remarks: "Term Fee Payment",
  });

  const [invoiceForm, setInvoiceForm] = useState({
    student_id: 0,
    academic_year_id: 1,
    title: "Term 1 Composite School Fee (2026-27)",
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    discount_amount: 0,
    late_fee: 0,
    items: [
      { fee_head: "Tuition Fee", category: "Tuition", amount: 20000 },
      { fee_head: "STEM Laboratory Consumables", category: "Laboratory", amount: 6000 },
      { fee_head: "Library & Digital Resources", category: "Library", amount: 2000 },
      { fee_head: "Examination & Assessment", category: "Examination", amount: 4000 },
      { fee_head: "Co-Curricular & Sports", category: "Activities", amount: 3000 },
    ],
  });

  const [structureForm, setStructureForm] = useState({
    name: "Middle School Standard Composite Fee",
    code: "FEE-MID-2026",
    class_id: 0,
    frequency: "Term",
    academic_year_id: 1,
    items: [
      { name: "Tuition Fee", category: "Tuition", amount: 18000, is_optional: false },
      { name: "Digital Learning & Computer Lab", category: "Laboratory", amount: 5000, is_optional: false },
      { name: "Library & Periodicals", category: "Library", amount: 2000, is_optional: false },
      { name: "Term Examinations", category: "Examination", amount: 3000, is_optional: false },
      { name: "Physical Education & Sports", category: "Activities", amount: 2000, is_optional: false },
    ],
  });

  const [expenseForm, setExpenseForm] = useState({
    title: "High-Speed Campus Fiber Lease Renewal",
    category: "IT & Software",
    amount: 14500,
    expense_date: new Date().toISOString().split("T")[0],
    payment_mode: "Net Banking",
    payee_name: "Tata Tele Business Services Ltd.",
    invoice_bill_number: "TTBS-INV-8491",
    remarks: "Campus-wide Gigabit Optical Link for Term 1",
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Load all finance data
  const loadFinanceData = async () => {
    try {
      setLoading(true);
      const [sumRes, invRes, structRes, recRes, expRes, classRes, studRes, yearRes] = await Promise.all([
        api.getFinancialSummary().catch(() => null),
        api.getInvoices().catch(() => []),
        api.getFeeStructures().catch(() => []),
        api.getReceipts().catch(() => []),
        api.getExpenses().catch(() => []),
        api.getClasses().catch(() => []),
        api.getStudents().catch(() => []),
        api.getAcademicYears().catch(() => []),
      ]);

      if (sumRes) setSummary(sumRes);
      setInvoices(invRes || []);
      setStructures(structRes || []);
      setReceipts(recRes || []);
      setExpenses(expRes || []);
      setClasses(classRes || []);
      setStudents(studRes || []);
      setAcademicYears(yearRes || []);

      if (studRes && studRes.length > 0 && invoiceForm.student_id === 0) {
        setInvoiceForm((prev) => ({ ...prev, student_id: studRes[0].id }));
      }
      if (classRes && classRes.length > 0 && structureForm.class_id === 0) {
        setStructureForm((prev) => ({ ...prev, class_id: classRes[0].id }));
      }
    } catch (err: any) {
      console.error("Failed to load finance data:", err);
      setFeedback({ type: "error", message: err.message || "Failed to load financial data." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinanceData();
  }, []);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchStatus = invoiceStatusFilter === "all" || inv.status.toLowerCase() === invoiceStatusFilter.toLowerCase();
      const matchSearch =
        !searchQuery ||
        inv.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.student_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.admission_number && inv.admission_number.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchStatus && matchSearch;
    });
  }, [invoices, invoiceStatusFilter, searchQuery]);

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      return expenseCategoryFilter === "all" || exp.category.toLowerCase() === expenseCategoryFilter.toLowerCase();
    });
  }, [expenses, expenseCategoryFilter]);

  // Open Record Payment modal
  const handleOpenPaymentModal = (invoice: InvoiceItemRecord) => {
    setSelectedInvoice(invoice);
    setPaymentForm({
      amount_paid: invoice.due_amount,
      payment_mode: "UPI",
      transaction_reference: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      remarks: `Payment against ${invoice.invoice_number}`,
    });
    setShowRecordPaymentModal(true);
  };

  // Submit Payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    if (paymentForm.amount_paid <= 0) {
      setFeedback({ type: "error", message: "Amount paid must be greater than zero." });
      return;
    }
    if (paymentForm.amount_paid > selectedInvoice.due_amount) {
      setFeedback({ type: "error", message: `Amount exceeds outstanding balance (₹${selectedInvoice.due_amount.toLocaleString()}).` });
      return;
    }

    try {
      setActionLoading(true);
      const res = await api.recordPayment({
        invoice_id: selectedInvoice.id,
        amount: Number(paymentForm.amount_paid),
        payment_method: paymentForm.payment_mode,
        transaction_reference: paymentForm.transaction_reference,
        notes: paymentForm.remarks,
      });

      setShowRecordPaymentModal(false);
      setSelectedReceipt(res);
      setShowReceiptModal(true);
      setFeedback({ type: "success", message: `Payment of ₹${(res.amount ?? res.amount_paid ?? 0).toLocaleString()} recorded successfully! Receipt ${res.receipt_number} generated.` });
      await loadFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to record payment." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Issue Invoice
  const handleIssueInvoice = async (e: React.FormEvent) => {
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
        items: invoiceForm.items,
      });

      setShowIssueInvoiceModal(false);
      setFeedback({ type: "success", message: "Student fee invoice generated successfully!" });
      await loadFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to issue invoice." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Fee Structure
  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await api.createFeeStructure({
        name: structureForm.name,
        code: structureForm.code,
        class_id: structureForm.class_id ? Number(structureForm.class_id) : undefined,
        frequency: structureForm.frequency,
        academic_year_id: Number(structureForm.academic_year_id) || 1,
        items: structureForm.items,
      });

      setShowCreateStructureModal(false);
      setFeedback({ type: "success", message: "Fee structure configured and saved!" });
      await loadFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to create fee structure." });
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Expense Voucher
  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (expenseForm.amount <= 0) {
      setFeedback({ type: "error", message: "Expense amount must be greater than zero." });
      return;
    }

    try {
      setActionLoading(true);
      const res = await api.recordExpense({
        title: expenseForm.title,
        category: expenseForm.category,
        amount: Number(expenseForm.amount),
        expense_date: expenseForm.expense_date,
        payment_method: expenseForm.payment_mode,
        vendor_name: expenseForm.payee_name,
        notes: expenseForm.remarks,
      });

      setShowRecordExpenseModal(false);
      setFeedback({ type: "success", message: `Operational expense recorded under voucher ${res.voucher_number}!` });
      await loadFinanceData();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Failed to record expense voucher." });
    } finally {
      setActionLoading(false);
    }
  };

  // Helper formatting Indian currency
  const formatINR = (val: number | undefined | null) => {
    if (val === undefined || val === null) return "₹0";
    return "₹" + val.toLocaleString("en-IN");
  };

  // Helper for Payment Mode icon
  const getPaymentModeIcon = (mode: string) => {
    switch (mode) {
      case "UPI":
        return <Smartphone className="w-4 h-4 text-[#6F4E37]" />;
      case "Net Banking":
        return <Landmark className="w-4 h-4 text-[#567A9B]" />;
      case "Card":
        return <CreditCard className="w-4 h-4 text-[#B08968]" />;
      default:
        return <Banknote className="w-4 h-4 text-[#387A54]" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#E7DED5] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                Finance & Bursar ERP
              </span>
              <span className="text-xs text-[#766B63]">• Fiscal Year 2026-27</span>
            </div>
            <h1 className="text-2xl font-bold text-[#29231F] tracking-tight mt-1">
              Fee Management & Institutional Finance
            </h1>
            <p className="text-sm text-[#766B63] mt-0.5">
              Comprehensive student fee invoicing, real-time UPI/Net Banking collection, official receipts, and double-entry operational expense vouchers.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowIssueInvoiceModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors shadow-sm"
            >
              <FileText className="w-4 h-4 text-[#6F4E37]" />
              Issue Invoice
            </button>
            <button
              onClick={() => setShowRecordExpenseModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors shadow-sm"
            >
              <Briefcase className="w-4 h-4 text-[#6F4E37]" />
              Record Expense
            </button>
            <button
              onClick={() => setShowCreateStructureModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 text-[#FAF8F5]" />
              New Fee Structure
            </button>
          </div>
        </div>

        {/* Global Alert Notification */}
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

        {/* Executive Financial Metrics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Total Billed */}
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#B08968] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">Total Billed</span>
              <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] flex items-center justify-center text-[#6F4E37]">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-xl font-bold text-[#29231F]">
              {formatINR(summary?.total_billed)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-[#766B63]">
              <span>Invoiced to active students</span>
            </div>
          </div>

          {/* Total Collected */}
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#387A54] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#387A54] uppercase tracking-wider">Collected</span>
              <div className="w-8 h-8 rounded-lg bg-[#387A54]/10 flex items-center justify-center text-[#387A54]">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-xl font-bold text-[#387A54]">
              {formatINR(summary?.total_collected)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-[#387A54] font-medium">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Realized in Bank</span>
            </div>
          </div>

          {/* Outstanding Due */}
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#B7791F] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#B7791F] uppercase tracking-wider">Outstanding</span>
              <div className="w-8 h-8 rounded-lg bg-[#B7791F]/10 flex items-center justify-center text-[#B7791F]">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-xl font-bold text-[#B7791F]">
              {formatINR(summary?.total_outstanding)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-[#766B63]">
              <span>Pending collection</span>
            </div>
          </div>

          {/* Collection Rate */}
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#6F4E37] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">Collection Rate</span>
              <div className="w-8 h-8 rounded-lg bg-[#E8DCCF] flex items-center justify-center text-[#4A3325]">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-xl font-bold text-[#4A3325]">
              {summary ? `${summary.collection_rate_percentage}%` : "0%"}
            </div>
            <div className="mt-1 w-full bg-[#FAF8F5] rounded-full h-1.5 overflow-hidden border border-[#E7DED5]">
              <div
                className="bg-[#6F4E37] h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(summary?.collection_rate_percentage || 0, 100)}%` }}
              />
            </div>
          </div>

          {/* Operational Expenses */}
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#B54747] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#B54747] uppercase tracking-wider">Expenses</span>
              <div className="w-8 h-8 rounded-lg bg-[#B54747]/10 flex items-center justify-center text-[#B54747]">
                <ArrowDownRight className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-xl font-bold text-[#B54747]">
              {formatINR(summary?.total_expenses)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-[#766B63]">
              <span>Campus & Admin ops</span>
            </div>
          </div>

          {/* Net Operating Balance */}
          <div className="bg-white rounded-xl p-4 border border-[#E7DED5] shadow-xs hover:border-[#4A3325] transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">Net Surplus/Deficit</span>
              <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] flex items-center justify-center text-[#4A3325]">
                <Landmark className="w-4 h-4" />
              </div>
            </div>
            <div
              className={`mt-2 text-xl font-bold ${
                (summary?.net_operating_balance || 0) >= 0 ? "text-[#387A54]" : "text-[#B54747]"
              }`}
            >
              {formatINR(summary?.net_operating_balance)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-[#766B63]">
              <span>Collected vs Expenses</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-[#E7DED5] flex items-center justify-between overflow-x-auto">
          <div className="flex space-x-1 sm:space-x-4">
            <button
              onClick={() => setActiveTab("invoices")}
              className={`pb-3 px-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                activeTab === "invoices"
                  ? "border-[#6F4E37] text-[#6F4E37]"
                  : "border-transparent text-[#766B63] hover:text-[#29231F]"
              }`}
            >
              <Receipt className="w-4 h-4" />
              Student Invoices & Dues Ledger
              <span className="px-2 py-0.5 rounded-full text-xs bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                {invoices.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("structures")}
              className={`pb-3 px-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                activeTab === "structures"
                  ? "border-[#6F4E37] text-[#6F4E37]"
                  : "border-transparent text-[#766B63] hover:text-[#29231F]"
              }`}
            >
              <Building className="w-4 h-4" />
              Fee Structures Master
              <span className="px-2 py-0.5 rounded-full text-xs bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                {structures.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("receipts")}
              className={`pb-3 px-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                activeTab === "receipts"
                  ? "border-[#6F4E37] text-[#6F4E37]"
                  : "border-transparent text-[#766B63] hover:text-[#29231F]"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Official Payment Receipts
              <span className="px-2 py-0.5 rounded-full text-xs bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                {receipts.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("accounting")}
              className={`pb-3 px-3 text-sm font-semibold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
                activeTab === "accounting"
                  ? "border-[#6F4E37] text-[#6F4E37]"
                  : "border-transparent text-[#766B63] hover:text-[#29231F]"
              }`}
            >
              <Briefcase className="w-4 h-4" />
              Accounting & Expense Vouchers
              <span className="px-2 py-0.5 rounded-full text-xs bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                {expenses.length}
              </span>
            </button>
          </div>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#6F4E37] animate-spin" />
            <p className="text-sm text-[#766B63]">Loading financial data from persistent database...</p>
          </div>
        )}

        {/* TAB 1: STUDENT INVOICES LEDGER */}
        {!loading && activeTab === "invoices" && (
          <div className="space-y-4">
            {/* Filter Toolbar */}
            <div className="bg-white p-4 rounded-xl border border-[#E7DED5] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#766B63]" />
                <input
                  type="text"
                  placeholder="Search student name, roll number, or invoice #..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-[#E7DED5] bg-[#FAF8F5] text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                />
              </div>

              {/* Status Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#766B63] uppercase tracking-wider mr-1">Status:</span>
                {["all", "unpaid", "partially paid", "paid"].map((status) => (
                  <button
                    key={status}
                    onClick={() => setInvoiceStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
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

            {/* Invoices Table */}
            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class & Section</th>
                      <th className="py-3 px-4">Fee Head / Term</th>
                      <th className="py-3 px-4 text-right">Total Billed</th>
                      <th className="py-3 px-4 text-right">Paid</th>
                      <th className="py-3 px-4 text-right">Balance Due</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {filteredInvoices.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-[#766B63]">
                          No student fee invoices match your search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredInvoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-medium text-[#4A3325]">
                            {inv.invoice_number}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#29231F]">{inv.student_name}</div>
                            <div className="text-xs text-[#766B63]">{inv.student_code}</div>
                          </td>
                          <td className="py-3.5 px-4 text-[#766B63]">
                            {inv.class_name ? `${inv.class_name} - ${inv.section_name || "A"}` : "Unallocated"}
                          </td>
                          <td className="py-3.5 px-4 text-[#29231F] font-medium max-w-xs truncate">
                            {inv.title}
                          </td>
                          <td className="py-3.5 px-4 text-right font-medium text-[#29231F]">
                            {formatINR(inv.total_amount)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-medium text-[#387A54]">
                            {formatINR(inv.paid_amount)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-[#B7791F]">
                            {formatINR(inv.due_amount)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                inv.status === "Paid"
                                  ? "bg-[#387A54]/10 text-[#387A54] border border-[#387A54]/20"
                                  : inv.status === "Partially Paid"
                                  ? "bg-[#B7791F]/10 text-[#B7791F] border border-[#B7791F]/20"
                                  : "bg-[#B54747]/10 text-[#B54747] border border-[#B54747]/20"
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#766B63]">
                            {inv.due_date}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {inv.status !== "Paid" ? (
                              <button
                                onClick={() => handleOpenPaymentModal(inv)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-xs"
                              >
                                <DollarSign className="w-3.5 h-3.5 text-[#FAF8F5]" />
                                Collect Fee
                              </button>
                            ) : (
                              <span className="text-xs text-[#387A54] font-medium flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Cleared
                              </span>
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

        {/* TAB 2: FEE STRUCTURES MASTER */}
        {!loading && activeTab === "structures" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#29231F]">Configured Institutional Fee Structures</h2>
                <p className="text-xs text-[#766B63]">Class-level fee compositions, installments, and academic year tariffs.</p>
              </div>
              <button
                onClick={() => setShowCreateStructureModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Fee Structure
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
                        <h3 className="font-bold text-[#29231F] mt-2 text-base leading-snug">{struct.name}</h3>
                        <p className="text-xs text-[#766B63] mt-0.5">
                          Applies to: <span className="font-semibold text-[#4A3325]">{struct.class_name || "All Grades"}</span>
                        </p>
                      </div>
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-[#E8DCCF] text-[#4A3325]">
                        {struct.frequency}
                      </span>
                    </div>

                    {/* Breakdown List */}
                    <div className="mt-4 pt-3 border-t border-[#E7DED5] space-y-2">
                      <div className="text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                        Component Breakdown ({struct.items.length} Heads)
                      </div>
                      {struct.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1">
                          <span className="text-[#29231F]">{item.name}</span>
                          <span className="font-semibold text-[#4A3325]">{formatINR(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Total Header */}
                  <div className="mt-5 pt-3 border-t border-[#E7DED5] flex items-center justify-between">
                    <span className="text-xs text-[#766B63] font-semibold uppercase">Total Composite Tariff</span>
                    <span className="text-lg font-bold text-[#6F4E37]">{formatINR(struct.total_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: OFFICIAL PAYMENT RECEIPTS */}
        {!loading && activeTab === "receipts" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#29231F]">Official Payment Receipts Registry</h2>
                <p className="text-xs text-[#766B63]">Cryptographically verifiable fee collection receipts with cashier digital stamps.</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Receipt #</th>
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4 text-right">Amount Paid</th>
                      <th className="py-3 px-4">Payment Mode</th>
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Cashier</th>
                      <th className="py-3 px-4 text-center">Print / View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {receipts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-[#766B63]">
                          No fee payments have been recorded yet.
                        </td>
                      </tr>
                    ) : (
                      receipts.map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#6F4E37]">
                            {rec.receipt_number}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#766B63]">
                            {rec.invoice_number}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#29231F]">{rec.student_name}</div>
                            <div className="text-xs text-[#766B63]">{rec.student_code}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-[#387A54]">
                            {formatINR(rec.amount ?? rec.amount_paid)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5]">
                              {getPaymentModeIcon(rec.payment_method || rec.payment_mode || "Cash")}
                              {rec.payment_method || rec.payment_mode || "Cash"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#766B63]">
                            {new Date(rec.payment_date).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#29231F]">
                            {rec.collected_by_name || rec.cashier_name || "Bursar Officer"}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => {
                                setSelectedReceipt(rec);
                                setShowReceiptModal(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF8F5] text-[#4A3325] border border-[#E7DED5] hover:bg-[#E8DCCF]/50 transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5 text-[#6F4E37]" />
                              Receipt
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

        {/* TAB 4: ACCOUNTING & EXPENSE VOUCHERS */}
        {!loading && activeTab === "accounting" && (
          <div className="space-y-6">
            {/* Header & Filter */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#29231F]">Operational Expense Vouchers Ledger</h2>
                <p className="text-xs text-[#766B63]">Institutional disbursements, vendor payments, maintenance, and utility vouchers.</p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={expenseCategoryFilter}
                  onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7DED5] bg-white text-[#29231F] focus:outline-none focus:border-[#6F4E37]"
                >
                  <option value="all">All Categories</option>
                  <option value="Laboratory">Laboratory</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Library">Library</option>
                  <option value="IT & Software">IT & Software</option>
                  <option value="Utilities">Utilities</option>
                </select>
                <button
                  onClick={() => setShowRecordExpenseModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Record Expense
                </button>
              </div>
            </div>

            {/* Expenses Table */}
            <div className="bg-white rounded-xl border border-[#E7DED5] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#E7DED5] text-xs font-semibold text-[#766B63] uppercase tracking-wider">
                      <th className="py-3 px-4">Voucher #</th>
                      <th className="py-3 px-4">Expense Title</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Payee / Vendor</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Payment Mode</th>
                      <th className="py-3 px-4">Bill / Invoice #</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7DED5] text-sm">
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-[#766B63]">
                          No expense vouchers found in this category.
                        </td>
                      </tr>
                    ) : (
                      filteredExpenses.map((exp) => (
                        <tr key={exp.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#4A3325]">
                            {exp.voucher_number}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#29231F]">
                            {exp.title}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8DCCF] text-[#4A3325]">
                              {exp.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#29231F]">
                            {exp.vendor_name || exp.payee_name || "Institutional Vendor"}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-[#B54747]">
                            {formatINR(exp.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#766B63]">
                            {exp.payment_method || exp.payment_mode || "Bank Transfer"}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono text-[#766B63]">
                            {exp.invoice_bill_number || exp.voucher_number || "—"}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#766B63]">
                            {exp.expense_date}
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

        {/* MODAL 1: RECORD / COLLECT FEE PAYMENT */}
        {showRecordPaymentModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Fee Collection Counter</h3>
                  <p className="text-xs text-[#766B63]">Record authenticated student fee installment</p>
                </div>
                <button
                  onClick={() => setShowRecordPaymentModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
                {/* Invoice Brief */}
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7DED5] space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#766B63]">Invoice:</span>
                    <span className="font-mono font-bold text-[#4A3325]">{selectedInvoice.invoice_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#766B63]">Student:</span>
                    <span className="font-semibold text-[#29231F]">{selectedInvoice.student_name} ({selectedInvoice.student_code})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#766B63]">Total Billed:</span>
                    <span className="font-medium text-[#29231F]">{formatINR(selectedInvoice.total_amount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E7DED5] pt-1 font-semibold">
                    <span className="text-[#B7791F]">Current Due Balance:</span>
                    <span className="text-[#B7791F] text-sm">{formatINR(selectedInvoice.due_amount)}</span>
                  </div>
                </div>

                {/* Amount to Pay */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Amount to Collect (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={selectedInvoice.due_amount}
                    value={paymentForm.amount_paid}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-semibold text-[#29231F]"
                  />
                  <p className="text-[11px] text-[#766B63] mt-1">Maximum allowed: {formatINR(selectedInvoice.due_amount)}</p>
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Payment Instrument / Channel *
                  </label>
                  <select
                    value={paymentForm.payment_mode}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_mode: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                  >
                    <option value="UPI">UPI (Google Pay / PhonePe / BHIM)</option>
                    <option value="Net Banking">Net Banking / IMPS / NEFT</option>
                    <option value="Cash">Cash (Counter Receipt)</option>
                    <option value="Card">Credit / Debit Card POS</option>
                    <option value="Cheque">Banker Cheque / DD</option>
                  </select>
                </div>

                {/* Transaction Ref */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Transaction Reference / UTR Number
                  </label>
                  <input
                    type="text"
                    value={paymentForm.transaction_reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-mono text-xs"
                    placeholder="e.g. UPI-2026-981248"
                  />
                </div>

                {/* Remarks */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Cashier Remarks
                  </label>
                  <input
                    type="text"
                    value={paymentForm.remarks}
                    onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-xs"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowRecordPaymentModal(false)}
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
                    Confirm Payment & Issue Receipt
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: ISSUE STUDENT INVOICE */}
        {showIssueInvoiceModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Issue Student Fee Invoice</h3>
                  <p className="text-xs text-[#766B63]">Generate official billing invoice for tuition and academic facilities</p>
                </div>
                <button
                  onClick={() => setShowIssueInvoiceModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleIssueInvoice} className="p-6 space-y-4">
                {/* Student Select */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Select Enrolled Student *
                  </label>
                  <select
                    value={invoiceForm.student_id}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, student_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                  >
                    {students.map((stud) => (
                      <option key={stud.id} value={stud.id}>
                        {stud.full_name} ({stud.student_id}) — {stud.class_name || "Enrolled"}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Invoice Title / Term *
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceForm.title}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  />
                </div>

                {/* Due Date */}
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceForm.due_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  />
                </div>

                {/* Itemized heads summary */}
                <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5] space-y-1.5">
                  <div className="text-xs font-semibold text-[#766B63] uppercase">Included Fee Heads</div>
                  {invoiceForm.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <span className="text-[#29231F]">{it.fee_head}</span>
                      <span className="font-semibold text-[#4A3325]">{formatINR(it.amount)}</span>
                    </div>
                  ))}
                  <div className="border-t border-[#E7DED5] pt-1.5 flex justify-between text-sm font-bold text-[#6F4E37]">
                    <span>Total Invoice Amount:</span>
                    <span>
                      {formatINR(
                        invoiceForm.items.reduce((acc, curr) => acc + curr.amount, 0)
                      )}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowIssueInvoiceModal(false)}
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
                    Issue Invoice
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 3: CREATE FEE STRUCTURE */}
        {showCreateStructureModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Configure Fee Structure</h3>
                  <p className="text-xs text-[#766B63]">Define standard composite tariff schedule for classes</p>
                </div>
                <button
                  onClick={() => setShowCreateStructureModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateStructure} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Structure Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={structureForm.name}
                    onChange={(e) => setStructureForm({ ...structureForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Code Identifier *
                    </label>
                    <input
                      type="text"
                      required
                      value={structureForm.code}
                      onChange={(e) => setStructureForm({ ...structureForm, code: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-mono text-xs text-[#29231F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Billing Cadence *
                    </label>
                    <select
                      value={structureForm.frequency}
                      onChange={(e) => setStructureForm({ ...structureForm, frequency: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="Annual">Annual</option>
                      <option value="Term">Term (Quarterly)</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Target Class / Grade
                  </label>
                  <select
                    value={structureForm.class_id}
                    onChange={(e) => setStructureForm({ ...structureForm, class_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                  >
                    <option value={0}>All Classes (School-wide)</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Items Summary */}
                <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7DED5] space-y-1.5 text-xs">
                  <div className="font-semibold text-[#766B63] uppercase">Included Standard Heads</div>
                  {structureForm.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="text-[#29231F]">{it.name}</span>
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
                    Save Structure
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: RECORD EXPENSE VOUCHER */}
        {showRecordExpenseModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E7DED5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7DED5] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#29231F]">Record Expense Voucher</h3>
                  <p className="text-xs text-[#766B63]">Operational disbursement & institutional procurement voucher</p>
                </div>
                <button
                  onClick={() => setShowRecordExpenseModal(false)}
                  className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRecordExpense} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#29231F] mb-1">
                    Expense Title / Particulars *
                  </label>
                  <input
                    type="text"
                    required
                    value={expenseForm.title}
                    onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Accounting Category *
                    </label>
                    <select
                      value={expenseForm.category}
                      onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="Laboratory">Laboratory</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Library">Library</option>
                      <option value="IT & Software">IT & Software</option>
                      <option value="Utilities">Utilities</option>
                      <option value="Administration">Administration</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Amount (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-semibold text-[#29231F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Payee / Vendor Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={expenseForm.payee_name}
                      onChange={(e) => setExpenseForm({ ...expenseForm, payee_name: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] text-[#29231F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Disbursement Mode *
                    </label>
                    <select
                      value={expenseForm.payment_mode}
                      onChange={(e) => setExpenseForm({ ...expenseForm, payment_mode: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] bg-white text-[#29231F]"
                    >
                      <option value="Net Banking">Net Banking / NEFT</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Cash">Cash Voucher</option>
                      <option value="UPI">Corporate UPI</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Bill / Invoice #
                    </label>
                    <input
                      type="text"
                      value={expenseForm.invoice_bill_number}
                      onChange={(e) => setExpenseForm({ ...expenseForm, invoice_bill_number: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37] font-mono text-xs"
                      placeholder="e.g. INV-98124"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#29231F] mb-1">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={expenseForm.expense_date}
                      onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E7DED5] focus:outline-none focus:border-[#6F4E37]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7DED5]">
                  <button
                    type="button"
                    onClick={() => setShowRecordExpenseModal(false)}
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
                    Post Expense Voucher
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 5: OFFICIAL PRINTABLE STUDENT FEE RECEIPT */}
        {showReceiptModal && selectedReceipt && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full border border-[#E7DED5] shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Top Bar */}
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
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#6F4E37] text-white hover:bg-[#4A3325] transition-colors shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Receipt
                  </button>
                  <button
                    onClick={() => setShowReceiptModal(false)}
                    className="p-1.5 rounded-lg text-[#766B63] hover:bg-black/5 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Receipt Paper */}
              <div className="p-8 bg-white print:p-0 space-y-6">
                {/* Institutional Crest Header */}
                <div className="text-center border-b-2 border-[#4A3325] pb-5">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#6F4E37] text-white flex items-center justify-center font-bold text-xl shadow-xs mb-2">
                    <GraduationCap className="w-7 h-7 text-[#FAF8F5]" />
                  </div>
                  <h2 className="text-xl font-black text-[#29231F] tracking-tight uppercase">
                    Delhi Public International School
                  </h2>
                  <p className="text-xs text-[#766B63] font-medium mt-0.5">
                    CBSE Affiliation No: 1930482 • School Code: 40291 • Sector 14, Dwarka, New Delhi - 110078
                  </p>
                  <div className="inline-block mt-3 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-[#E8DCCF] text-[#4A3325]">
                    Official Fee Payment Receipt
                  </div>
                </div>

                {/* Receipt Metadata Grid */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-[#FAF8F5] p-4 rounded-xl border border-[#E7DED5]">
                  <div>
                    <span className="text-[#766B63]">Receipt Number:</span>
                    <div className="font-mono font-bold text-sm text-[#6F4E37] mt-0.5">{selectedReceipt.receipt_number}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Invoice Reference:</span>
                    <div className="font-mono font-bold text-sm text-[#4A3325] mt-0.5">{selectedReceipt.invoice_number}</div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Payment Date:</span>
                    <div className="font-semibold text-[#29231F] mt-0.5">
                      {new Date(selectedReceipt.payment_date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#766B63]">Payment Instrument:</span>
                    <div className="font-semibold text-[#29231F] mt-0.5 flex items-center gap-1.5">
                      {getPaymentModeIcon(selectedReceipt.payment_method || selectedReceipt.payment_mode || "UPI")}
                      <span>{selectedReceipt.payment_method || selectedReceipt.payment_mode || "UPI"}</span>
                    </div>
                  </div>
                  {selectedReceipt.transaction_reference && (
                    <div className="col-span-2">
                      <span className="text-[#766B63]">Bank Transaction Ref / UTR:</span>
                      <div className="font-mono text-xs font-semibold text-[#29231F] mt-0.5">
                        {selectedReceipt.transaction_reference}
                      </div>
                    </div>
                  )}
                </div>

                {/* Student Particulars */}
                <div className="border border-[#E7DED5] rounded-xl p-4 text-xs">
                  <div className="font-bold text-[#4A3325] uppercase tracking-wider mb-2 text-[11px]">
                    Student Particulars
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[#766B63]">Student Full Name:</span>
                      <div className="font-bold text-sm text-[#29231F]">{selectedReceipt.student_name}</div>
                    </div>
                    <div>
                      <span className="text-[#766B63]">Student ID / Roll:</span>
                      <div className="font-mono font-semibold text-sm text-[#29231F]">{selectedReceipt.student_code}</div>
                    </div>
                  </div>
                </div>

                {/* Amount Paid Box */}
                <div className="p-4 rounded-xl bg-[#387A54]/10 border border-[#387A54]/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#387A54]">
                      Amount Received with Thanks
                    </span>
                    <div className="text-2xl font-black text-[#387A54] mt-0.5">
                      {formatINR(selectedReceipt.amount ?? selectedReceipt.amount_paid)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs px-3 py-1 rounded-full font-bold bg-[#387A54] text-white">
                      PAID IN FULL
                    </span>
                  </div>
                </div>

                {/* Remarks & Signatures */}
                <div className="pt-6 border-t border-[#E7DED5] flex items-end justify-between text-xs">
                  <div>
                    <span className="text-[#766B63]">Cashier / Received By:</span>
                    <div className="font-semibold text-[#29231F] mt-0.5">{selectedReceipt.collected_by_name || selectedReceipt.cashier_name || "Bursar & Accounts Officer"}</div>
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
