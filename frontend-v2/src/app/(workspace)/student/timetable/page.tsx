'use client';

import React, { useState, useEffect } from 'react';
import { studentApi, StudentTimetableData } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Clock, MapPin, User, BookOpen, RefreshCw, Calendar } from 'lucide-react';

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function StudentTimetablePage() {
  const [data, setData] = useState<StudentTimetableData | null>(null);
  const [activeDay, setActiveDay] = useState<string>('Monday');
  const [isLoading, setIsLoading] = useState(true);

  const loadTimetable = async () => {
    setIsLoading(true);
    try {
      const res = await studentApi.getTimetable();
      setData(res);
      if (res.today_day && DAYS_OF_WEEK.includes(res.today_day)) {
        setActiveDay(res.today_day);
      }
    } catch (err) {
      console.error('Failed to load student timetable:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  const daySchedule = data?.weekly_schedule?.[activeDay] || (activeDay === data?.today_day ? data?.today_classes : []) || [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Daily Academic Routine</span>
            <Badge variant="walnut" size="sm" dot>Active Term</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Class Timetable & Schedule</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Standard {data?.class_name} — Section {data?.section_name} instructional schedule and bell timings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadTimetable}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="bg-surface-white p-2 rounded-2xl border border-sandstone shadow-card">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {DAYS_OF_WEEK.map(day => {
            const count = data?.weekly_schedule?.[day]?.length ?? 0;
            const isToday = data?.today_day === day;
            const isSelected = activeDay === day;

            return (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`px-4 py-2.5 rounded-xl text-xs font-medium transition-all shrink-0 flex items-center gap-2 ${
                  isSelected
                    ? 'bg-walnut text-surface-white shadow-sm font-semibold'
                    : 'text-taupe hover:text-espresso hover:bg-sandstone/20'
                }`}
              >
                <span>{day}</span>
                {isToday && (
                  <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${isSelected ? 'bg-surface-white/20 text-surface-white' : 'bg-walnut/10 text-walnut'}`}>
                    Today
                  </span>
                )}
                {count > 0 && (
                  <span className={`text-[11px] tabular-nums ${isSelected ? 'text-surface-white/80' : 'text-taupeMuted'}`}>
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Schedule List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{activeDay} Period Breakdown</CardTitle>
              <CardDescription>Scheduled classroom periods in chronological sequence</CardDescription>
            </div>
            <Badge variant="walnut" size="sm">
              {daySchedule.length} Periods Scheduled
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-12 text-center text-xs text-taupe">Loading class schedule...</div>
          ) : daySchedule.length === 0 ? (
            <div className="py-12 text-center text-xs text-taupe">
              No periods scheduled for {activeDay}. Enjoy your personal study time!
            </div>
          ) : (
            <div className="space-y-3">
              {daySchedule.map((slot, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-surface-ground rounded-xl border border-sandstone flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-white border border-sandstone shadow-sm flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] font-bold uppercase text-taupeMuted">Period</span>
                      <span className="text-base font-bold text-walnut tabular-nums">{slot.period_number}</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-espresso text-sm">{slot.subject_name}</span>
                        <Badge variant="walnut" size="sm">{slot.period_name || `Slot ${slot.period_number}`}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-taupe mt-1 text-[11px] flex-wrap font-mono">
                        <span className="flex items-center gap-1 text-espresso font-semibold">
                          <Clock className="w-3.5 h-3.5 text-taupeMuted" />
                          {slot.start_time} – {slot.end_time}
                        </span>
                        {slot.teacher_name && (
                          <span className="flex items-center gap-1 font-sans text-taupe">
                            • <User className="w-3.5 h-3.5 text-walnut" />
                            {slot.teacher_name}
                          </span>
                        )}
                        {slot.room_number && (
                          <span className="flex items-center gap-1 font-sans text-taupe">
                            • <MapPin className="w-3.5 h-3.5 text-walnut" />
                            {slot.room_number}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Badge variant="success" size="sm" className="self-end sm:self-center">
                    Instructional
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

