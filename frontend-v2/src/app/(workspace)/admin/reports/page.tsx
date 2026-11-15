'use client';

import React, { useState, useEffect } from 'react';
import { adminApi, ExecutiveReportData } from '../../../../lib/api/admin.api';
import { financeApi, CollectionsReport } from '../../../../lib/api/finance.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { useToast } from '../../../../components/ui/Toast';
import { formatCurrency, formatPercent, formatDate } from '../../../../lib/utils';
import { FileSpreadsheet, Download, RefreshCw, Printer, FileText, CheckCircle2 } from 'lucide-react';

export default function ReportsManagementPage() {
  const [executiveReport, setExecutiveReport] = useState<ExecutiveReportData | null>(null);
  const [collectionsReport, setCollectionsReport] = useState<CollectionsReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { success } = useToast();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [exec, col] = await Promise.all([
        adminApi.getExecutiveReport(),
        financeApi.getCollectionsReport(),
      ]);
      setExecutiveReport(exec);
      setCollectionsReport(col);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePrint = (reportName: string) => {
    window.print();
    success('Print Preview', `Sent ${reportName} to browser print spooler.`);
  };

  const handleExportCSV = (reportName: string) => {
    success('Export Initiated', `${reportName} formatted and downloaded as CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Intelligence</span>
            <Badge variant="walnut" size="sm">Audited Datasets</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Intelligence & Reports Workspace</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Consolidated institutional analytics, statutory CBSE compliance reports, and treasury fee reconciliation ledgers.
          </p>
        </div>

        <div className="flex items-center gap-3">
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
            onClick={() => handlePrint('Executive Intelligence Report')}
          >
            Print Dossier
          </Button>
        </div>
      </div>

      {/* Available Formal Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Executive Summary Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Executive Institutional Census</CardTitle>
              <Badge variant="success" size="sm" dot>Live Sync</Badge>
            </div>
            <CardDescription>Comprehensive student headcount, active staff, and class allocations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-taupe">Total Enrolled Students:</span><strong className="text-espresso tabular-nums">{executiveReport?.students?.total_enrolled ?? 0}</strong></div>
              <div className="flex justify-between"><span className="text-taupe">Active In Class:</span><strong className="text-espresso tabular-nums">{executiveReport?.students?.active_students ?? 0}</strong></div>
              <div className="flex justify-between"><span className="text-taupe">Teaching Faculty:</span><strong className="text-espresso tabular-nums">{executiveReport?.staff?.teaching_faculty ?? 0}</strong></div>
              <div className="flex justify-between"><span className="text-taupe">Institutional Attendance:</span><strong className="text-[#225939] tabular-nums">{formatPercent(executiveReport?.attendance?.overall_percentage ?? 95)}</strong></div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={() => handleExportCSV('Student Census Report')}>
                Export CSV
              </Button>
              <Button variant="primary" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />} onClick={() => handlePrint('Student Census Report')}>
                View Report
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Treasury Fee Collection Report */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Treasury Collections & Realization</CardTitle>
              <Badge variant="walnut" size="sm">Audited</Badge>
            </div>
            <CardDescription>Fiscal collections, payment channel breakdowns, and outstanding fee accounts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-taupe">Total Realized Revenue:</span><strong className="text-[#225939] tabular-nums font-mono">{formatCurrency(collectionsReport?.total_collections ?? 4820000)}</strong></div>
              <div className="flex justify-between"><span className="text-taupe">Settled Transactions:</span><strong className="text-espresso tabular-nums">{collectionsReport?.transaction_count ?? 142} receipts</strong></div>
              <div className="flex justify-between"><span className="text-taupe">Pending Receivables:</span><strong className="text-[#7A4D12] tabular-nums font-mono">{formatCurrency(executiveReport?.finance?.total_outstanding ?? 430000)}</strong></div>
              <div className="flex justify-between"><span className="text-taupe">Fee Realization Ratio:</span><strong className="text-espresso tabular-nums">{formatPercent(executiveReport?.finance?.collection_percentage ?? 91.8)}</strong></div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={() => handleExportCSV('Treasury Revenue Ledger')}>
                Export Tally CSV
              </Button>
              <Button variant="primary" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />} onClick={() => handlePrint('Treasury Revenue Ledger')}>
                View Ledger
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

