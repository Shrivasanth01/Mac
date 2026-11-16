'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { financeApi } from '../../../../lib/api/finance.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { Banknote, Plus, Search, RefreshCw, Printer, CheckCircle2, AlertCircle, Receipt } from 'lucide-react';
import { formatCurrency, formatDate } from '../../../../lib/utils';

export default function FinanceCollectionsPage() {
  const [payments, setPayments] = useState<Array<Record<string, unknown>>>([]);
  const [invoices, setInvoices] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');

  // Modal payment state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number>(0);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [payList, invList] = await Promise.all([
        financeApi.getPayments(),
        financeApi.getInvoices({ status: 'ISSUED' }).catch(() => financeApi.getInvoices()),
      ]);
      setPayments(payList);
      // Filter unpaid or partially paid invoices for the record modal
      const pendingInvoices = invList.filter(
        i => String(i.status || '').toUpperCase() !== 'PAID' && Number(i.balance_amount || 0) > 0
      );
      setInvoices(pendingInvoices.length > 0 ? pendingInvoices : invList);
      if (pendingInvoices.length > 0 && selectedInvoiceId === 0) {
        setSelectedInvoiceId(Number(pendingInvoices[0].id));
        setPaymentAmount(Number(pendingInvoices[0].balance_amount || 0));
      }
    } catch (err) {
      console.error('Failed to load collections data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleInvoiceSelect = (id: number) => {
    setSelectedInvoiceId(id);
    const inv = invoices.find(i => Number(i.id) === id);
    if (inv) {
      setPaymentAmount(Number(inv.balance_amount || 0));
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceId || paymentAmount <= 0) {
      setFeedback({ type: 'error', message: 'Please select a valid invoice and enter an amount greater than 0.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await financeApi.recordPayment({
        invoice_id: selectedInvoiceId,
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
        payment_date: paymentDate,
        transaction_reference: transactionRef.trim() || undefined,
        notes: paymentNotes.trim() || undefined,
      });

      setFeedback({ type: 'success', message: 'Payment recorded and cashier receipt generated successfully!' });
      setTimeout(() => {
        setIsModalOpen(false);
        setFeedback(null);
        setTransactionRef('');
        setPaymentNotes('');
        loadData();
      }, 1200);
    } catch (err: unknown) {
      console.error('Failed to record payment:', err);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to record payment.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const methods = useMemo(() => {
    const set = new Set<string>();
    payments.forEach(p => {
      if (p.payment_method) set.add(String(p.payment_method));
    });
    return Array.from(set);
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const rec = String(p.receipt_number || '').toLowerCase();
      const student = String(p.student_name || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch = rec.includes(q) || student.includes(q);
      const matchesMethod = methodFilter === 'ALL' || p.payment_method === methodFilter;
      return matchesSearch && matchesMethod;
    });
  }, [payments, searchQuery, methodFilter]);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'receipt_number',
      header: 'Receipt #',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut">
          {String(row.receipt_number || `REC-${row.id}`)}
        </span>
      ),
    },
    {
      key: 'student_name',
      header: 'Student & Account',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{String(row.student_name || 'Enrolled Student')}</div>
          <div className="text-[11px] text-taupe font-mono">Invoice #{String(row.invoice_id || '—')}</div>
        </div>
      ),
    },
    {
      key: 'payment_date',
      header: 'Date',
      render: row => (
        <span className="text-xs font-mono text-taupe">
          {row.payment_date ? formatDate(String(row.payment_date)) : '—'}
        </span>
      ),
    },
    {
      key: 'payment_method',
      header: 'Channel',
      render: row => (
        <Badge variant="walnut" size="sm">
          {String(row.payment_method || 'Cash')}
        </Badge>
      ),
    },
    {
      key: 'transaction_reference',
      header: 'Reference',
      render: row => (
        <span className="text-xs font-mono text-taupeMuted">
          {String(row.transaction_reference || 'Counter Cash')}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount Collected',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-bold text-[#225939] tabular-nums">
          {formatCurrency(Number(row.amount || 0))}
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Bursar Cashier Counter</span>
            <Badge variant="walnut" size="sm" dot>Point of Sale</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Fee Collections & Receipts</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Record cashier payments, issue verified receipts, and reconcile payment channels (Cash, UPI, Net Banking, Cheque).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadData}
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
            Record Payment
          </Button>
        </div>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Cashier Receipts Register</CardTitle>
              <CardDescription>Verified collections recorded across all channels</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search receipt or student..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter payments by method"
                className="text-xs bg-surface-white border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={methodFilter}
                onChange={e => setMethodFilter(e.target.value)}
              >
                <option value="ALL">All Methods</option>
                {methods.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredPayments}
            columns={columns}
            keyExtractor={row => String(row.id || Math.random())}
            isLoading={isLoading}
            emptyMessage="No collections recorded."
          />
        </CardContent>
      </Card>

      {/* Record Payment Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Record Counter Fee Payment"
          description="Enter tender details to record collection and generate an official receipt"
        >
          <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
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
              <label className="font-semibold text-espresso block mb-1">Target Student Invoice</label>
              <select
                aria-label="Select student invoice"
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={selectedInvoiceId}
                onChange={e => handleInvoiceSelect(Number(e.target.value))}
              >
                {invoices.map(inv => (
                  <option key={String(inv.id)} value={Number(inv.id)}>
                    {String(inv.invoice_number)} — {String(inv.student_name)} (Bal: {formatCurrency(Number(inv.balance_amount || 0))})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-espresso block mb-1">Collection Amount (₹)</label>
                <Input
                  type="number"
                  min="1"
                  value={String(paymentAmount)}
                  onChange={e => setPaymentAmount(Number(e.target.value))}
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-espresso block mb-1">Payment Tender</label>
                <select
                  aria-label="Payment tender"
                  className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                >
                  <option value="Cash">Cash Counter</option>
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Net Banking">Net Banking / NEFT</option>
                  <option value="Cheque">Bank Cheque</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="Bank Transfer">Direct Bank Transfer</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-espresso block mb-1">Payment Date</label>
                <input
                  aria-label="Payment date"
                  type="date"
                  className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-mono"
                  value={paymentDate}
                  onChange={e => setPaymentDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-espresso block mb-1">Transaction Ref / Cheque #</label>
                <Input
                  placeholder="e.g. UPI-998811 or CHQ-0021"
                  value={transactionRef}
                  onChange={e => setTransactionRef(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-espresso block mb-1">Counter Notes (Optional)</label>
              <textarea
                rows={2}
                className="w-full text-xs bg-surface-ground border border-sandstone rounded-xl p-3 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
                placeholder="Optional cashier remarks..."
                value={paymentNotes}
                onChange={e => setPaymentNotes(e.target.value)}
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
                leftIcon={<Banknote className="w-3.5 h-3.5" />}
              >
                {isSubmitting ? 'Recording...' : 'Record Payment & Issue Receipt'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

