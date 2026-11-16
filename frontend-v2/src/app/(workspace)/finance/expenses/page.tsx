'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { financeApi } from '../../../../lib/api/finance.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { ArrowDownRight, Plus, Search, RefreshCw, CheckCircle2, AlertCircle, ShoppingBag } from 'lucide-react';
import { formatCurrency, formatDate } from '../../../../lib/utils';

export default function FinanceExpensesPage() {
  const [expenses, setExpenses] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Record modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState('Maintenance');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState('Bank Transfer');
  const [vendorName, setVendorName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadExpenses = async () => {
    setIsLoading(true);
    try {
      const data = await financeApi.getExpenses();
      setExpenses(data);
    } catch (err) {
      console.error('Failed to load expenses:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const totalExpenseAmount = useMemo(() => {
    return expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [expenses]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach(e => {
      if (e.category) set.add(String(e.category));
    });
    return Array.from(set);
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      const t = String(e.title || '').toLowerCase();
      const v = String(e.vendor_name || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch = t.includes(q) || v.includes(q);
      const matchesCategory = categoryFilter === 'ALL' || e.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [expenses, searchQuery, categoryFilter]);

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) {
      setFeedback({ type: 'error', message: 'Please enter a valid expense title and amount.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await financeApi.recordExpense({
        title: title.trim(),
        amount: Number(amount),
        category,
        expense_date: expenseDate,
        payment_mode: paymentMode,
        vendor_name: vendorName.trim() || undefined,
        description: description.trim() || undefined,
      });

      setFeedback({ type: 'success', message: 'Expense voucher recorded successfully!' });
      setTimeout(() => {
        setIsModalOpen(false);
        setTitle('');
        setAmount(0);
        setVendorName('');
        setDescription('');
        setFeedback(null);
        loadExpenses();
      }, 1200);
    } catch (err: unknown) {
      console.error('Failed to record expense:', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to record expense voucher.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Voucher Title & Purpose',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{String(row.title || 'Expense Voucher')}</div>
          {Boolean(row.vendor_name) && (
            <div className="text-[11px] text-taupe">Vendor: {String(row.vendor_name)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: row => (
        <Badge variant="walnut" size="sm">
          {String(row.category || 'General')}
        </Badge>
      ),
    },
    {
      key: 'expense_date',
      header: 'Disbursement Date',
      render: row => (
        <span className="text-xs font-mono text-taupe">
          {row.expense_date ? formatDate(String(row.expense_date)) : '—'}
        </span>
      ),
    },
    {
      key: 'payment_mode',
      header: 'Payment Mode',
      render: row => (
        <Badge variant="neutral" size="sm">
          {String(row.payment_mode || 'Cash')}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Voucher Amount',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-bold text-[#7F231C] tabular-nums">
          -{formatCurrency(Number(row.amount || 0))}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Disbursements & Accounts</span>
            <Badge variant="walnut" size="sm" dot>Voucher Journal</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Expense Vouchers & Accounts</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Record operational disbursements, vendor payments, campus maintenance expenses, and utility vouchers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadExpenses}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Record Voucher
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Total Disbursements</span>
              <ArrowDownRight className="w-4 h-4 text-[#7F231C]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7F231C] tabular-nums">
              {formatCurrency(totalExpenseAmount)}
            </div>
            <div className="text-xs text-taupe mt-1">Recorded operational vouchers</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Total Vouchers</span>
              <ShoppingBag className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">
              {expenses.length}
            </div>
            <div className="text-xs text-taupe mt-1">Audited transactions</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Expense Categories</span>
              <Badge variant="walnut" size="sm">{categories.length} Categories</Badge>
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">
              {categories.length}
            </div>
            <div className="text-xs text-taupe mt-1">Maintenance, Utilities, Supplies</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Disbursement Register</CardTitle>
              <CardDescription>Audited operational vouchers and vendor payments</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search voucher or vendor..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter expenses by category"
                className="text-xs bg-surface-white border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredExpenses}
            columns={columns}
            keyExtractor={row => String(row.id || Math.random())}
            isLoading={isLoading}
            emptyMessage="No expense vouchers recorded."
          />
        </CardContent>
      </Card>

      {/* Record Expense Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Record Expense Voucher"
          description="Enter disbursement details to record an authorized cash/bank voucher"
        >
          <form onSubmit={handleRecordExpense} className="space-y-4 text-xs">
            {feedback && (
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-[#EBF7EE] border-[#8CD69D] text-[#1B4D2B]'
                    : 'bg-[#FDF2F2] border-[#F0A9A9] text-[#7F231C]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#225939]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#7F231C]" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div>
              <label className="font-semibold text-espresso block mb-1">Voucher Title</label>
              <Input
                placeholder="e.g. Science Lab Consumables or Campus Electrical Maintenance"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-espresso block mb-1">Amount (₹)</label>
                <Input
                  type="number"
                  min="1"
                  value={String(amount)}
                  onChange={e => setAmount(Number(e.target.value))}
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-espresso block mb-1">Category</label>
                <select
                  aria-label="Expense category"
                  className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="Maintenance">Maintenance & Repairs</option>
                  <option value="Utilities">Utilities & Electricity</option>
                  <option value="Academic">Academic Supplies & Labs</option>
                  <option value="Administrative">Administrative & Office</option>
                  <option value="Transport">Transport & Fuel</option>
                  <option value="Events">Campus Events & Sports</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-espresso block mb-1">Disbursement Date</label>
                <input
                  aria-label="Disbursement date"
                  type="date"
                  className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-mono"
                  value={expenseDate}
                  onChange={e => setExpenseDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-espresso block mb-1">Disbursement Tender</label>
                <select
                  aria-label="Disbursement tender"
                  className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                  value={paymentMode}
                  onChange={e => setPaymentMode(e.target.value)}
                >
                  <option value="Bank Transfer">Bank Transfer / NEFT</option>
                  <option value="Cheque">Bank Cheque</option>
                  <option value="Cash">Cash Counter</option>
                  <option value="UPI">UPI / Digital</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-espresso block mb-1">Vendor / Beneficiary Name</label>
              <Input
                placeholder="e.g. Apex Electrical Services or National Book House"
                value={vendorName}
                onChange={e => setVendorName(e.target.value)}
              />
            </div>

            <div>
              <label className="font-semibold text-espresso block mb-1">Voucher Description</label>
              <textarea
                rows={2}
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl p-3 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
                placeholder="Detailed explanation of expenditure..."
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isSubmitting}
                leftIcon={<ArrowDownRight className="w-3.5 h-3.5" />}
              >
                {isSubmitting ? 'Recording...' : 'Disburse Voucher'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
