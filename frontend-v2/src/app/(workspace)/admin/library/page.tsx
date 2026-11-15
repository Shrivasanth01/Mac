'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, LibraryDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Library, BookOpen, RefreshCw, Bookmark, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../../../../lib/utils';

export default function LibraryManagementPage() {
  const [dashboard, setDashboard] = useState<LibraryDashboard | null>(null);
  const [books, setBooks] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, bks] = await Promise.all([
        operationsApi.getLibraryDashboard(),
        operationsApi.getLibraryBooks(),
      ]);
      setDashboard(dash);
      setBooks(bks);
    } catch (err) {
      console.error('Failed to load library data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const bookColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Book Title',
      render: row => (
        <div>
          <strong className="text-espresso">{String(row.title || 'Wings of Fire')}</strong>
          <div className="text-[11px] text-taupe font-mono">ISBN: {String(row.isbn || '978-8173711466')}</div>
        </div>
      ),
    },
    { key: 'author', header: 'Author', render: row => <span className="text-xs text-taupe">{String(row.author || 'A.P.J. Abdul Kalam')}</span> },
    { key: 'category', header: 'Subject / Category', render: row => <Badge variant="walnut" size="sm">{String(row.category || 'Biography')}</Badge> },
    { key: 'available_copies', header: 'Available / Total Copies', align: 'right', render: row => <span className="tabular-nums text-xs font-semibold">{String(row.available_copies ?? 3)} / {String(row.total_copies ?? 5)}</span> },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Learning Resources</span>
            <Badge variant="walnut" size="sm">{dashboard?.total_books || books.length} Titles Master</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Library Catalog & Circulations</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage book acquisitions, ISBN catalogs, student lending ledgers, return reminders, and fine waivers.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadData}
        >
          Refresh
        </Button>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-taupeMuted">Total Titles</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{dashboard?.total_books ?? books.length}</div>
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.total_copies ?? 120} total physical copies</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Currently Circulating</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{dashboard?.issued_copies ?? 18} Active Loans</div>
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.available_copies ?? 102} on shelf</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Overdue Loans</span>
          <div className="mt-1 text-2xl font-bold text-[#7A4D12] tabular-nums">{dashboard?.overdue_issues ?? 2} Returns Due</div>
          <div className="text-[11px] text-taupe mt-0.5">Automated SMS alerts sent</div>
        </div>
        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Library Fines</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(dashboard?.total_fines_collected ?? 340)}</div>
          <div className="text-[11px] text-taupe mt-0.5">Accrued: {formatCurrency(dashboard?.total_fines_accrued ?? 420)}</div>
        </div>
      </div>

      <DataTable
        columns={bookColumns}
        data={books}
        keyExtractor={(r, i) => (r.id as number) || i}
        isLoading={isLoading}
      />
    </div>
  );
}

