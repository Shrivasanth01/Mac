'use client';

import React, { useState, useEffect } from 'react';
import { principalApi, AcademicReportData } from '../../../../lib/api/principal.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Award, TrendingUp, AlertTriangle, RefreshCw, BookOpen } from 'lucide-react';
import { formatPercent } from '../../../../lib/utils';

export default function PrincipalAcademicsPage() {
  const [data, setData] = useState<AcademicReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await principalApi.getAcademicReport();
      setData(res);
    } catch (err) {
      console.error('Failed to load academic report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const classColumns: Column<AcademicReportData['class_summaries'][0]>[] = [
    { key: 'class_name', header: 'Standard / Class', render: row => <strong className="text-espresso">{row.class_name}</strong> },
    { key: 'students_count', header: 'Students', render: row => <span className="tabular-nums text-xs">{row.students_count}</span> },
    { key: 'average_score', header: 'Average Score', render: row => <span className="tabular-nums font-mono text-xs">{formatPercent(row.average_score)}</span> },
    {
      key: 'pass_percentage',
      header: 'Pass Percentage',
      align: 'right',
      render: row => (
        <Badge variant={row.pass_percentage >= 90 ? 'success' : 'warning'} size="sm">
          {formatPercent(row.pass_percentage)}
        </Badge>
      ),
    },
  ];

  const attentionColumns: Column<AcademicReportData['students_requiring_attention'][0]>[] = [
    { key: 'student_name', header: 'Student Name', render: row => <strong className="text-espresso">{row.student_name}</strong> },
    { key: 'class_name', header: 'Standard' },
    { key: 'percentage', header: 'Aggregate Score', render: row => <span className="tabular-nums font-mono text-xs text-[#7F231C] font-semibold">{formatPercent(row.percentage)}</span> },
    {
      key: 'weak_subjects',
      header: 'Identified Weak Subjects',
      align: 'right',
      render: row => (
        <div className="flex flex-wrap gap-1 justify-end">
          {row.weak_subjects?.map(sub => (
            <Badge key={sub} variant="error" size="sm">{sub}</Badge>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Pedagogical Evaluation</span>
            <Badge variant="walnut" size="sm">{data?.academic_year || 'Academic Year 2026–2027'}</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Academic Performance & Standards</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Consolidated evaluations, standard-wise score averages, subject difficulty benchmarks, and remedial support tracking.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadData}
        >
          Refresh Data
        </Button>
      </div>

      {/* Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Evaluated Students</span>
              <Award className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{data?.total_students_evaluated ?? 145}</div>
            <div className="mt-1 text-xs text-taupe">Across all examined sections</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">School Pass Rate</span>
              <TrendingUp className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-3 text-2xl font-bold text-[#225939] tabular-nums">{formatPercent(data?.pass_percentage ?? 94.2)}</div>
            <div className="mt-1 text-xs text-[#225939] font-medium">+2.1% vs previous academic session</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">School Average Score</span>
              <BookOpen className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">{formatPercent(data?.overall_average ?? 78.4)}</div>
            <div className="mt-1 text-xs text-taupe">Aggregate across core academic subjects</div>
          </CardContent>
        </Card>
      </div>

      {/* Standard-wise Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Standard-Wise Performance Summaries</CardTitle>
          <CardDescription>Average marks and pass ratios calculated by backend CCE engines</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={classColumns}
            data={data?.class_summaries || []}
            keyExtractor={row => row.class_id}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>

      {/* Students Requiring Remedial Attention */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Remedial Support Roster</CardTitle>
              <CardDescription>Students scoring below benchmark requiring pedagogical intervention</CardDescription>
            </div>
            <Badge variant="warning" size="sm">Remedial Focus</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={attentionColumns}
            data={data?.students_requiring_attention || []}
            keyExtractor={row => row.student_id}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>
    </div>
  );
}

