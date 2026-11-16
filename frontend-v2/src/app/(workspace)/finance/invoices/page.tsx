'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { financeApi } from '../../../../lib/api/finance.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { FileSpreadsheet, Search, RefreshCw, Filter, Receipt, BookOpen } from 'lucide-react';
import { formatCurrency, formatDate } from '../../../../lib/utils';

export default function FinanceInvoicesPage() {
  const [invoices, setInvoices] = useState<Array<Record<string, unknown>>>([]);
  const [structures, setStructures] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState<Record<string, unknown> | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [invList, structList] = await Promise.all([
        financeApi.getInvoices(),
        financeApi.getFeeStructures(),
      ]);
      setInvoices(invList);
      setStructures(structList);
    } catch (err) {
      console.error('Failed to load invoices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const invNum = String(inv.invoice_number || '').toLowerCase();
      const student = String(inv.student_name || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch = invNum.includes(q) || student.includes(q);

      const s = String(inv.status || '').toUpperCase();
      const matchesStatus = statusFilter === 'ALL' || s === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchQuery, statusFilter]);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'invoice_number',
      header: 'Invoice #',
      render: row => (
        <span className="font-mono text-xs font-semibold text-walnut">
          {String(row.invoice_number || `INV-${row.id}`)}
        </span>
      ),
    },
    {
      key: 'student_name',
      header: 'Student & Standard',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{String(row.student_name || 'Student')}</div>
          <div className="text-[11px] text-taupe">{String(row.class_name || 'Standard')}</div>
        </div>
      ),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: row => (
        <span className="text-xs font-mono text-taupe">
          {row.due_date ? formatDate(String(row.due_date)) : '—'}
        </span>
      ),
    },
    {
      key: 'total_amount',
      header: 'Billed',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-semibold text-espresso tabular-nums">
          {formatCurrency(Number(row.total_amount || 0))}
        </span>
      ),
    },
    {
      key: 'paid_amount',
      header: 'Paid',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-semibold text-[#225939] tabular-nums">
          {formatCurrency(Number(row.paid_amount || 0))}
        </span>
      ),
    },
    {
      key: 'balance_amount',
      header: 'Balance Due',
      align: 'right',
      render: row => (
        <span className="font-mono text-xs font-bold text-[#7A4D12] tabular-nums">
          {formatCurrency(Number(row.balance_amount || 0))}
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
        if (s === 'OVERDUE') return <Badge variant="error" size="sm">Overdue</Badge>;
        return <Badge variant="neutral" size="sm">{s || 'Issued'}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: row => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedInvoice(row)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Billing & Receivables</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Student Fee Invoices</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Manage fee structures, review student billing schedules, inspect aging receivables, and audit balances.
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
        </div>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Invoices Schedule ({filteredInvoices.length})</CardTitle>
              <CardDescription>Official student fee bills and receivable statuses</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search invoice or student..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter invoices by status"
                className="text-xs bg-surface-white border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20 font-medium"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="ISSUED">Issued</option>
                <option value="PARTIAL">Partially Paid</option>
                <option value="PAID">Fully Paid</option>
                <option value="OVERDUE">Overdue</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredInvoices}
            columns={columns}
            keyExtractor={row => String(row.id || Math.random())}
            isLoading={isLoading}
            emptyMessage="No fee invoices found matching your criteria."
          />
        </CardContent>
      </Card>

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <Modal
          isOpen={!!selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          title={`Invoice: ${String(selectedInvoice.invoice_number || `INV-${selectedInvoice.id}`)}`}
          description={`Student: ${String(selectedInvoice.student_name || 'Enrolled Student')} • Standard: ${String(selectedInvoice.class_name || '—')}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3 p-4 bg-surface-ground rounded-xl border border-sandstone">
              <div>
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Total Billed</span>
                <span className="font-bold text-espresso text-sm font-mono">
                  {formatCurrency(Number(selectedInvoice.total_amount || 0))}
                </span>
              </div>
              <div>
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Amount Paid</span>
                <span className="font-bold text-[#225939] text-sm font-mono">
                  {formatCurrency(Number(selectedInvoice.paid_amount || 0))}
                </span>
              </div>
              <div>
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Balance Due</span>
                <span className="font-bold text-[#7A4D12] text-sm font-mono">
                  {formatCurrency(Number(selectedInvoice.balance_amount || 0))}
                </span>
              </div>
            </div>

            <div className="p-4 bg-surface-ground rounded-xl border border-sandstone space-y-2">
              <span className="text-[10px] uppercase font-bold text-walnut block">Matriculation Schedule</span>
              <div className="grid grid-cols-2 gap-2 text-taupe">
                <div>Due Date: <span className="font-mono text-espresso font-semibold">{selectedInvoice.due_date ? formatDate(String(selectedInvoice.due_date)) : 'Immediate'}</span></div>
                <div>Status: <span className="font-semibold text-espresso">{String(selectedInvoice.status || 'Issued')}</span></div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedInvoice(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
