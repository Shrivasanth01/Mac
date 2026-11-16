'use client';

import React, { useState, useEffect } from 'react';
import { useParent } from '../../../../core/context/ParentContext';
import { parentApi } from '../../../../lib/api/parent.api';
import { StudentResultsData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Award, Printer, RefreshCw, BookOpen, CheckCircle2 } from 'lucide-react';
import { formatPercent, formatDate } from '../../../../lib/utils';

export default function GuardianAcademicsPage() {
  const { selectedChildId, selectedChild } = useParent();
  const [data, setData] = useState<StudentResultsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadResults = async (childId: number) => {
    setIsLoading(true);
    try {
      const res = await parentApi.getChildResults(childId);
      setData(res);
    } catch (err) {
      console.error('Failed to load child results:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChildId) {
      loadResults(selectedChildId);
    }
  }, [selectedChildId]);

  const handlePrint = () => {
    window.print();
  };

  const reportCards = data?.published_report_cards ?? [];
  const subjectMarks = data?.subject_marks ?? [];

  const subjectColumns: Column<StudentResultsData['subject_marks'][0]>[] = [
    {
      key: 'subject_name',
      header: 'Subject & Assessment',
      render: row => (
        <div>
          <div className="font-semibold text-espresso">{row.subject_name}</div>
          <div className="text-xs text-taupe font-mono">{row.examination_name}</div>
        </div>
      ),
    },
    {
      key: 'marks',
      header: 'Marks Obtained',
      render: row => (
        <span className="font-mono text-xs font-bold text-walnut tabular-nums">
          {row.marks_obtained} / {row.max_marks}
        </span>
      ),
    },
    {
      key: 'grade',
      header: 'CBSE Grade',
      render: row => (
        <Badge
          variant={
            ['A1', 'A2', 'B1'].includes(row.grade)
              ? 'success'
              : ['B2', 'C1', 'C2'].includes(row.grade)
              ? 'warning'
              : 'error'
          }
          size="sm"
        >
          {row.grade}
        </Badge>
      ),
    },
    {
      key: 'remarks',
      header: 'Academic Feedback',
      render: row => (
        <span className="text-xs text-taupe">
          {row.remarks || 'Satisfactory academic progress'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Academic Records</span>
            <Badge variant="walnut" size="sm" dot>Published</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Academic Progress & Outcomes — {selectedChild?.full_name || 'Ward'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Published examination scores, CCE subject evaluation, and terminal report card summaries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => selectedChildId && loadResults(selectedChildId)}
            disabled={isLoading || !selectedChildId}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer className="w-3.5 h-3.5" />}
          >
            Print Dossier
          </Button>
        </div>
      </div>

      {/* Published Report Cards */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-walnut">Published Terminal Report Cards</h2>
        {isLoading ? (
          <div className="py-8 text-center text-xs text-taupe">Loading academic results...</div>
        ) : reportCards.length === 0 ? (
          <div className="p-8 text-center text-xs text-taupe bg-surface-white rounded-2xl border border-sandstone">
            No published report cards currently available for this ward.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reportCards.map(rc => (
              <Card key={rc.id} className="border-walnut/30 bg-surface-white shadow-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-walnut tracking-wider">Official Report Card</span>
                      <CardTitle className="text-lg">{rc.exam_name}</CardTitle>
                    </div>
                    <Badge variant="success" size="sm">
                      Grade {rc.overall_grade}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 p-3 bg-surface-ground rounded-xl border border-sandstone text-xs">
                    <div>
                      <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Overall Score</span>
                      <span className="font-bold text-walnut font-mono text-base tabular-nums">
                        {formatPercent(rc.percentage)}
                      </span>
                    </div>
                    <div>
                      <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Total Marks</span>
                      <span className="font-semibold text-espresso font-mono text-base tabular-nums">
                        {rc.total_marks_obtained}/{rc.total_max_marks}
                      </span>
                    </div>
                    <div>
                      <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Status</span>
                      <span className="font-semibold text-[#225939] text-xs">
                        {rc.promotion_status || 'Promoted'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-taupe pt-2 border-t border-hairline">
                    <span className="font-mono text-[11px] text-taupeMuted">
                      Published: {rc.published_at ? formatDate(rc.published_at) : 'Official Record'}
                    </span>
                    <Badge variant="walnut" size="sm">CBSE Affiliated</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Subject Marks Breakdown */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Subject Performance Breakdown</CardTitle>
              <CardDescription>Continuous comprehensive assessment records for {selectedChild?.full_name}</CardDescription>
            </div>
            <Award className="w-5 h-5 text-walnut" />
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={subjectMarks}
            columns={subjectColumns}
            keyExtractor={(m, idx) => `${m.examination_name}-${m.subject_name}-${idx}`}
            isLoading={isLoading}
            emptyMessage="No subject marks recorded for this academic period."
          />
        </CardContent>
      </Card>
    </div>
  );
}

