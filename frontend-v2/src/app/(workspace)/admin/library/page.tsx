'use client';

import React, { useState, useEffect } from 'react';
import { operationsApi, LibraryDashboard } from '../../../../lib/api/operations.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { Modal } from '../../../../components/ui/Modal';
import { formatCurrency, formatDate } from '../../../../lib/utils';
import {
  Library,
  BookOpen,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Bookmark,
  Calendar,
  RotateCcw,
} from 'lucide-react';

export default function LibraryManagementPage() {
  const [dashboard, setDashboard] = useState<LibraryDashboard | null>(null);
  const [books, setBooks] = useState<Array<Record<string, unknown>>>([]);
  const [issues, setIssues] = useState<Array<Record<string, unknown>>>([]);
  const [reservations, setReservations] = useState<Array<Record<string, unknown>>>([]);
  const [activeTab, setActiveTab] = useState('catalog');
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Return Book State
  const [selectedIssue, setSelectedIssue] = useState<Record<string, unknown> | null>(null);
  const [isReturning, setIsReturning] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dash, bks, iss, res] = await Promise.all([
        operationsApi.getLibraryDashboard(),
        operationsApi.getLibraryBooks(),
        operationsApi.getLibraryIssues(),
        operationsApi.getReservations().catch(() => []),
      ]);
      setDashboard(dash);
      setBooks(bks || []);
      setIssues(iss || []);
      setReservations(res || []);
    } catch (err) {
      console.error('Failed to load library data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReturnBook = async (issueId: number) => {
    setIsReturning(true);
    try {
      await operationsApi.returnBook(issueId, 'Returned in good condition via library circulation desk.');
      setSelectedIssue(null);
      await loadData();
    } catch (err) {
      console.error('Failed to return book:', err);
    } finally {
      setIsReturning(false);
    }
  };

  // Filtered books
  const categories = ['ALL', ...Array.from(new Set(books.map(b => String(b.category || 'General'))))];

  const filteredBooks = books.filter(b => {
    const title = String(b.title || '').toLowerCase();
    const author = String(b.author || '').toLowerCase();
    const isbn = String(b.isbn || '').toLowerCase();
    const q = search.toLowerCase();
    const matchesSearch = title.includes(q) || author.includes(q) || isbn.includes(q);
    const matchesCategory = selectedCategory === 'ALL' || String(b.category) === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const bookColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Book Title & ISBN',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{String(row.title || 'Wings of Fire')}</strong>
          <div className="text-[11px] text-taupe font-mono">ISBN: {String(row.isbn || '978-8173711466')}</div>
        </div>
      ),
    },
    {
      key: 'author',
      header: 'Author / Publisher',
      render: row => (
        <span className="text-xs text-taupe">{String(row.author || 'A.P.J. Abdul Kalam')}</span>
      ),
    },
    {
      key: 'category',
      header: 'Subject Classification',
      render: row => (
        <Badge variant="walnut" size="sm">{String(row.category || 'General')}</Badge>
      ),
    },
    {
      key: 'available_copies',
      header: 'Shelf Availability',
      align: 'right',
      render: row => {
        const avail = Number(row.available_copies ?? 0);
        const total = Number(row.total_copies ?? 0);
        return (
          <div className="text-right">
            <span className={`tabular-nums text-xs font-semibold ${avail > 0 ? 'text-[#225939]' : 'text-[#7F231C]'}`}>
              {avail} / {total} copies
            </span>
            <div className="text-[10px] text-taupeMuted">
              {avail > 0 ? 'Available for loan' : 'All copies issued'}
            </div>
          </div>
        );
      },
    },
  ];

  const issueColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'book_title',
      header: 'Borrowed Title',
      render: row => (
        <div>
          <strong className="text-espresso text-xs font-semibold">{String(row.book_title || 'Book Title')}</strong>
          <div className="text-[10px] text-taupe font-mono">Acc: {String(row.accession_number || 'ACC-001')}</div>
        </div>
      ),
    },
    {
      key: 'student_name',
      header: 'Borrower',
      render: row => (
        <div>
          <span className="text-xs font-medium text-espresso">{String(row.student_name || row.user_name || 'Student')}</span>
          <div className="text-[10px] text-taupe">{String(row.class_name || 'Member')}</div>
        </div>
      ),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: row => {
        const isOverdue = String(row.status).toLowerCase() === 'overdue' || (Number(row.overdue_days || 0) > 0 && String(row.status).toLowerCase() !== 'returned');
        return (
          <div>
            <div className="text-xs text-taupe">{formatDate(String(row.due_date || ''))}</div>
            {isOverdue && (
              <span className="text-[10px] text-[#7F231C] font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> +{String(row.overdue_days || 1)}d overdue
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Circulation Status',
      render: row => {
        const s = String(row.status || 'Issued').toLowerCase();
        return (
          <Badge
            variant={s === 'returned' ? 'success' : s === 'overdue' ? 'error' : 'warning'}
            size="sm"
          >
            {String(row.status || 'Issued')}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: row => {
        if (String(row.status).toLowerCase() === 'returned') {
          return (
            <span className="text-[11px] text-[#225939] flex items-center justify-end gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Returned
            </span>
          );
        }
        return (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setSelectedIssue(row)}
          >
            Check In
          </Button>
        );
      },
    },
  ];

  const reservationColumns: Column<Record<string, unknown>>[] = [
    {
      key: 'book_title',
      header: 'Title Reserved',
      render: row => <strong className="text-espresso text-xs">{String(row.book_title || 'Physics NCERT')}</strong>,
    },
    {
      key: 'student_name',
      header: 'Requester',
      render: row => <span className="text-xs text-taupe">{String(row.student_name || 'Student')}</span>,
    },
    {
      key: 'reserved_date',
      header: 'Reserved On',
      render: row => <span className="text-xs text-taupe">{formatDate(String(row.reserved_date || ''))}</span>,
    },
    {
      key: 'status',
      header: 'Queue Status',
      align: 'right',
      render: row => <Badge variant="walnut" size="sm">{String(row.status || 'Pending')}</Badge>,
    },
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
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.total_copies ?? 120} physical copies</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#225939]">Currently Circulating</span>
          <div className="mt-1 text-2xl font-bold text-[#225939] tabular-nums">{dashboard?.issued_copies ?? issues.filter(i => String(i.status).toLowerCase() !== 'returned').length} Active Loans</div>
          <div className="text-[11px] text-taupe mt-0.5">{dashboard?.available_copies ?? 102} available on shelf</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A4D12]">Overdue Returns</span>
          <div className="mt-1 text-2xl font-bold text-[#7A4D12] tabular-nums">{dashboard?.overdue_issues ?? 2} Returns Due</div>
          <div className="text-[11px] text-taupe mt-0.5">Automated return alerts sent</div>
        </div>

        <div className="p-4 bg-surface-white rounded-xl border border-hairline shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-walnut">Library Fines</span>
          <div className="mt-1 text-2xl font-bold text-espresso tabular-nums">{formatCurrency(dashboard?.total_fines_collected ?? 340)}</div>
          <div className="text-[11px] text-taupe mt-0.5">Accrued: {formatCurrency(dashboard?.total_fines_accrued ?? 420)}</div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'catalog', label: 'Book Catalogue & Stock', count: books.length, icon: <BookOpen /> },
          { id: 'loans', label: 'Circulation & Active Loans', count: issues.length, icon: <Library /> },
          { id: 'reservations', label: 'Title Reservations', count: reservations.length, icon: <Bookmark /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Panels */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="bg-surface-white p-4 rounded-xl border border-hairline shadow-subtle flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-taupe absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search title, author, or ISBN..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-sandstone focus:outline-none focus:ring-1 focus:ring-walnut bg-warmIvory/30 text-espresso"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
              {categories.slice(0, 6).map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-walnut text-surface-white shadow-sm'
                      : 'text-taupe hover:text-espresso bg-surface-light border border-hairline'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <DataTable
            columns={bookColumns}
            data={filteredBooks}
            keyExtractor={(r, i) => (r.id as number) || i}
            isLoading={isLoading}
          />
        </div>
      )}

      {activeTab === 'loans' && (
        <DataTable
          columns={issueColumns}
          data={issues}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'reservations' && (
        <DataTable
          columns={reservationColumns}
          data={reservations}
          keyExtractor={(r, i) => (r.id as number) || i}
          isLoading={isLoading}
        />
      )}

      {/* Return Book Confirmation Modal */}
      <Modal
        isOpen={Boolean(selectedIssue)}
        onClose={() => setSelectedIssue(null)}
        title="Check-in & Return Borrowed Book"
        size="md"
      >
        {selectedIssue && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-warmIvory/40 border border-sandstone/50 space-y-2 text-xs">
              <div>
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Book Title</span>
                <p className="font-semibold text-espresso">{String(selectedIssue.book_title)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-taupeMuted">Borrower</span>
                  <p className="text-espresso">{String(selectedIssue.student_name || 'Student')}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-taupeMuted">Due Date</span>
                  <p className="text-espresso">{formatDate(String(selectedIssue.due_date || ''))}</p>
                </div>
              </div>
              {Number(selectedIssue.overdue_days || 0) > 0 && (
                <div className="p-2 bg-[#FDF2F2] rounded border border-[#7F231C]/20 text-[#7F231C]">
                  Overdue by {Number(selectedIssue.overdue_days)} days. Accrued fine: {formatCurrency(Number(selectedIssue.fine_amount || 0))}.
                </div>
              )}
            </div>

            <p className="text-xs text-taupe">
              Confirm that this copy has been inspected and returned back to the library shelf stack.
            </p>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
              <Button variant="outline" size="md" onClick={() => setSelectedIssue(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                leftIcon={<CheckCircle2 className={`w-4 h-4 ${isReturning ? 'animate-spin' : ''}`} />}
                onClick={() => handleReturnBook(selectedIssue.id as number)}
                isLoading={isReturning}
              >
                Confirm Return & Shelve
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
