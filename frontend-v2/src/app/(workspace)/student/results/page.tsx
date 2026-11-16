'use client';

import React, { useState, useEffect } from 'react';
import { studentApi, StudentResultsData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { DataTable, Column } from '../../../../components/ui/DataTable';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Award, Printer, RefreshCw, CheckCircle2, FileText, Calendar, BookOpen } from 'lucide-react';
import { formatPercent, formatDate } from '../../../../lib/utils';

export default function StudentResultsPage() {
  const [data, setData] = useState<StudentResultsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadResults = async () => {
    setIsLoading(true);
    try {
      const res = await studentApi.getResults();
      setData(res);
    } catch (err) {
      console.error('Failed to load student results:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const reportCards = data?.published_report_cards ?? [];
  const subjectMarks = data?.subject_marks ?? [];

  const subjectColumns: Column<StudentResultsData['subject_marks'][0]>[] = [
    {
      key: 'subject_name',
      header: 'Subject & Evaluation',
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
      header: 'Teacher Evaluation Remarks',
      render: row => (
        <span className="text-xs text-taupe">
          {row.remarks || 'Commendable performance'}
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
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">CCE Performance & Records</span>
            <Badge variant="walnut" size="sm" dot>Published</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Examination Results & Report Cards</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Official terminal results, CBSE subject grades, and published board report cards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadResults}
            disabled={isLoading}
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
            Print Report Card
          </Button>
        </div>
      </div>

      {/* Published Report Cards Showcase */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-walnut">Official Term Report Cards</h2>
        {isLoading ? (
          <div className="py-8 text-center text-xs text-taupe">Loading results...</div>
        ) : reportCards.length === 0 ? (
          <div className="p-8 text-center text-xs text-taupe bg-surface-white rounded-2xl border border-sandstone">
            No published report cards currently available. Terminal examination results will appear here once officially gazetted.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reportCards.map(rc => (
              <Card key={rc.id} className="border-walnut/30 bg-surface-white shadow-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-walnut tracking-wider">Official Assessment</span>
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
                      <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Promotion</span>
                      <span className="font-semibold text-[#225939] text-xs">
                        {rc.promotion_status || 'Eligible'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-taupe pt-2 border-t border-hairline">
                    <span className="font-mono text-[11px] text-taupeMuted">
                      Published: {rc.published_at ? formatDate(rc.published_at) : 'Official'}
                    </span>
                    <Badge variant="walnut" size="sm">CBSE Validated</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Subject-Wise Marks Breakdown Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Subject Performance Breakdown</CardTitle>
              <CardDescription>Individual subject scores, letter grades, and academic feedback</CardDescription>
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
            emptyMessage="No subject marks available yet."
          />
        </CardContent>
      </Card>
    </div>
  );
}

