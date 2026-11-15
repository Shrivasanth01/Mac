'use client';

import React from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { CircleDollarSign, Banknote, ArrowDownRight, ShoppingBag, Plus, FileSpreadsheet } from 'lucide-react';
import { formatCurrency, formatPercent } from '../../../lib/utils';

export default function FinanceWorkspacePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Treasury & Bursar</span>
            <Badge variant="walnut" size="sm" dot>Audited</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso">
            Treasury Overview • {user?.first_name || user?.username || 'Finance Staff'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Manage student fee collections, cash flow reconciliations, vendor purchase orders, and expenditure vouchers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="md" leftIcon={<FileSpreadsheet className="w-4 h-4" />}>
            Export Tally Ledger
          </Button>
          <Button variant="primary" size="md" leftIcon={<Plus className="w-4 h-4" />}>
            Record Fee Payment
          </Button>
        </div>
      </div>

      {/* Financial Health Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Collected Fees</span>
              <Banknote className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(4820000)}</div>
            <div className="mt-1 text-xs text-[#225939] font-medium">+12.4% vs FY2025</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Pending Receivables</span>
              <CircleDollarSign className="w-4 h-4 text-[#7A4D12]" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(430000)}</div>
            <div className="mt-1 text-xs text-taupe">8.2% total billing uncollected</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Operating Expenses</span>
              <ArrowDownRight className="w-4 h-4 text-[#7F231C]" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(1450000)}</div>
            <div className="mt-1 text-xs text-taupe">Payroll, Utilities & Maintenance</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Net Cash Position</span>
              <ShoppingBag className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(3370000)}</div>
            <div className="mt-1 text-xs text-[#225939] font-medium">Reconciled with HDFC Bank A/C</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

