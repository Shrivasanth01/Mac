'use client';

import React, { useState, useEffect } from 'react';
import { principalApi, AcademicReportData, AttendanceReportData } from '../../../../lib/api/principal.api';
import { ExecutiveReportData } from '../../../../lib/api/admin.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Tabs } from '../../../../components/ui/Tabs';
import { FileText, Download, Printer, RefreshCw, BarChart3, Users, Award, AlertCircle } from 'lucide-react';
import { formatPercent, formatDate } from '../../../../lib/utils';

export default function PrincipalReportsPage() {
  const [activeTab, setActiveTab] = useState('academic');
  const [academicData, setAcademicData] = useState<AcademicReportData | null>(null);
  const [attendanceData, setAttendanceData] = useState<AttendanceReportData | null>(null);
  const [execData, setExecData] = useState<ExecutiveReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadAllReports = async () => {
    setIsLoading(true);
    try {
      const [acad, att, exec] = await Promise.all([
        principalApi.getAcademicReport().catch(() => null),
        principalApi.getAttendanceReport().catch(() => null),
        principalApi.getExecutiveReport().catch(() => null),
      ]);
      setAcademicData(acad);
      setAttendanceData(att);
      setExecData(exec);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllReports();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleExportAcademicCSV = () => {
    if (!academicData) return;
    let csv = 'Standard,Students Count,Average Score %,Pass Rate %\n';
    academicData.class_summaries.forEach(c => {
      csv += `"${c.class_name}",${c.students_count},${c.average_score},${c.pass_percentage}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `academic_census_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Governance</span>
            <Badge variant="walnut" size="sm" dot>Official Dossiers</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Executive & Academic Reports</h1>
          <p className="text-xs text-taupe mt-1 max-w-xl leading-relaxed">
            Statutory records, board academic census, student outcome dossiers, and institutional summaries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadAllReports}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Data
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportAcademicCSV}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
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

      {/* Report Switcher Tabs */}
      <div className="print:hidden">
        <Tabs
          tabs={[
            { id: 'academic', label: 'Academic Standards & Census' },
            { id: 'attendance', label: 'Attendance & Compliance' },
            { id: 'executive', label: 'Institutional Summary' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* Tab 1: Academic Report */}
      {activeTab === 'academic' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Academic Census & Evaluation Report</CardTitle>
                  <CardDescription>
                    Official performance metrics for academic year {academicData?.academic_year || '2024–2025'}
                  </CardDescription>
                </div>
                <Badge variant="walnut" size="sm">
                  Generated {academicData?.generated_at ? formatDate(academicData.generated_at) : 'Today'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Students Evaluated</span>
                  <div className="text-2xl font-bold text-espresso tabular-nums mt-1">
                    {academicData?.total_students_evaluated ?? 0}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Institutional Pass Rate</span>
                  <div className="text-2xl font-bold text-[#225939] tabular-nums mt-1">
                    {academicData ? formatPercent(academicData.pass_percentage) : '0%'}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Overall Score Average</span>
                  <div className="text-2xl font-bold text-walnut tabular-nums mt-1">
                    {academicData ? formatPercent(academicData.overall_average) : '0%'}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Standards Evaluated</span>
                  <div className="text-2xl font-bold text-espresso tabular-nums mt-1">
                    {academicData?.class_summaries?.length ?? 0}
                  </div>
                </div>
              </div>

              {/* Class-wise Performance Breakdown */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-walnut">Class Performance Breakdown</h3>
                <div className="overflow-x-auto border border-sandstone rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface-ground text-espresso font-semibold border-b border-sandstone">
                      <tr>
                        <th className="py-2.5 px-3">Standard / Class</th>
                        <th className="py-2.5 px-3 text-right">Students</th>
                        <th className="py-2.5 px-3 text-right">Average Score</th>
                        <th className="py-2.5 px-3 text-right">Pass Rate</th>
                        <th className="py-2.5 px-3 text-right">Performance Band</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {academicData?.class_summaries?.map((c) => (
                        <tr key={c.class_id} className="hover:bg-sandstone/10">
                          <td className="py-2 px-3 font-semibold text-espresso">{c.class_name}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-taupe">{c.students_count}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-semibold text-walnut">
                            {formatPercent(c.average_score)}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums text-[#225939] font-semibold">
                            {formatPercent(c.pass_percentage)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <Badge
                              variant={c.average_score >= 80 ? 'success' : c.average_score >= 60 ? 'warning' : 'error'}
                              size="sm"
                            >
                              {c.average_score >= 80 ? 'Distinction' : c.average_score >= 60 ? 'Proficient' : 'Remedial Needed'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 2: Attendance Report */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Institutional Attendance Compliance</CardTitle>
              <CardDescription>
                Presence ratios from {attendanceData?.start_date} to {attendanceData?.end_date}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Presence Ratio</span>
                  <div className="text-2xl font-bold text-[#225939] tabular-nums mt-1">
                    {attendanceData ? formatPercent(attendanceData.overall_attendance_pct) : '0%'}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Total Present Records</span>
                  <div className="text-2xl font-bold text-espresso tabular-nums mt-1">
                    {attendanceData?.total_present_count ?? 0}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Total Absences</span>
                  <div className="text-2xl font-bold text-[#7F231C] tabular-nums mt-1">
                    {attendanceData?.total_absent_count ?? 0}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Tardy / Late Counts</span>
                  <div className="text-2xl font-bold text-[#7A4D12] tabular-nums mt-1">
                    {attendanceData?.total_late_count ?? 0}
                  </div>
                </div>
              </div>

              {/* Class-wise Attendance */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-walnut">Section Attendance Ratios</h3>
                <div className="overflow-x-auto border border-sandstone rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface-ground text-espresso font-semibold border-b border-sandstone">
                      <tr>
                        <th className="py-2.5 px-3">Class & Section</th>
                        <th className="py-2.5 px-3 text-right">Present</th>
                        <th className="py-2.5 px-3 text-right">Absent</th>
                        <th className="py-2.5 px-3 text-right">Attendance %</th>
                        <th className="py-2.5 px-3 text-right">Compliance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {attendanceData?.class_attendance_summary?.map((row, idx) => (
                        <tr key={idx} className="hover:bg-sandstone/10">
                          <td className="py-2 px-3 font-semibold text-espresso">{row.class_name} - Sec {row.section_name}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-[#225939]">{row.present_count}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-[#7F231C]">{row.absent_count}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-semibold text-walnut">
                            {formatPercent(row.attendance_pct)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <Badge variant={row.attendance_pct >= 85 ? 'success' : 'warning'} size="sm">
                              {row.attendance_pct >= 85 ? 'Compliant' : 'Sub-Threshold'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 3: Executive Institutional Summary */}
      {activeTab === 'executive' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Institutional Key Performance Indicators</CardTitle>
              <CardDescription>Comprehensive school enrollment, human capital, and operational status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Total Students Enrolled</span>
                  <div className="text-2xl font-bold text-espresso tabular-nums mt-1">
                    {execData?.students?.total_enrolled ?? 0}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Active Teaching Faculty</span>
                  <div className="text-2xl font-bold text-espresso tabular-nums mt-1">
                    {execData?.staff?.teaching_faculty ?? 0}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Teacher-Student Ratio</span>
                  <div className="text-2xl font-bold text-walnut tabular-nums mt-1">
                    1:{Math.round((execData?.students?.total_enrolled || 1) / (execData?.staff?.teaching_faculty || 1))}
                  </div>
                </div>
                <div className="p-4 bg-surface-ground rounded-xl border border-sandstone">
                  <span className="text-xs font-semibold uppercase text-taupeMuted">Institutional Presence</span>
                  <div className="text-2xl font-bold text-[#225939] tabular-nums mt-1">
                    {execData ? formatPercent(execData.attendance.overall_percentage) : '0%'}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
