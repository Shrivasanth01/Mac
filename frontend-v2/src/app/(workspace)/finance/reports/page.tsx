'use client';

import React, { useState, useEffect } from 'react';
import { financeApi, CollectionReportData, OutstandingReportData } from '../../../../lib/api/finance.api';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { formatCurrency, formatDate } from '../../../../lib/utils';
import {
  FileText,
  Download,
  Calendar,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  CreditCard,
  Building,
  CheckCircle2,
  PieChart,
  Printer,
} from 'lucide-react';

export default function FinanceReportsPage() {
  const [activeTab, setActiveTab] = useState<'COLLECTIONS' | 'OUTSTANDING'>('COLLECTIONS');
  const [collectionData, setCollectionData] = useState<CollectionReportData | null>(null);
  const [outstandingData, setOutstandingData] = useState<OutstandingReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Date filters for Collections
  const today = new Date().toISOString().split('T')[0];
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(today);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [colls, outst] = await Promise.all([
        financeApi.getCollectionReport({ start_date: startDate, end_date: endDate }),
        financeApi.getOutstandingReport(),
      ]);
      setCollectionData(colls);
      setOutstandingData(outst);
    } catch (err) {
      console.error('Failed to load finance reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [startDate, endDate]);

  const exportCSV = () => {
    if (activeTab === 'COLLECTIONS' && collectionData) {
      let csv = 'Date,Transactions Count,Amount Collected\n';
      collectionData.daily_breakdown.forEach(row => {
        csv += `"${row.date}","${row.count}","${row.amount}"\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `collections_report_${startDate}_to_${endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (activeTab === 'OUTSTANDING' && outstandingData) {
      let csv = 'Invoice Number,Student Name,Class,Due Date,Days Overdue,Outstanding Balance\n';
      outstandingData.overdue_invoices.forEach(inv => {
        csv += `"${inv.invoice_number}","${inv.student_name}","${inv.class_name}","${inv.due_date}","${inv.days_overdue}","${inv.balance_amount}"\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `outstanding_aging_report_${today}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Financial Intelligence</span>
            <Badge variant="walnut" size="sm">Audited Ledger</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Treasury Audits & Financial Reports</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Generate authoritative collections registers, evaluate outstanding fee aging, and export reconciliations.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadData}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="md"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={() => window.print()}
          >
            Print Dossier
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={exportCSV}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-sandstone/60 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('COLLECTIONS')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === 'COLLECTIONS'
                ? 'bg-walnut text-surface-white shadow-sm'
                : 'text-taupe hover:text-espresso bg-surface-light border border-hairline'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Fee Collections Audit
          </button>
          <button
            onClick={() => setActiveTab('OUTSTANDING')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === 'OUTSTANDING'
                ? 'bg-walnut text-surface-white shadow-sm'
                : 'text-taupe hover:text-espresso bg-surface-light border border-hairline'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Outstanding & Overdue Aging
          </button>
        </div>

        {activeTab === 'COLLECTIONS' && (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-taupe" />
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="text-xs p-1.5 rounded-lg border border-sandstone bg-surface-white text-espresso"
            />
            <span className="text-xs text-taupe">to</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="text-xs p-1.5 rounded-lg border border-sandstone bg-surface-white text-espresso"
            />
          </div>
        )}
      </div>

      {/* Tab 1: Fee Collections Audit */}
      {activeTab === 'COLLECTIONS' && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Period Collections</span>
              <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
                {formatCurrency(collectionData?.total_collections || 0)}
              </div>
              <div className="text-[11px] text-[#225939] mt-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Fully cleared transactions
              </div>
            </div>

            <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Total Receipts Cleared</span>
              <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
                {collectionData?.transaction_count || 0}
              </div>
              <div className="text-[11px] text-taupe mt-0.5">Receipt transactions recorded</div>
            </div>

            <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Average Ticket Size</span>
              <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
                {formatCurrency(
                  collectionData?.transaction_count
                    ? Math.round(collectionData.total_collections / collectionData.transaction_count)
                    : 0
                )}
              </div>
              <div className="text-[11px] text-taupe mt-0.5">Average fee remittance per receipt</div>
            </div>
          </div>

          {/* Payment Method Distribution */}
          <div className="bg-surface-white p-5 rounded-2xl border border-hairline shadow-subtle">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-walnut" />
              Collections by Settlement Channel
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {collectionData?.payment_method_summary?.map((method, idx) => (
                <div key={idx} className="p-3 bg-warmIvory/30 rounded-xl border border-sandstone/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-espresso uppercase">{method.method}</span>
                    <Badge variant="walnut" size="sm">{method.count} txns</Badge>
                  </div>
                  <div className="mt-2 text-lg font-bold text-espresso tabular-nums font-mono">
                    {formatCurrency(method.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Reconciliation Table */}
          <div className="bg-surface-white rounded-2xl border border-hairline shadow-subtle overflow-hidden">
            <div className="p-4 border-b border-hairline flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso flex items-center gap-2">
                <Calendar className="w-4 h-4 text-walnut" />
                Daily Remittance Register
              </h3>
              <span className="text-xs text-taupe">{collectionData?.daily_breakdown?.length || 0} days recorded</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-light text-taupe font-semibold text-[11px] border-b border-hairline">
                  <tr>
                    <th className="p-3">Audit Date</th>
                    <th className="p-3 text-right">Transactions Cleared</th>
                    <th className="p-3 text-right">Day Aggregate Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {collectionData?.daily_breakdown && collectionData.daily_breakdown.length > 0 ? (
                    collectionData.daily_breakdown.map((row, idx) => (
                      <tr key={idx} className="hover:bg-warmIvory/20 transition-colors">
                        <td className="p-3 font-medium text-espresso">{formatDate(row.date)}</td>
                        <td className="p-3 text-right tabular-nums text-taupe">{row.count} receipts</td>
                        <td className="p-3 text-right tabular-nums font-mono font-bold text-espresso">
                          {formatCurrency(row.amount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="p-4 text-center text-taupe">No daily remittances found in this range.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Outstanding & Overdue Aging */}
      {activeTab === 'OUTSTANDING' && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Outstanding</span>
              <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
                {formatCurrency(outstandingData?.total_outstanding || 0)}
              </div>
              <div className="text-[11px] text-taupe mt-0.5">Total uncollected student balances</div>
            </div>

            <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7F231C]">Total Overdue Arrears</span>
              <div className="mt-1 text-2xl font-bold text-[#7F231C] tabular-nums">
                {formatCurrency(outstandingData?.total_overdue || 0)}
              </div>
              <div className="text-[11px] text-[#7F231C] mt-0.5">Past stipulated deadline</div>
            </div>

            <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Impacted Invoices</span>
              <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">
                {outstandingData?.invoices_count || 0}
              </div>
              <div className="text-[11px] text-taupe mt-0.5">Accounts requiring follow-up</div>
            </div>
          </div>

          {/* Class-wise Outstanding Breakdown */}
          <div className="bg-surface-white p-5 rounded-2xl border border-hairline shadow-subtle">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso mb-4 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-walnut" />
              Class-wise Exposure Analysis
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {outstandingData?.class_breakdown?.map((cls, idx) => (
                <div key={idx} className="p-3 bg-warmIvory/30 rounded-xl border border-sandstone/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-espresso">{cls.class_name}</span>
                    <Badge variant="warning" size="sm">{cls.invoices_count} pending</Badge>
                  </div>
                  <div className="mt-2 text-base font-bold text-espresso tabular-nums font-mono">
                    {formatCurrency(cls.outstanding_amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Overdue Invoices Aging Table */}
          <div className="bg-surface-white rounded-2xl border border-hairline shadow-subtle overflow-hidden">
            <div className="p-4 border-b border-hairline flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#7F231C]" />
                  Overdue Invoices Aging Register
                </h3>
                <p className="text-[11px] text-taupe mt-0.5">Detailed list of students with delinquent dues</p>
              </div>
              <Badge variant="error" size="sm">
                {outstandingData?.overdue_invoices?.length || 0} Overdue Invoices
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-light text-taupe font-semibold text-[11px] border-b border-hairline">
                  <tr>
                    <th className="p-3">Invoice #</th>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Class</th>
                    <th className="p-3">Due Date</th>
                    <th className="p-3 text-center">Aging (Days)</th>
                    <th className="p-3 text-right">Delinquent Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {outstandingData?.overdue_invoices && outstandingData.overdue_invoices.length > 0 ? (
                    outstandingData.overdue_invoices.map((inv, idx) => (
                      <tr key={idx} className="hover:bg-warmIvory/20 transition-colors">
                        <td className="p-3 font-mono font-medium text-espresso">{inv.invoice_number}</td>
                        <td className="p-3 font-semibold text-espresso">{inv.student_name}</td>
                        <td className="p-3 text-taupe">{inv.class_name}</td>
                        <td className="p-3 text-taupe">{formatDate(inv.due_date)}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            inv.days_overdue > 60
                              ? 'bg-[#FDF2F2] text-[#7F231C]'
                              : inv.days_overdue > 30
                              ? 'bg-[#FEF6EE] text-[#7A4D12]'
                              : 'bg-[#F4EFEA] text-walnut'
                          }`}>
                            +{inv.days_overdue} days
                          </span>
                        </td>
                        <td className="p-3 text-right tabular-nums font-mono font-bold text-[#7F231C]">
                          {formatCurrency(inv.balance_amount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-taupe">No overdue invoices found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

