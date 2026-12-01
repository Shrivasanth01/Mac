'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { communicationApi, Announcement } from '../../../../lib/api/communication.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Drawer } from '../../../../components/ui/Drawer';
import { useToast } from '../../../../components/ui/Toast';
import { formatDate } from '../../../../lib/utils';
import { Megaphone, Plus, Search, RefreshCw, Trash2, Bell, AlertCircle } from 'lucide-react';

export default function AnnouncementsManagementPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('ALL');

  // Create Announcement Drawer State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    content: '',
    target_audience: 'All',
    priority: 'Normal',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error: toastError } = useToast();

  const loadAnnouncements = async () => {
    setIsLoading(true);
    try {
      const data = await communicationApi.getAnnouncements();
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

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter(a => {
      const title = (a.title || '').toLowerCase();
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch = !q || title.includes(q);
      const matchesAudience = audienceFilter === 'ALL' || (a.target_audience || '').toLowerCase() === (audienceFilter || '').toLowerCase();
      return matchesSearch && matchesAudience;
    });
  }, [announcements, searchQuery, audienceFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title || !createForm.content) {
      toastError('Validation', 'Please provide a title and announcement content.');
      return;
    }

    setIsSubmitting(true);
    try {
      await communicationApi.createAnnouncement(createForm);
      success('Announcement Published', 'Broadcast dispatched to institutional portals.');
      setIsCreateOpen(false);
      setCreateForm({
        title: '',
        content: '',
        target_audience: 'All',
        priority: 'Normal',
      });
      loadAnnouncements();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Publish failed.';
      toastError('Error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    try {
      await communicationApi.deleteAnnouncement(id);
      success('Deleted', 'Announcement removed from notice board.');
      loadAnnouncements();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Delete failed.';
      toastError('Error', msg);
    }
  };

  const columns: Column<Announcement>[] = [
    {
      key: 'title',
      header: 'Announcement Title',
      render: row => (
        <div>
          <strong className="text-espresso">{row.title}</strong>
          <div className="text-[11px] text-taupe mt-0.5 line-clamp-1">{row.content}</div>
        </div>
      ),
    },
    {
      key: 'target_audience',
      header: 'Target Audience',
      render: row => <Badge variant="walnut" size="sm">{row.target_audience}</Badge>,
    },
    {
      key: 'priority',
      header: 'Broadcast Priority',
      render: row => {
        const p = (row.priority || 'Normal').toLowerCase();
        return (
          <Badge
            variant={p === 'high' ? 'error' : p === 'urgent' ? 'warning' : 'neutral'}
            size="sm"
            dot
          >
            {row.priority || 'Normal'}
          </Badge>
        );
      },
    },
    {
      key: 'created_at',
      header: 'Published Date',
      render: row => <span className="text-xs text-taupeMuted">{formatDate(row.created_at)}</span>,
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: row => (
        <button
          onClick={() => handleDelete(row.id)}
          className="p-1.5 rounded-lg text-taupe hover:text-[#7F231C] hover:bg-[#FDF0EE] transition-colors"
          title="Delete announcement"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Campus Communication</span>
            <Badge variant="walnut" size="sm">{announcements.length} Published Bulletins</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Announcements & Bulletins</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Broadcast official notices, holiday circulars, exam schedules, and emergency alerts to specific user communities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadAnnouncements}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            New Broadcast
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search bulletins by title…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {['ALL', 'All', 'Students', 'Teachers', 'Parents'].map(aud => (
            <button
              key={aud}
              onClick={() => setAudienceFilter(aud)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                audienceFilter === aud
                  ? 'bg-walnut text-white font-semibold'
                  : 'bg-sandstoneLight/30 text-taupe hover:text-espresso'
              }`}
            >
              {aud}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredAnnouncements}
        keyExtractor={row => row.id}
        isLoading={isLoading}
      />

      {/* Create Broadcast Drawer */}
      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Broadcast New Announcement"
        description="Publish official communication visible across authorized portal dashboards."
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              onClick={handleCreateSubmit}
            >
              Publish Broadcast
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Notice Title"
            placeholder="e.g. Annual Sports Meet 2026-27 Schedule"
            value={createForm.title}
            onChange={e => setCreateForm({ ...createForm, title: e.target.value })}
            required
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-taupe">Target Audience</label>
            <select
              value={createForm.target_audience}
              onChange={e => setCreateForm({ ...createForm, target_audience: e.target.value })}
              className="w-full bg-white text-espresso text-sm rounded-lg border border-hairline px-3.5 py-2 focus:outline-none focus:border-walnut"
            >
              <option value="All">All School Communities (Campus Wide)</option>
              <option value="Students">Students Only</option>
              <option value="Teachers">Faculty & Teachers Only</option>
              <option value="Parents">Parents & Guardians Only</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-taupe">Priority</label>
            <select
              value={createForm.priority}
              onChange={e => setCreateForm({ ...createForm, priority: e.target.value })}
              className="w-full bg-white text-espresso text-sm rounded-lg border border-hairline px-3.5 py-2 focus:outline-none focus:border-walnut"
            >
              <option value="Normal">Normal Notice</option>
              <option value="High">Important Priority</option>
              <option value="Urgent">Urgent Circular</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-taupe">Content Body</label>
            <textarea
              rows={5}
              placeholder="Enter announcement details, date schedules, instructions..."
              value={createForm.content}
              onChange={e => setCreateForm({ ...createForm, content: e.target.value })}
              className="w-full bg-white text-espresso text-sm rounded-lg border border-hairline p-3 focus:outline-none focus:border-walnut"
              required
            />
          </div>
        </form>
      </Drawer>
    </div>
  );
}

