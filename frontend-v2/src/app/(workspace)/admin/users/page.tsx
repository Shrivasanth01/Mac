'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { systemApi, SystemUser } from '../../../../lib/api/system.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { UserCog, Search, RefreshCw, Mail, ShieldAlert, Key } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function UsersManagementPage() {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await systemApi.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const name = `${u.first_name || ''} ${u.last_name || ''} ${u.username} ${u.email}`.toLowerCase();
      const q = searchQuery.toLowerCase();
      return !q || name.includes(q);
    });
  }, [users, searchQuery]);

  const columns: Column<SystemUser>[] = [
    {
      key: 'username',
      header: 'Account Identity',
      render: row => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-walnut text-white flex items-center justify-center font-bold text-xs">
            {row.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-espresso">{row.username}</div>
            <div className="text-[11px] text-taupe flex items-center gap-1 font-mono">
              <Mail className="w-3 h-3 text-taupeMuted" /> {row.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'name',
      header: 'Full Legal Name',
      render: row => (
        <span className="text-xs text-espresso font-medium">
          {row.first_name ? `${row.first_name} ${row.last_name}` : '—'}
        </span>
      ),
    },
    {
      key: 'roles',
      header: 'Authorizations / Roles',
      render: row => (
        <div className="flex flex-wrap gap-1">
          {row.roles?.map(r => (
            <Badge key={r.id} variant="walnut" size="sm">
              {r.name}
            </Badge>
          ))}
          {row.is_superuser && (
            <Badge variant="error" size="sm">Superuser</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Account State',
      render: row => (
        <Badge variant={row.is_active ? 'success' : 'neutral'} size="sm" dot>
          {row.is_active ? 'Active' : 'Suspended'}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Created On',
      align: 'right',
      render: row => <span className="text-xs text-taupeMuted">{formatDate(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">System Administration</span>
            <Badge variant="walnut" size="sm">{users.length} Registered Accounts</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">User Account Governance</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Manage authenticated personnel accounts, institutional email identities, and administrative rights.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadUsers}
        >
          Refresh
        </Button>
      </div>

      <div className="flex items-center justify-between bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search accounts by username or email…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredUsers}
        keyExtractor={row => row.id}
        isLoading={isLoading}
      />
    </div>
  );
}

