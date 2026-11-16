'use client';

import React, { useState, useEffect } from 'react';
import { useParent } from '../../../../core/context/ParentContext';
import { parentApi } from '../../../../lib/api/parent.api';
import { StudentResultsData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Award, Printer, RefreshCw, Calendar, CheckCircle2 } from 'lucide-react';
import { formatPercent, formatDate } from '../../../../lib/utils';

export default function GuardianResultsPage() {
  const { selectedChildId, selectedChild } = useParent();
  const [data, setData] = useState<StudentResultsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadResults = async (childId: number) => {
    setIsLoading(true);
    try {
      const res = await parentApi.getChildResults(childId);
      setData(res);
    } catch (err) {
      console.error('Failed to load child report cards:', err);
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

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Official Credentials</span>
            <Badge variant="walnut" size="sm" dot>Gazetted</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">
            Terminal Report Cards — {selectedChild?.full_name || 'Ward'}
          </h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Official terminal report cards, promotional status, and board-certified score dossiers.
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
            Print Report Card
          </Button>
        </div>
      </div>

      {/* Report Cards Grid */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-taupe">Loading report cards...</div>
      ) : reportCards.length === 0 ? (
        <div className="p-12 text-center text-xs text-taupe bg-surface-white rounded-2xl border border-sandstone">
          No published report cards available for this academic cycle.
        </div>
      ) : (
        <div className="space-y-6">
          {reportCards.map(rc => (
            <Card key={rc.id} className="border-walnut/30 bg-surface-white shadow-card">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-walnut tracking-wider">Official Assessment</span>
                    <CardTitle className="text-xl">{rc.exam_name}</CardTitle>
                    <CardDescription>
                      Ward: {selectedChild?.full_name} • Standard: {selectedChild?.class_name}-{selectedChild?.section_name}
                    </CardDescription>
                  </div>
                  <Badge variant="success" size="md">
                    Overall Grade: {rc.overall_grade}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-surface-ground rounded-xl border border-sandstone text-xs">
                  <div>
                    <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Percentage</span>
                    <span className="font-bold text-walnut font-mono text-xl tabular-nums">
                      {formatPercent(rc.percentage)}
                    </span>
                  </div>
                  <div>
                    <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Marks Obtained</span>
                    <span className="font-semibold text-espresso font-mono text-xl tabular-nums">
                      {rc.total_marks_obtained} / {rc.total_max_marks}
                    </span>
                  </div>
                  <div>
                    <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Promotion Outcome</span>
                    <span className="font-semibold text-[#225939] text-sm">
                      {rc.promotion_status || 'Promoted'}
                    </span>
                  </div>
                  <div>
                    <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Gazetted Date</span>
                    <span className="font-mono text-espresso text-xs">
                      {rc.published_at ? formatDate(rc.published_at) : 'Certified'}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-[#FBF9F6] rounded-xl border border-dashed border-sandstone text-xs text-taupe flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#225939]" />
                    <span>This digital report card is an official electronic transcript verified by the academic council.</span>
                  </div>
                  <span className="font-mono text-[11px] text-taupeMuted">MMES Academic Engine</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
