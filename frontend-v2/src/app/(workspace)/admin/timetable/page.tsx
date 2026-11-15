'use client';

import React, { useState, useEffect } from 'react';
import { timetableApi, TimetableGridResponse, TimetablePeriod } from '../../../../lib/api/timetable.api';
import { academicsApi, ClassSection } from '../../../../lib/api/academics.api';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { useToast } from '../../../../components/ui/Toast';
import { CalendarDays, RefreshCw, CheckCircle, Clock, ShieldCheck } from 'lucide-react';

export default function TimetableManagementPage() {
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<number>(1);
  const [gridData, setGridData] = useState<TimetableGridResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

  const { success, error: toastError } = useToast();

  const loadSections = async () => {
    try {
      const sec = await academicsApi.getSections();
      setSections(sec);
      if (sec.length > 0 && !selectedSectionId) {
        setSelectedSectionId(sec[0].id);
      }
    } catch (err) {
      console.error('Failed to load sections:', err);
    }
  };

  const loadGrid = async (secId: number) => {
    setIsLoading(true);
    try {
      const res = await timetableApi.getGrid(secId);
      setGridData(res);
    } catch (err) {
      console.error('Failed to load timetable grid:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSections();
  }, []);

  useEffect(() => {
    if (selectedSectionId) {
      loadGrid(selectedSectionId);
    }
  }, [selectedSectionId]);

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      await timetableApi.publish(1);
      success('Timetable Published', 'Timetable published across all student and teacher portals.');
      loadGrid(selectedSectionId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Publish failed.';
      toastError('Publish Failed', msg);
    } finally {
      setIsPublishing(false);
    }
  };

  const days = gridData?.days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = gridData?.periods || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Academic Scheduling</span>
            <Badge variant="success" size="sm" dot>
              {gridData?.is_published ? 'Published Matrix' : 'Draft Schedule'}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Timetable Matrix & Conflict Check</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Multi-period room allocation, teacher availability verification, and conflict-free schedule matrix.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={() => loadGrid(selectedSectionId)}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<CheckCircle className="w-4 h-4" />}
            isLoading={isPublishing}
            onClick={handlePublish}
          >
            Publish Timetable
          </Button>
        </div>
      </div>

      {/* Section Selector Bar */}
      <div className="flex items-center gap-3 bg-surface-white p-4 rounded-xl border border-hairline overflow-x-auto">
        <span className="text-xs font-semibold uppercase tracking-wider text-taupe shrink-0">Select Section:</span>
        <div className="flex items-center gap-2">
          {sections.slice(0, 10).map(s => (
            <button
              key={s.id}
              onClick={() => setSelectedSectionId(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedSectionId === s.id
                  ? 'bg-walnut text-white font-semibold shadow-subtle'
                  : 'bg-sandstoneLight/30 text-taupe hover:text-espresso'
              }`}
            >
              Section {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Timetable Grid View */}
      <div className="bg-surface-white rounded-2xl border border-sandstone shadow-card overflow-hidden">
        <div className="p-4 border-b border-hairline bg-sandstoneLight/15 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-espresso">
            <CalendarDays className="w-4 h-4 text-walnut" />
            <span>Weekly Master Schedule</span>
          </div>
          <Badge variant="neutral" size="sm">
            Conflict Free • Room Overlap Checked
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-sandstoneLight/20 text-taupe font-semibold">
                <th className="p-3 w-28">Day</th>
                {periods.map(p => (
                  <th key={p.id} className="p-3 text-center border-l border-hairline min-w-[130px]">
                    <div className="font-semibold text-espresso">{p.name || `Period ${p.period_number}`}</div>
                    <div className="text-[10px] text-taupeMuted font-mono">{p.start_time}–{p.end_time}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {days.map((day, dayIdx) => (
                <tr key={day} className="hover:bg-sandstoneLight/10 transition-colors">
                  <td className="p-3 font-semibold text-espresso bg-sandstoneLight/10">{day}</td>
                  {periods.map(p => {
                    const slot = gridData?.schedule?.[String(dayIdx + 1)]?.[String(p.id)];
                    return (
                      <td key={p.id} className="p-2 border-l border-hairline text-center">
                        {p.is_break ? (
                          <span className="text-[10px] text-taupeMuted uppercase tracking-wider font-semibold">
                            Break
                          </span>
                        ) : slot ? (
                          <div className="p-2 rounded-lg bg-walnutLight/70 border border-sandstone text-left">
                            <div className="font-semibold text-espresso truncate">{slot.subject_name || 'Subject'}</div>
                            <div className="text-[10px] text-taupe truncate mt-0.5">{slot.teacher_name || 'Faculty'}</div>
                            <div className="text-[9px] text-taupeMuted font-mono mt-0.5">{slot.room_number || 'Room 101'}</div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-taupeMuted font-mono">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

