'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { systemApi, SystemUser } from '../../../../lib/api/system.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { Users, Search, RefreshCw, Mail, Phone, BookOpen, UserCheck } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function TeachersManagementPage() {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadFaculty = async () => {
    setIsLoading(true);
    try {
      const allUsers = await systemApi.getUsers();
      // Filter for faculty / staff or users with teacher/coordinator roles
      setUsers(allUsers);
    } catch (err) {
      console.error('Failed to load faculty:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFaculty();
  }, []);

  const facultyMembers = useMemo(() => {
    return users.filter(u => {
      const isFaculty = u.roles?.some(r =>
        ['teacher', 'class_teacher', 'principal', 'academic_coordinator', 'school_admin'].includes(r.slug)
      );
      if (!isFaculty) return false;

      const name = `${u.first_name || ''} ${u.last_name || ''} ${u.username}`.toLowerCase();
      const q = searchQuery.toLowerCase();
      return !q || name.includes(q);
    });
  }, [users, searchQuery]);

  const columns: Column<SystemUser>[] = [
    {
      key: 'name',
      header: 'Faculty Member',
      render: row => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-walnut text-white flex items-center justify-center font-bold text-xs">
            {(row.first_name || row.username).charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-espresso">
              {row.first_name ? `${row.first_name} ${row.last_name}` : row.username}
            </div>
            <div className="text-[11px] text-taupe flex items-center gap-1">
              <Mail className="w-3 h-3 text-taupeMuted" /> {row.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Assigned Role',
      render: row => (
        <div className="flex flex-wrap gap-1">
          {row.roles?.map(r => (
            <Badge key={r.id} variant="walnut" size="sm">
              {r.name}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Account Status',
      render: row => (
        <Badge variant={row.is_active ? 'success' : 'neutral'} size="sm" dot>
          {row.is_active ? 'Active Faculty' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Joined Date',
      align: 'right',
      render: row => <span className="text-xs text-taupeMuted">{formatDate(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Roster</span>
            <Badge variant="walnut" size="sm">
              {facultyMembers.length} Teaching Staff
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Faculty & Staff Directory</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage teaching faculty, coordinators, class teachers, and academic personnel assignments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadFaculty}
          >
            Refresh
          </Button>
        </div>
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
        data={facultyMembers}
        keyExtractor={row => row.id}
        isLoading={isLoading}
      />
    </div>
  );
}

