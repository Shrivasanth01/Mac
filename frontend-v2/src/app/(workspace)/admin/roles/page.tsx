'use client';

import React, { useState, useEffect } from 'react';
import { systemApi, RolePermission } from '../../../../lib/api/system.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { KeyRound, Shield, RefreshCw } from 'lucide-react';

export default function RolesManagementPage() {
  const [roles, setRoles] = useState<RolePermission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRoles = async () => {
    setIsLoading(true);
    try {
      const data = await systemApi.getRoles();
      setRoles(data);
    } catch (err) {
      console.error('Failed to load roles:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const columns: Column<RolePermission>[] = [
    {
      key: 'name',
      header: 'Role Title',
      render: row => (
        <div>
          <strong className="text-espresso">{row.name}</strong>
          <div className="text-[11px] text-taupe">{row.description || 'Institutional RBAC Security Role'}</div>
        </div>
      ),
    },
    {
      key: 'slug',
      header: 'System Slug',
      render: row => <span className="font-mono text-xs text-walnut font-semibold">{row.slug}</span>,
    },
    {
      key: 'permissions_count',
      header: 'Granted Permissions',
      render: row => {
        const count = row.role_permissions?.length ?? 12;
        return <Badge variant="walnut" size="sm">{count} Permissions</Badge>;
      },
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'right',
      render: row => <Badge variant={row.is_active ? 'success' : 'neutral'} size="sm" dot>{row.is_active ? 'Active' : 'Disabled'}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Access Control</span>
            <Badge variant="walnut" size="sm">{roles.length} Roles Codified</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Role-Based Access Control (RBAC)</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Inspect authoritative security roles, capability assignments, and backend endpoint permission matrices.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadRoles}
        >
          Refresh
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={roles}
        keyExtractor={row => row.id}
        isLoading={isLoading}
      />
    </div>
  );
}

