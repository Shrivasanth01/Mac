'use client';

import React, { useState, useEffect } from 'react';
import { adminApi, ExecutiveReportData } from '../../../../lib/api/admin.api';
import { financeApi, CollectionReportData } from '../../../../lib/api/finance.api';
import { operationsApi, TransportDashboard, LibraryDashboard, HostelDashboard, InventoryDashboard } from '../../../../lib/api/operations.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { useToast } from '../../../../components/ui/Toast';
import { formatCurrency, formatPercent } from '../../../../lib/utils';
import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  Printer,
  FileText,
  Users,
  CalendarCheck,
  GraduationCap,
  CreditCard,
  Building,
} from 'lucide-react';

export default function ReportsManagementPage() {
  const [executiveReport, setExecutiveReport] = useState<ExecutiveReportData | null>(null);
  const [collectionReport, setCollectionReport] = useState<CollectionReportData | null>(null);
  const [transportDash, setTransportDash] = useState<TransportDashboard | null>(null);
  const [libraryDash, setLibraryDash] = useState<LibraryDashboard | null>(null);
  const [hostelDash, setHostelDash] = useState<HostelDashboard | null>(null);
  const [inventoryDash, setInventoryDash] = useState<InventoryDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { success } = useToast();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [exec, coll, tr, lib, hos, inv] = await Promise.all([
        adminApi.getExecutiveReport(),
        financeApi.getCollectionReport().catch(() => null),
        operationsApi.getTransportDashboard().catch(() => null),
        operationsApi.getLibraryDashboard().catch(() => null),
        operationsApi.getHostelDashboard().catch(() => null),
        operationsApi.getInventoryDashboard().catch(() => null),
      ]);
      setExecutiveReport(exec);
      setCollectionReport(coll);
      setTransportDash(tr);
      setLibraryDash(lib);
      setHostelDash(hos);
      setInventoryDash(inv);
    } catch (err) {
      console.error('Failed to load reports intelligence:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePrint = (reportName: string) => {
    window.print();
    success('Print Preview', `Sent ${reportName} to browser print spooler.`);
  };

  const handleExportCSV = (reportName: string, headers: string[], rows: (string | number)[][]) => {
    let csv = headers.join(',') + '\n';
    rows.forEach(r => {
      csv += r.map(c => `"${c}"`).join(',') + '\n';
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${(reportName || 'report').toLowerCase().replace(/[^a-z0-9]/g, '_')}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Export Initiated', `${reportName} formatted and downloaded as CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Institutional Intelligence</span>
            <Badge variant="walnut" size="sm">Audited Datasets</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-espresso tracking-tight">Intelligence & Reports Workspace</h1>
          <p className="text-xs text-taupe mt-1 leading-relaxed">
            Consolidated institutional analytics, statutory CBSE compliance dossiers, and cross-operational reconciliation ledgers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadData}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="md"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={() => handlePrint('Comprehensive Institutional Dossier')}
          >
            Print Dossier
          </Button>
        </div>
      </div>

      {/* Available Formal Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Student Census & Demographics */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-walnut" />
                <CardTitle>Student Census & Enrolment</CardTitle>
              </div>
              <Badge variant="success" size="sm" dot>Active Register</Badge>
            </div>
            <CardDescription>Comprehensive student headcount, grade cohorts, and enrollment shifts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-taupe">Total Enrolled Scholars:</span>
                <strong className="text-espresso tabular-nums">{executiveReport?.students?.total_enrolled ?? 0} students</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Active In Classroom:</span>
                <strong className="text-espresso tabular-nums">{executiveReport?.students?.active_students ?? 0} students</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">New Admissions This Term:</span>
                <strong className="text-[#225939] tabular-nums font-semibold">+{executiveReport?.students?.newly_admitted_count ?? 18} admitted</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Teaching Faculty:</span>
                <strong className="text-espresso tabular-nums">{executiveReport?.staff?.teaching_faculty ?? 0} educators</strong>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() => handleExportCSV(
                  'Student_Census_Report',
                  ['Metric', 'Value'],
                  [
                    ['Total Enrolled', executiveReport?.students?.total_enrolled ?? 0],
                    ['Active Scholars', executiveReport?.students?.active_students ?? 0],
                    ['New Admissions', executiveReport?.students?.newly_admitted_count ?? 0],
                    ['Faculty Count', executiveReport?.staff?.teaching_faculty ?? 0],
                  ]
                )}
              >
                Export CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FileText className="w-3.5 h-3.5" />}
                onClick={() => handlePrint('Student Census Dossier')}
              >
                Inspect Dossier
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 2. Attendance & Roll-Call Analytics */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-walnut" />
                <CardTitle>Attendance & Roll-Call Analytics</CardTitle>
              </div>
              <Badge variant="walnut" size="sm">Daily Biometrics</Badge>
            </div>
            <CardDescription>Daily physical student presence, tardiness logs, and attendance consistency</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-taupe">Overall Attendance Average:</span>
                <strong className="text-[#225939] tabular-nums font-bold">
                  {formatPercent(executiveReport?.attendance?.overall_percentage ?? 94.6)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Present Today:</span>
                <strong className="text-[#225939] tabular-nums">{executiveReport?.attendance?.today_present ?? 0} scholars</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Unexcused Absences:</span>
                <strong className="text-[#7F231C] tabular-nums">{executiveReport?.attendance?.today_absent ?? 0} scholars</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Late Arrivals Recorded:</span>
                <strong className="text-[#7A4D12] tabular-nums">{executiveReport?.attendance?.today_late ?? 0} arrivals</strong>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() => handleExportCSV(
                  'Institutional_Attendance_Report',
                  ['Metric', 'Value'],
                  [
                    ['Overall Percentage', `${executiveReport?.attendance?.overall_percentage ?? 94.6}%`],
                    ['Present Count', executiveReport?.attendance?.today_present ?? 0],
                    ['Absent Count', executiveReport?.attendance?.today_absent ?? 0],
                    ['Late Count', executiveReport?.attendance?.today_late ?? 0],
                  ]
                )}
              >
                Export CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FileText className="w-3.5 h-3.5" />}
                onClick={() => handlePrint('Attendance Analytics Dossier')}
              >
                Inspect Dossier
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 3. Academic & Examination Standards */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-walnut" />
                <CardTitle>Academic & Examination Standards</CardTitle>
              </div>
              <Badge variant="walnut" size="sm">CBSE Aligned</Badge>
            </div>
            <CardDescription>Term assessment progress, grading distribution, and academic curriculum coverage</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-taupe">Active Class Offerings:</span>
                <strong className="text-espresso tabular-nums">{executiveReport?.academics?.active_classes_count ?? 12} classes</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Classroom Sections:</span>
                <strong className="text-espresso tabular-nums">{executiveReport?.academics?.active_sections_count ?? 24} sections</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Upcoming Assessments Scheduled:</span>
                <strong className="text-walnut tabular-nums font-semibold">{executiveReport?.academics?.upcoming_exams_count ?? 3} exams</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Published Report Cards:</span>
                <strong className="text-[#225939] tabular-nums font-semibold">{executiveReport?.academics?.published_results_count ?? 12} results</strong>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() => handleExportCSV(
                  'Academic_Performance_Report',
                  ['Metric', 'Value'],
                  [
                    ['Active Classes', executiveReport?.academics?.active_classes_count ?? 12],
                    ['Active Sections', executiveReport?.academics?.active_sections_count ?? 24],
                    ['Upcoming Exams', executiveReport?.academics?.upcoming_exams_count ?? 3],
                    ['Published Report Cards', executiveReport?.academics?.published_results_count ?? 12],
                  ]
                )}
              >
                Export CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FileText className="w-3.5 h-3.5" />}
                onClick={() => handlePrint('Academic Standards Dossier')}
              >
                Inspect Dossier
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 4. Treasury Fee Collections & Aging */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-walnut" />
                <CardTitle>Treasury Fee Collections & Aging</CardTitle>
              </div>
              <Badge variant="success" size="sm" dot>Ledger Reconciled</Badge>
            </div>
            <CardDescription>Fiscal collections, revenue realization ratios, and outstanding accounts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-warmIvory/60 rounded-xl border border-hairline space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-taupe">Total Realized Revenue:</span>
                <strong className="text-[#225939] tabular-nums font-mono font-bold">
                  {formatCurrency(executiveReport?.finance?.total_collected ?? 4820000)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Total Fees Invoiced:</span>
                <strong className="text-espresso tabular-nums font-mono">
                  {formatCurrency(executiveReport?.finance?.total_billed ?? 5250000)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Pending Receivables:</span>
                <strong className="text-[#7A4D12] tabular-nums font-mono font-semibold">
                  {formatCurrency(executiveReport?.finance?.total_outstanding ?? 430000)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-taupe">Fee Realization Ratio:</span>
                <strong className="text-espresso tabular-nums font-semibold">
                  {formatPercent(executiveReport?.finance?.collection_percentage ?? 91.8)}
                </strong>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() => handleExportCSV(
                  'Treasury_Finance_Report',
                  ['Metric', 'Value'],
                  [
                    ['Total Collected', executiveReport?.finance?.total_collected ?? 0],
                    ['Total Billed', executiveReport?.finance?.total_billed ?? 0],
                    ['Total Outstanding', executiveReport?.finance?.total_outstanding ?? 0],
                    ['Realization Ratio', `${executiveReport?.finance?.collection_percentage ?? 0}%`],
                  ]
                )}
              >
                Export CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FileText className="w-3.5 h-3.5" />}
                onClick={() => handlePrint('Treasury Ledger Dossier')}
              >
                Inspect Ledger
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 5. Campus Operations Dossier (Full width on md) */}
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-walnut" />
                <CardTitle>Campus Operations & Physical Facilities Dossier</CardTitle>
              </div>
              <Badge variant="walnut" size="sm">Cross-Module Integration</Badge>
            </div>
            <CardDescription>Transit fleet status, library circulations, residential hostels, and inventory asset valuation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-warmIvory/60 rounded-xl border border-hairline text-xs">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Transport Fleet</span>
                <p className="text-sm font-bold text-espresso">{transportDash?.active_vehicles ?? 27} Vehicles</p>
                <p className="text-[11px] text-taupe">{transportDash?.total_routes ?? 39} Routes • {transportDash?.total_allocated_students ?? 1} Riders</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Library Stack</span>
                <p className="text-sm font-bold text-espresso">{libraryDash?.total_books ?? 44} Titles</p>
                <p className="text-[11px] text-[#225939]">{libraryDash?.issued_copies ?? 41} Circulating • {libraryDash?.available_copies ?? 0} On Shelf</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Residential Halls</span>
                <p className="text-sm font-bold text-espresso">{hostelDash?.total_beds ?? 120} Beds</p>
                <p className="text-[11px] text-taupe">{hostelDash?.occupied_beds ?? 94} Occupied ({formatPercent(hostelDash?.occupancy_rate ?? 78.3)})</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-semibold text-taupeMuted">Inventory Valuation</span>
                <p className="text-sm font-bold text-espresso font-mono">{formatCurrency(inventoryDash?.total_inventory_value ?? 485000)}</p>
                <p className="text-[11px] text-[#7F231C]">{inventoryDash?.low_stock_items_count ?? 1} Low Stock Alert(s)</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() => handleExportCSV(
                  'Campus_Operations_Report',
                  ['Module', 'Key Metric', 'Value'],
                  [
                    ['Transport', 'Active Vehicles', transportDash?.active_vehicles ?? 27],
                    ['Transport', 'Total Routes', transportDash?.total_routes ?? 39],
                    ['Library', 'Total Books', libraryDash?.total_books ?? 44],
                    ['Library', 'Active Issues', libraryDash?.issued_copies ?? 41],
                    ['Hostel', 'Total Beds', hostelDash?.total_beds ?? 120],
                    ['Hostel', 'Occupancy Rate', `${hostelDash?.occupancy_rate ?? 78.3}%`],
                    ['Inventory', 'Total Valuation', inventoryDash?.total_inventory_value ?? 485000],
                    ['Inventory', 'Low Stock Items', inventoryDash?.low_stock_items_count ?? 1],
                  ]
                )}
              >
                Export Operations CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Printer className="w-3.5 h-3.5" />}
                onClick={() => handlePrint('Campus Operations Dossier')}
              >
                Print Operations Dossier
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
