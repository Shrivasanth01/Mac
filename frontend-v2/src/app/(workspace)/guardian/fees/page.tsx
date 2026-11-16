'use client';

import React, { useState, useEffect } from 'react';
import { useParent } from '../../../../core/context/ParentContext';
import { parentApi } from '../../../../lib/api/parent.api';
import { StudentFeesData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { CreditCard, Receipt, CheckCircle2, RefreshCw, Printer } from 'lucide-react';
import { formatCurrency, formatDate } from '../../../../lib/utils';

export default function GuardianFeesPage() {
  const { selectedChildId, selectedChild } = useParent();
  const [data, setData] = useState<StudentFeesData | null>(null);
  const [activeTab, setActiveTab] = useState('invoices');
  const [isLoading, setIsLoading] = useState(true);

  const loadFees = async (childId: number) => {
    setIsLoading(true);
    try {
      const res = await parentApi.getChildFees(childId);
      setData(res);
    } catch (err) {
      console.error('Failed to load child fees:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChildId) {
      loadFees(selectedChildId);
    }
  }, [selectedChildId]);

  const handlePrint = () => {
    window.print();
  };

  const invoices = data?.invoices ?? [];
  const payments = data?.payments ?? [];

  const invoiceColumns: Column<StudentFeesData['invoices'][0]>[] = [
    {
      key: 'invoice_number',
      header: 'Invoice #',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut">
          {row.invoice_number}
        </span>
      ),
    },
    {
      key: 'fee_structure_name',
      header: 'Fee Structure',
      render: row => (
        <span className="font-semibold text-espresso text-xs">
          {row.fee_structure_name}
        </span>
      ),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: row => (
        <span className="font-mono text-xs text-taupe">
          {formatDate(row.due_date)}
        </span>
      ),
    },
    {
      key: 'total_amount',
      header: 'Billed',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-semibold text-espresso tabular-nums">
          {formatCurrency(row.total_amount)}
        </span>
      ),
    },
    {
      key: 'paid_amount',
      header: 'Paid',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-semibold text-[#225939] tabular-nums">
          {formatCurrency(row.paid_amount)}
        </span>
      ),
    },
    {
      key: 'balance_amount',
      header: 'Outstanding Due',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-bold text-[#7A4D12] tabular-nums">
          {formatCurrency(row.balance_amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: row => {
        const s = String(row.status || '').toUpperCase();
        if (s === 'PAID') return <Badge variant="success" size="sm">Settled</Badge>;
        if (s === 'PARTIAL') return <Badge variant="warning" size="sm">Partial</Badge>;
        return <Badge variant="error" size="sm">Outstanding</Badge>;
      },
    },
  ];

  const paymentColumns: Column<StudentFeesData['payments'][0]>[] = [
    {
      key: 'receipt_number',
      header: 'Receipt #',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut">
          {row.receipt_number}
        </span>
      ),
    },
    {
      key: 'payment_date',
      header: 'Payment Date',
      render: row => (
        <span className="font-mono text-xs text-taupe">
          {formatDate(row.payment_date)}
        </span>
      ),
    },
    {
      key: 'payment_mode',
      header: 'Payment Mode',
      render: row => (
        <Badge variant="neutral" size="sm">
          {row.payment_mode}
        </Badge>
      ),
    },
    {
      key: 'transaction_reference',
      header: 'Reference',
      render: row => (
        <span className="font-mono text-xs text-taupeMuted">
          {row.transaction_reference || 'School Counter'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount Paid',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-bold text-[#225939] tabular-nums">
          {formatCurrency(row.amount)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Accounts & Billing</span>
            <Badge variant="walnut" size="sm" dot>Official Ledger</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Fee Statements & Receipts — {selectedChild?.full_name || 'Ward'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Review verified term tuition, bus/transport charges, payment receipts, and outstanding dues.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => selectedChildId && loadFees(selectedChildId)}
            disabled={isLoading || !selectedChildId}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer className="w-3.5 h-3.5" />}
          >
            Print Statement
          </Button>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Total Invoiced</span>
              <Receipt className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">
              {formatCurrency(data?.total_invoiced ?? 0)}
            </div>
            <div className="text-xs text-taupe mt-1">Official term fees</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Settled to Date</span>
              <CheckCircle2 className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">
              {formatCurrency(data?.total_paid ?? 0)}
            </div>
            <div className="text-xs text-taupe mt-1">Recorded counter receipts</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Outstanding Dues</span>
              <CreditCard className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">
              {formatCurrency(data?.pending_due ?? 0)}
            </div>
            <div className="text-xs text-taupe mt-1">Payable at school cashier counter</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="print:hidden">
        <Tabs
          tabs={[
            { id: 'invoices', label: `Fee Invoices (${invoices.length})` },
            { id: 'payments', label: `Payment Receipts (${payments.length})` },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <Card>
          <CardHeader>
            <CardTitle>Invoices Schedule</CardTitle>
            <CardDescription>Term-wise billed charges and payment statuses for {selectedChild?.full_name}</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              data={invoices}
              columns={invoiceColumns}
              keyExtractor={inv => String(inv.id)}
              isLoading={isLoading}
              emptyMessage="No fee invoices recorded for this academic year."
            />
          </CardContent>
        </Card>
      )}

      {/* Payment Receipts Tab */}
      {activeTab === 'payments' && (
        <Card>
          <CardHeader>
            <CardTitle>Official Cashier Receipts</CardTitle>
            <CardDescription>Verified counter receipts issued by the school cashier</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              data={payments}
              columns={paymentColumns}
              keyExtractor={p => String(p.id)}
              isLoading={isLoading}
              emptyMessage="No payment receipts found."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

