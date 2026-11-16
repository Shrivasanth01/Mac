'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { principalApi } from '../../../../lib/api/principal.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Modal } from '../../../../components/ui/Modal';
import { Bell, Search, RefreshCw, Calendar, Send, User, Tag } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function PrincipalAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedNotice, setSelectedNotice] = useState<Record<string, unknown> | null>(null);

  const loadAnnouncements = async () => {
    setIsLoading(true);
    try {
      const data = await principalApi.getAnnouncements();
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
      const query = searchQuery.toLowerCase();
      const matchesSearch = title.includes(query) || content.includes(query);
      const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [announcements, searchQuery, categoryFilter]);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'title',
      header: 'Subject & Synopsis',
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
      key: 'target_audience',
      header: 'Target Audience',
      render: row => (
        <span className="text-xs text-espresso font-medium">
          {String(row.target_audience || 'All School')}
        </span>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: row => {
        const p = String(row.priority || '').toUpperCase();
        if (p === 'HIGH' || p === 'URGENT') return <Badge variant="error" size="sm">Urgent</Badge>;
        if (p === 'MEDIUM') return <Badge variant="warning" size="sm">Medium</Badge>;
        return <Badge variant="neutral" size="sm">Normal</Badge>;
      },
    },
    {
      key: 'date',
      header: 'Published Date',
      render: row => (
        <span className="text-xs text-taupeMuted font-mono">
          {row.published_at || row.created_at ? formatDate(String(row.published_at || row.created_at)) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'View',
      align: 'right',
      render: row => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedNotice(row)}
        >
          Read Circular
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Communications</span>
            <Badge variant="walnut" size="sm" dot>Official Circulars</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Circulars & Announcements</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            School-wide bulletins, academic directives, faculty notices, and parent communications.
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
            Refresh Bulletins
          </Button>
        </div>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Official Bulletins & Circulars</CardTitle>
              <CardDescription>Published directives across all departments and grade levels</CardDescription>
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
          description={`Published on ${selectedNotice.published_at || selectedNotice.created_at ? formatDate(String(selectedNotice.published_at || selectedNotice.created_at)) : 'Today'}`}
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="walnut" size="sm">Category: {String(selectedNotice.category || 'General')}</Badge>
              <Badge variant="neutral" size="sm">Audience: {String(selectedNotice.target_audience || 'All')}</Badge>
              <Badge variant="neutral" size="sm">Author: {String(selectedNotice.author_name || 'Administration')}</Badge>
            </div>

            <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
              <p className="text-espresso text-sm leading-relaxed whitespace-pre-wrap">
                {String(selectedNotice.content || '')}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedNotice(null)}>
                Dismiss
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
