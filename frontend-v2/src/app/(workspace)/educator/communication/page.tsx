'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { teacherApi } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Input } from '../../../../components/ui/Input';
import { Modal } from '../../../../components/ui/Modal';
import { Megaphone, Search, RefreshCw, Calendar, Tag, User } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function EducatorCommunicationPage() {
  const [announcements, setAnnouncements] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedNotice, setSelectedNotice] = useState<Record<string, unknown> | null>(null);

  const loadAnnouncements = async () => {
    setIsLoading(true);
    try {
      const data = await teacherApi.getAnnouncements();
      setAnnouncements(data);
    } catch (err) {
      console.error('Failed to load announcements:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    announcements.forEach(a => {
      if (a.category) set.add(String(a.category));
    });
    return Array.from(set);
  }, [announcements]);

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter(item => {
      const title = String(item.title || '').toLowerCase();
      const content = String(item.content || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch = title.includes(q) || content.includes(q);
      const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [announcements, searchQuery, categoryFilter]);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Notice Subject',
      render: row => (
        <div>
          <div className="font-semibold text-espresso text-sm">{String(row.title || 'Untitled')}</div>
          <div className="text-xs text-taupe line-clamp-1 max-w-md">{String(row.content || '')}</div>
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
      key: 'priority',
      header: 'Priority',
      render: row => {
        const p = String(row.priority || '').toUpperCase();
        if (p === 'HIGH' || p === 'URGENT') return <Badge variant="error" size="sm">Urgent</Badge>;
        if (p === 'MEDIUM') return <Badge variant="warning" size="sm">Important</Badge>;
        return <Badge variant="neutral" size="sm">Normal</Badge>;
      },
    },
    {
      key: 'date',
      header: 'Published Date',
      render: row => (
        <span className="text-xs font-mono text-taupeMuted">
          {row.published_at || row.created_at ? formatDate(String(row.published_at || row.created_at)) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Circular',
      align: 'right',
      render: row => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedNotice(row)}
        >
          Read Full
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Faculty Bulletins</span>
            <Badge variant="walnut" size="sm" dot>Official Circulars</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Staff Notices & Announcements</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Institutional announcements, academic calendar updates, examination directives, and faculty circulars.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadAnnouncements}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Notice Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>School Notices & Directives</CardTitle>
              <CardDescription>All circulars relevant to teaching staff and campus operations</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-48 sm:w-64">
                <Input
                  placeholder="Search notices..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-taupeMuted" />}
                />
              </div>
              <select
                aria-label="Filter notices by category"
                className="text-xs bg-surface-white border border-sandstone rounded-xl px-3 py-2 text-espresso focus:outline-none focus:ring-2 focus:ring-walnut/20"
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
            data={filteredAnnouncements}
            columns={columns}
            keyExtractor={row => String(row.id || Math.random())}
            isLoading={isLoading}
            emptyMessage="No notices found."
          />
        </CardContent>
      </Card>

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <Modal
          isOpen={!!selectedNotice}
          onClose={() => setSelectedNotice(null)}
          title={String(selectedNotice.title || 'Official Circular')}
          description={`Issued by ${selectedNotice.author_name || 'Academic Administration'} on ${
            selectedNotice.published_at || selectedNotice.created_at
              ? formatDate(String(selectedNotice.published_at || selectedNotice.created_at))
              : 'Recent'
          }`}
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="walnut" size="sm">Category: {String(selectedNotice.category || 'General')}</Badge>
              <Badge variant="neutral" size="sm">Target: {String(selectedNotice.target_audience || 'Faculty')}</Badge>
            </div>

            <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
              <p className="text-espresso text-sm leading-relaxed whitespace-pre-wrap">
                {String(selectedNotice.content || '')}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedNotice(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
