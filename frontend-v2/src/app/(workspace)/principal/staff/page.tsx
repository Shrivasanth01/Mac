'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { principalApi } from '../../../../lib/api/principal.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Users, Search, RefreshCw, Mail, BookOpen } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function PrincipalStaffPage() {
  const [staff, setStaff] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadStaff = async () => {
    setIsLoading(true);
    try {
      const allUsers = await principalApi.getStaff();
      // Filter for teaching faculty / staff
      const faculty = allUsers.filter(u => {
        const roles = (u.roles as Array<{ slug: string }>) || [];
        return roles.some(r => ['teacher', 'class_teacher', 'academic_coordinator'].includes(r.slug));
      });
      setStaff(faculty.length > 0 ? faculty : allUsers);
    } catch (err) {
      console.error('Failed to load faculty:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const filteredStaff = useMemo(() => {
    return staff.filter(s => {
      const name = `${s.first_name || ''} ${s.last_name || ''} ${s.username || ''}`.toLowerCase();
      const email = String(s.email || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      return !q || name.includes(q) || email.includes(q);
    });
  }, [staff, searchQuery]);

  const columns: Column<Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Faculty Member',
      render: row => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-walnut text-white flex items-center justify-center font-bold text-xs">
            {String(row.first_name || row.username || 'T').charAt(0).toUpperCase()}
          </div>
          <div>
            <strong className="text-espresso font-semibold">
              {row.first_name ? `${row.first_name} ${row.last_name}` : String(row.username)}
            </strong>
            <div className="text-[11px] text-taupe flex items-center gap-1 font-mono">
              <Mail className="w-3 h-3 text-taupeMuted" /> {String(row.email)}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Assigned Capacity',
      render: row => {
        const roles = (row.roles as Array<{ name: string }>) || [];
        return (
          <div className="flex flex-wrap gap-1">
            {roles.map(r => (
              <Badge key={r.name} variant="walnut" size="sm">{r.name}</Badge>
            ))}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: row => (
        <Badge variant={row.is_active ? 'success' : 'neutral'} size="sm" dot>
          {row.is_active ? 'Active' : 'On Leave'}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Joined On',
      align: 'right',
      render: row => <span className="text-xs text-taupeMuted">{formatDate(row.created_at as string)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Faculty Governance</span>
            <Badge variant="walnut" size="sm">{filteredStaff.length} Teaching Faculty</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Teaching Faculty & Allocations</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Oversee instructional faculty roster, departmental subject assignments, and pedagogical work distribution.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadStaff}
        >
          Refresh Faculty Roster
        </Button>
      </div>

      <div className="flex items-center justify-between bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search faculty by name or email…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredStaff}
        keyExtractor={(row, i) => (row.id as number) || i}
        isLoading={isLoading}
      />
    </div>
  );
}

