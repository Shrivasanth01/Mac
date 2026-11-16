'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { financeApi, FinanceDashboardData } from '../../../lib/api/finance.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import {
  CircleDollarSign,
  Banknote,
  Receipt,
  CreditCard,
  RefreshCw,
  Plus,
  FileSpreadsheet,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrency, formatPercent, formatDate } from '../../../lib/utils';

export default function FinanceDashboardPage() {
  const [data, setData] = useState<FinanceDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const res = await financeApi.getDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load finance dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const totalAssessed = data?.total_fees_assessed ?? 0;
  const totalCollected = data?.total_fees_collected ?? 0;
  const collectionPct = totalAssessed > 0 ? (totalCollected / totalAssessed) * 100 : 0;
  const outstanding = data?.total_outstanding_balance ?? 0;
  const overdue = data?.total_overdue_balance ?? 0;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Treasury & Bursar</span>
            <Badge variant="walnut" size="sm" dot>Audited</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Treasury Command Center</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Real-time cash flows, student fee collections, aging outstanding dues, and institutional treasury analytics.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadDashboard}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Link href="/finance/collections">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Record Fee Payment
            </Button>
          </Link>
          <Link href="/finance/reports">
            <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}>
              Audit Reports
            </Button>
          </Link>
        </div>
      </div>

      {/* Financial Health KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Total Collected</span>
              <Banknote className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">
              {formatCurrency(totalCollected)}
            </div>
            <div className="text-xs text-taupe mt-1">
              Recovery: <strong className="text-espresso font-mono">{formatPercent(collectionPct)}</strong> of assessed
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Total Assessed</span>
              <Receipt className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">
              {formatCurrency(totalAssessed)}
            </div>
            <div className="text-xs text-taupe mt-1">Gross term receivables</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Outstanding Dues</span>
              <CircleDollarSign className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7A4D12] tabular-nums">
              {formatCurrency(outstanding)}
            </div>
            <div className="text-xs text-taupe mt-1">
              {data?.outstanding_students_count ?? 0} students pending
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Overdue Aging</span>
              <AlertTriangle className="w-4 h-4 text-[#7F231C]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#7F231C] tabular-nums">
              {formatCurrency(overdue)}
            </div>
            <div className="text-xs text-taupe mt-1">
              {data?.overdue_invoices_count ?? 0} past due invoices
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Class-Wise Performance + Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Class-Wise Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Cohort Fee Collection Performance</CardTitle>
                  <CardDescription>Collection efficiency and assessed totals per standard</CardDescription>
                </div>
                <Link href="/finance/invoices">
                  <Button variant="ghost" size="sm">
                    View Invoices
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {(!data?.class_wise_collection || data.class_wise_collection.length === 0) ? (
                <div className="py-8 text-center text-xs text-taupe">No cohort data available.</div>
              ) : (
                <div className="space-y-4">
                  {data.class_wise_collection.map(cls => (
                    <div key={cls.class_name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-espresso">{cls.class_name}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-taupe font-mono">
                            {formatCurrency(cls.total_collected)} / {formatCurrency(cls.total_assessed)}
                          </span>
                          <span className="font-bold text-walnut font-mono tabular-nums">
                            {formatPercent(cls.collection_percentage)}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2 rounded-full bg-sandstone/20 overflow-hidden">
                        <div
                          className="h-full bg-walnut rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, cls.collection_percentage))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Due Invoices */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Due & Overdue Invoices</CardTitle>
              <CardDescription>Accounts nearing or past the settlement deadline</CardDescription>
            </CardHeader>
            <CardContent>
              {(!data?.upcoming_due_invoices || data.upcoming_due_invoices.length === 0) ? (
                <div className="py-6 text-center text-xs text-taupe">No urgent invoices due.</div>
              ) : (
                <div className="divide-y divide-hairline">
                  {data.upcoming_due_invoices.slice(0, 5).map(inv => (
                    <div key={inv.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-espresso">{inv.student_name}</div>
                        <div className="text-[11px] text-taupe font-mono">
                          {inv.invoice_number} • {inv.class_name}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#7A4D12] font-mono tabular-nums">
                          {formatCurrency(inv.balance_amount)}
                        </div>
                        <div className="text-[10px] text-taupeMuted font-mono">
                          Due: {formatDate(inv.due_date)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right (1 col): Payment Methods & Recent Transactions */}
        <div className="space-y-6">
          {/* Payment Method Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Channel Share</CardTitle>
              <CardDescription>Collection breakdown by tender type</CardDescription>
            </CardHeader>
            <CardContent>
              {(!data?.payment_method_breakdown || data.payment_method_breakdown.length === 0) ? (
                <div className="py-6 text-center text-xs text-taupe">No payment records yet.</div>
              ) : (
                <div className="space-y-3">
                  {data.payment_method_breakdown.map(pm => (
                    <div
                      key={pm.method}
                      className="p-3 bg-surface-ground rounded-xl border border-sandstone flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-espresso">{pm.method}</span>
                        <span className="text-[11px] text-taupe block">{pm.count} transactions</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-walnut font-mono tabular-nums block">
                          {formatCurrency(pm.amount)}
                        </span>
                        <span className="text-[10px] text-taupeMuted font-mono">
                          {formatPercent(pm.percentage)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Receipts Stream */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Receipts</CardTitle>
                  <CardDescription>Latest counter payments</CardDescription>
                </div>
                <Link href="/finance/collections">
                  <Button variant="ghost" size="sm">
                    All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {(!data?.recent_payments || data.recent_payments.length === 0) ? (
                <div className="py-6 text-center text-xs text-taupe">No recent payments.</div>
              ) : (
                <div className="divide-y divide-hairline">
                  {data.recent_payments.slice(0, 5).map(pay => (
                    <div key={pay.id} className="py-2.5 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-espresso">{pay.student_name}</div>
                        <div className="text-[10px] text-taupeMuted font-mono">
                          {pay.receipt_number} • {pay.payment_method}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-[#225939] font-mono tabular-nums block">
                          +{formatCurrency(pay.amount)}
                        </span>
                        <span className="text-[10px] text-taupeMuted font-mono">
                          {formatDate(pay.payment_date)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
