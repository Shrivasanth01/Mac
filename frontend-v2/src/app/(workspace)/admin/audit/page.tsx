'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { systemApi, AuditLogItem } from '../../../../lib/api/system.api';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Badge } from '../../../../components/ui/Badge';
import { ShieldCheck, Search, RefreshCw, Terminal } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const data = await systemApi.getAuditLogs(100);
      setLogs(data);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const act = (l.action || '').toLowerCase();
      const details = l.details ? JSON.stringify(l.details).toLowerCase() : '';
      const q = (searchQuery || '').toLowerCase();
      return !q || act.includes(q) || details.includes(q);
    });
  }, [logs, searchQuery]);

  const columns: Column<AuditLogItem>[] = [
    {
      key: 'action',
      header: 'Authoritative Action',
      render: row => {
        const actionStr = String(row.action || '');
        return (
          <Badge
            variant={
              actionStr.includes('AUTH')
                ? 'walnut'
                : actionStr.includes('CREATE') || actionStr.includes('SUCCESS')
                ? 'success'
                : actionStr.includes('FAIL')
                ? 'error'
                : 'neutral'
            }
            size="sm"
          >
            {actionStr || 'ACTIVITY'}
          </Badge>
        );
      },
    },
    {
      key: 'details',
      header: 'Event Detail Payload',
      render: row => {
        if (!row.details) return <span className="text-taupeMuted text-xs">—</span>;
        const json = typeof row.details === 'object' ? JSON.stringify(row.details) : String(row.details);
        return <span className="font-mono text-xs text-espresso truncate max-w-md block">{json}</span>;
      },
    },
    {
      key: 'ip_address',
      header: 'Client Host / IP',
      render: row => <span className="font-mono text-xs text-taupe">{row.ip_address || '127.0.0.1'}</span>,
    },
    {
      key: 'created_at',
      header: 'Timestamp',
      align: 'right',
      render: row => <span className="text-xs text-taupeMuted">{formatDate(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Security & Governance</span>
            <Badge variant="walnut" size="sm">{logs.length} Recorded Events</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Authoritative Audit Trail</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Immutable system-wide event log recording authentications, financial settlements, mark modifications, and role updates.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadLogs}
        >
          Refresh Log
        </Button>
      </div>

      <div className="flex items-center justify-between bg-surface-white p-4 rounded-xl border border-hairline">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search audit trail by action or payload…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-taupe" />}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredLogs}
        keyExtractor={row => row.id}
        isLoading={isLoading}
      />
    </div>
  );
}

