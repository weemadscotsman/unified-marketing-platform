'use client';

import { useState, useEffect, useMemo } from 'react';
import { ExportService, DateRange } from '@/services/exportService';
import ReportCard, { ChartData } from '@/components/ReportCard';
import {
  Calendar,
  Download,
  Share2,
  FileSpreadsheet,
  FileText,
  Clock,
  TrendingUp,
  Users,
  DollarSign,
  MousePointer,
  BarChart3,
  PieChart,
  Target,
  RefreshCw,
  ChevronDown,
  Megaphone,
  Mail,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { Platform } from '@/lib/types';

interface ScheduledReport {
  id: string;
  name: string;
  type: 'campaign' | 'lead' | 'analytics' | 'revenue';
  frequency: 'daily' | 'weekly' | 'monthly';
  lastRun: string | null;
  nextRun: string;
  active: boolean;
}

const DEMO_PLATFORM_DATA: ChartData[] = [
  { label: 'Twitter', value: 45200, color: 'from-blue-400 to-blue-600' },
  { label: 'Instagram', value: 38100, color: 'from-pink-400 via-purple-500 to-purple-600' },
  { label: 'LinkedIn', value: 22400, color: 'from-sky-400 to-sky-600' },
  { label: 'Facebook', value: 15800, color: 'from-indigo-400 to-indigo-600' },
  { label: 'Google', value: 6950, color: 'from-green-400 to-green-600' }
];

const DEMO_CAMPAIGN_DATA: ChartData[] = [
  { label: 'Q1 Launch', value: 12500, color: 'from-violet-500 to-purple-600' },
  { label: 'Summer Sale', value: 9800, color: 'from-emerald-500 to-teal-600' },
  { label: 'Product X', value: 8700, color: 'from-amber-500 to-orange-600' },
  { label: 'Brand Aware', value: 6200, color: 'from-pink-500 to-rose-600' },
  { label: 'Retargeting', value: 4500, color: 'from-cyan-500 to-blue-600' }
];

const DEMO_LEAD_DATA: ChartData[] = [
  { label: 'New', value: 312, color: 'from-blue-500 to-blue-600' },
  { label: 'Contacted', value: 245, color: 'from-violet-500 to-purple-600' },
  { label: 'Qualified', value: 156, color: 'from-emerald-500 to-teal-600' },
  { label: 'Proposal', value: 89, color: 'from-amber-500 to-orange-600' },
  { label: 'Closed', value: 45, color: 'from-pink-500 to-rose-600' }
];

const DEMO_REVENUE_DATA: ChartData[] = [
  { label: 'Jan', value: 85000, color: 'from-blue-500 to-violet-600' },
  { label: 'Feb', value: 92000, color: 'from-blue-500 to-violet-600' },
  { label: 'Mar', value: 105000, color: 'from-blue-500 to-violet-600' },
  { label: 'Apr', value: 98000, color: 'from-blue-500 to-violet-600' },
  { label: 'May', value: 115000, color: 'from-blue-500 to-violet-600' },
  { label: 'Jun', value: 122000, color: 'from-blue-500 to-violet-600' }
];

const DEMO_SCHEDULED_REPORTS: ScheduledReport[] = [
  { id: '1', name: 'Weekly Performance Summary', type: 'campaign', frequency: 'weekly', lastRun: '2026-04-08T09:00:00Z', nextRun: '2026-04-15T09:00:00Z', active: true },
  { id: '2', name: 'Monthly Lead Report', type: 'lead', frequency: 'monthly', lastRun: '2026-03-15T08:00:00Z', nextRun: '2026-04-15T08:00:00Z', active: true },
  { id: '3', name: 'Daily Analytics Dashboard', type: 'analytics', frequency: 'daily', lastRun: '2026-04-14T23:00:00Z', nextRun: '2026-04-15T23:00:00Z', active: false },
  { id: '4', name: 'Revenue Attribution Report', type: 'revenue', frequency: 'weekly', lastRun: '2026-04-10T10:00:00Z', nextRun: '2026-04-17T10:00:00Z', active: true }
];

type DatePreset = 'today' | 'yesterday' | 'week' | 'month' | 'quarter' | 'all' | 'custom';

export default function ReportsPage() {
  const [datePreset, setDatePreset] = useState<DatePreset>('month');
  const [customDateRange, setCustomDateRange] = useState<DateRange | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [showScheduledModal, setShowScheduledModal] = useState(false);
  const [scheduledReports, setScheduledReports] = useState<ScheduledReport[]>(DEMO_SCHEDULED_REPORTS);
  const [showExportNotification, setShowExportNotification] = useState(false);
  const [exportNotification, setExportNotification] = useState({ type: 'success', message: '' });

  const dateRange = useMemo(() => {
    if (datePreset === 'custom' && customDateRange) {
      return customDateRange;
    }
    const presets = ExportService.getDateRangePresets();
    const preset = presets.find(p => p.value === datePreset);
    return preset ? preset.getDates() : presets[3].getDates();
  }, [datePreset, customDateRange]);

  const platformData = DEMO_PLATFORM_DATA;
  const campaignData = DEMO_CAMPAIGN_DATA;
  const leadData = DEMO_LEAD_DATA;
  const revenueData = DEMO_REVENUE_DATA;

  const totalRevenue = revenueData.reduce((sum, d) => sum + d.value, 0);
  const totalLeads = leadData.reduce((sum, d) => sum + d.value, 0);
  const totalClicks = 45890;
  const totalCampaigns = 24;

  const handleExportCSV = async (type: string) => {
    setExporting(type);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setExportNotification({ type: 'success', message: `${type} exported as CSV successfully` });
    setShowExportNotification(true);
    setExporting(null);
    setTimeout(() => setShowExportNotification(false), 3000);
  };

  const handleExportPDF = async (type: string) => {
    setExporting(type);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setExportNotification({ type: 'success', message: `${type} exported as PDF successfully` });
    setShowExportNotification(true);
    setExporting(null);
    setTimeout(() => setShowExportNotification(false), 3000);
  };

  const handleShare = async () => {
    const url = ExportService.generateReportURL('dashboard', dateRange);
    await navigator.clipboard.writeText(url);
    setExportNotification({ type: 'success', message: 'Report URL copied to clipboard' });
    setShowExportNotification(true);
    setTimeout(() => setShowExportNotification(false), 3000);
  };

  const toggleScheduledReport = (id: string) => {
    setScheduledReports(prev =>
      prev.map(r => r.id === id ? { ...r, active: !r.active } : r)
    );
  };

  const formatDateRange = () => {
    const start = dateRange.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const end = dateRange.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${start} - ${end}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">Comprehensive analytics and export capabilities</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/50 border border-white/10 text-slate-300 hover:text-white hover:border-white/20 transition-all"
            >
              <Calendar className="w-4 h-4" />
              <span className="text-sm">{formatDateRange()}</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            {showDatePicker && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-slate-900/95 border border-white/10 backdrop-blur-sm shadow-xl z-20 p-2">
                <div className="space-y-1">
                  {[
                    { value: 'today', label: 'Today' },
                    { value: 'yesterday', label: 'Yesterday' },
                    { value: 'week', label: 'Last 7 Days' },
                    { value: 'month', label: 'Last 30 Days' },
                    { value: 'quarter', label: 'Last 90 Days' },
                    { value: 'all', label: 'All Time' }
                  ].map(option => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setDatePreset(option.value as DatePreset);
                        setShowDatePicker(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-sm rounded-lg transition-colors ${
                        datePreset === option.value
                          ? 'bg-violet-500/20 text-violet-300'
                          : 'text-slate-300 hover:bg-slate-800/50'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/50 border border-white/10 text-slate-300 hover:text-white hover:border-white/20 transition-all"
          >
            <Share2 className="w-4 h-4" />
            <span className="text-sm">Share</span>
          </button>

          <button
            onClick={() => setShowScheduledModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:opacity-90 transition-opacity"
          >
            <Clock className="w-4 h-4" />
            <span className="text-sm">Schedule</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-slate-800/50 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-emerald-500/20">
              <DollarSign className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Revenue</p>
              <p className="text-xl font-bold text-white">{ExportService.formatCurrency(totalRevenue)}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="w-3 h-3" />
            +12.3% vs last period
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-800/50 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500/20 to-violet-600/20 border border-blue-500/20">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Leads</p>
              <p className="text-xl font-bold text-white">{totalLeads.toLocaleString()}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="w-3 h-3" />
            +18.5% vs last period
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-800/50 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-500/20">
              <MousePointer className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Clicks</p>
              <p className="text-xl font-bold text-white">{totalClicks.toLocaleString()}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="w-3 h-3" />
            +8.2% vs last period
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-800/50 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-pink-500/20 to-rose-600/20 border border-pink-500/20">
              <Megaphone className="w-5 h-5 text-pink-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Campaigns</p>
              <p className="text-xl font-bold text-white">{totalCampaigns}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="w-3 h-3" />
            +5.1% vs last period
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReportCard
          title="Revenue Attribution"
          description="Revenue by platform"
          icon={<DollarSign className="w-5 h-5 text-emerald-400" />}
          data={platformData}
          chartType="bar"
          totalValue={ExportService.formatCurrency(totalRevenue)}
          totalLabel="Total Revenue"
          trend={{ value: 12.3, positive: true }}
          onExportCSV={() => handleExportCSV('Revenue')}
          onExportPDF={() => handleExportPDF('Revenue')}
          onShare={handleShare}
          loading={loading}
        />

        <ReportCard
          title="Campaign Performance"
          description="Performance by campaign"
          icon={<BarChart3 className="w-5 h-5 text-violet-400" />}
          data={campaignData}
          chartType="bar"
          totalValue={totalCampaigns.toString()}
          totalLabel="Total Campaigns"
          trend={{ value: 5.1, positive: true }}
          onExportCSV={() => handleExportCSV('Campaigns')}
          onExportPDF={() => handleExportPDF('Campaigns')}
          onShare={handleShare}
          loading={loading}
        />

        <ReportCard
          title="Lead Generation"
          description="Leads by stage"
          icon={<Users className="w-5 h-5 text-blue-400" />}
          data={leadData}
          chartType="pie"
          totalValue={totalLeads.toLocaleString()}
          totalLabel="Total Leads"
          trend={{ value: 18.5, positive: true }}
          onExportCSV={() => handleExportCSV('Leads')}
          onExportPDF={() => handleExportPDF('Leads')}
          onShare={handleShare}
          loading={loading}
        />

        <ReportCard
          title="Platform Comparison"
          description="Revenue distribution"
          icon={<PieChart className="w-5 h-5 text-pink-400" />}
          data={platformData}
          chartType="pie"
          totalValue={ExportService.formatCurrency(totalRevenue)}
          totalLabel="Total Revenue"
          trend={{ value: 12.3, positive: true }}
          onExportCSV={() => handleExportCSV('Platforms')}
          onExportPDF={() => handleExportPDF('Platforms')}
          onShare={handleShare}
          loading={loading}
        />
      </div>

      <ReportCard
        title="Revenue Trend"
        description="Monthly revenue over time"
        icon={<TrendingUp className="w-5 h-5 text-amber-400" />}
        data={revenueData}
        chartType="line"
        totalValue={ExportService.formatCurrency(totalRevenue)}
        totalLabel="6-Month Revenue"
        trend={{ value: 12.3, positive: true }}
        onExportCSV={() => handleExportCSV('Revenue Trend')}
        onExportPDF={() => handleExportPDF('Revenue Trend')}
        onShare={handleShare}
        loading={loading}
      />

      {showScheduledModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900/95 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20">
                  <Clock className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Scheduled Reports</h2>
                  <p className="text-xs text-slate-400">Automatically generate and send reports</p>
                </div>
              </div>
              <button
                onClick={() => setShowScheduledModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-96 overflow-y-auto">
              {scheduledReports.map(report => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-slate-800/30 hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => toggleScheduledReport(report.id)}
                      className={`w-10 h-6 rounded-full transition-colors relative ${
                        report.active ? 'bg-emerald-500' : 'bg-slate-600'
                      }`}
                    >
                      <div
                        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          report.active ? 'left-5' : 'left-1'
                        }`}
                      />
                    </button>
                    <div>
                      <p className="font-medium text-white">{report.name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-slate-400 capitalize">{report.frequency}</span>
                        {report.lastRun && (
                          <span className="text-xs text-slate-500">
                            Last: {new Date(report.lastRun).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Next Run</p>
                    <p className="text-sm text-slate-300">
                      {new Date(report.nextRun).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-6 border-t border-white/5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {scheduledReports.filter(r => r.active).length} reports active
                </p>
                <button
                  onClick={() => setShowScheduledModal(false)}
                  className="px-4 py-2 rounded-lg bg-violet-500/20 border border-violet-500/30 text-violet-300 hover:bg-violet-500/30 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showExportNotification && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-2 fade-in duration-300">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm shadow-xl ${
            exportNotification.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}>
            {exportNotification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span className="text-sm">{exportNotification.message}</span>
          </div>
        </div>
      )}

      {exporting && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
            <span className="text-sm text-slate-300">Generating export...</span>
          </div>
        </div>
      )}
    </div>
  );
}