'use client';

import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../../../lib/api/teacher.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { Clock, Calendar, MapPin, RefreshCw, BookOpen, User } from 'lucide-react';

interface TimetableSlot {
  id?: number;
  day_of_week?: string;
  period_number: number;
  period_name?: string;
  start_time: string;
  end_time: string;
  is_break?: boolean;
  class_name: string;
  section_name: string;
  subject_name: string;
  room_number?: string;
}

const DAY_MAP: Record<string, string> = {
  '0': 'Monday',
  '1': 'Tuesday',
  '2': 'Wednesday',
  '3': 'Thursday',
  '4': 'Friday',
  '5': 'Saturday',
};

export default function EducatorSchedulePage() {
  const [activeDay, setActiveDay] = useState<string>('0');
  const [weeklyTimetable, setWeeklyTimetable] = useState<Record<string, TimetableSlot | TimetableSlot[]>>({});
  const [totalPeriods, setTotalPeriods] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  const loadSchedule = async () => {
    setIsLoading(true);
    try {
      const res = await teacherApi.getTimetable();
      if (res.weekly_timetable) {
        setWeeklyTimetable(res.weekly_timetable as Record<string, TimetableSlot | TimetableSlot[]>);
      }
      if (typeof res.total_weekly_periods === 'number') {
        setTotalPeriods(res.total_weekly_periods);
      }
    } catch (err) {
      console.error('Failed to load timetable:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  const getDaySlots = (dayIndex: string): TimetableSlot[] => {
    const raw = weeklyTimetable[dayIndex];
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return [raw];
  };

  const currentSlots = getDaySlots(activeDay);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Classroom Logistics</span>
            <Badge variant="walnut" size="sm" dot>Weekly Routine</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Teaching Timetable</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            View your master teaching schedule, classroom allocations, and instructional timings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadSchedule}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Schedule Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Weekly Instructional Load</span>
              <Calendar className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">{totalPeriods} Periods</div>
            <div className="text-xs text-taupe mt-1">Across 5 academic days</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Selected Day Load</span>
              <Clock className="w-4 h-4 text-[#225939]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#225939] tabular-nums">
              {currentSlots.length} {currentSlots.length === 1 ? 'Period' : 'Periods'}
            </div>
            <div className="text-xs text-taupe mt-1">Scheduled on {DAY_MAP[activeDay]}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-taupeMuted">Daily Bell Schedule</span>
              <BookOpen className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-2 text-2xl font-bold text-espresso tabular-nums">08:20 – 14:30</div>
            <div className="text-xs text-taupe mt-1">Regular academic cycle</div>
          </CardContent>
        </Card>
      </div>

      {/* Day Selector Tabs */}
      <div className="bg-surface-white p-2 rounded-2xl border border-sandstone shadow-card">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {['0', '1', '2', '3', '4'].map(dKey => (
            <button
              key={dKey}
              onClick={() => setActiveDay(dKey)}
              className={`px-4 py-2.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                activeDay === dKey
                  ? 'bg-walnut text-surface-white shadow-sm font-semibold'
                  : 'text-taupe hover:text-espresso hover:bg-sandstone/20'
              }`}
            >
              {DAY_MAP[dKey]} ({getDaySlots(dKey).length})
            </button>
          ))}
        </div>
      </div>

      {/* Daily Period Timeline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{DAY_MAP[activeDay]} Schedule</CardTitle>
              <CardDescription>Classroom appointments in chronological order</CardDescription>
            </div>
            <Badge variant="walnut" size="sm">
              {currentSlots.length} Teaching Slots
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 text-center text-xs text-taupe">Loading schedule...</div>
          ) : currentSlots.length === 0 ? (
            <div className="py-12 text-center text-xs text-taupe">
              No scheduled teaching periods for {DAY_MAP[activeDay]}.
            </div>
          ) : (
            <div className="space-y-4">
              {currentSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-surface-ground rounded-xl border border-sandstone flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start md:items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-white border border-sandstone shadow-sm flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] uppercase font-bold text-taupeMuted">Period</span>
                      <span className="text-base font-bold text-walnut tabular-nums">{slot.period_number}</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-espresso text-base">{slot.subject_name}</span>
                        <Badge variant="walnut" size="sm">
                          {slot.class_name} — Section {slot.section_name}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-taupe mt-1 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-taupeMuted" />
                          {slot.start_time} – {slot.end_time}
                        </span>
                        {slot.room_number && (
                          <span className="flex items-center gap-1 font-sans text-taupe font-medium">
                            <MapPin className="w-3.5 h-3.5 text-walnut" />
                            {slot.room_number}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center">
                    <Badge variant="success" size="sm">
                      Confirmed
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

