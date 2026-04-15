'use client';

import { useState } from 'react';
import {
  BarChart3,
  Download,
  Share2,
  FileText,
  FileSpreadsheet,
  Calendar,
  TrendingUp,
  Users,
  DollarSign,
  MousePointer,
  PieChart,
  ChevronDown,
  Loader2
} from 'lucide-react';

interface ChartData {
  label: string;
  value: number;
  color?: string;
}

interface ReportCardProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  data?: ChartData[];
  chartType?: 'bar' | 'pie' | 'line';
  totalValue?: string | number;
  totalLabel?: string;
  trend?: { value: number; positive: boolean };
  onExportCSV?: () => void;
  onExportPDF?: () => void;
  onShare?: () => void;
  loading?: boolean;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

const DEFAULT_COLORS = [
  'from-blue-500 to-blue-600',
  'from-violet-500 to-violet-600',
  'from-emerald-500 to-emerald-600',
  'from-amber-500 to-amber-600',
  'from-pink-500 to-pink-600',
  'from-cyan-500 to-cyan-600',
  'from-purple-500 to-purple-600',
  'from-rose-500 to-rose-600'
];

function BarChart({ data }: { data: ChartData[] }) {
  const maxValue = Math.max(...data.map(d => d.value), 1);

  return (
    <div className="flex items-end gap-2 h-32">
      {data.map((item, index) => {
        const heightPercent = (item.value / maxValue) * 100;
        const color = item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length];
        
        return (
          <div key={item.label} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex flex-col items-center justify-end h-24">
              <div
                className={`w-full max-w-8 rounded-t-md bg-gradient-to-t ${color} transition-all duration-500 hover:opacity-80`}
                style={{ height: `${Math.max(heightPercent, 4)}%` }}
              />
            </div>
            <span className="text-xs text-slate-400 truncate max-w-full">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function PieChartComponent({ data }: { data: ChartData[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = 0;

  const slices = data.map((item, index) => {
    const percentage = total > 0 ? (item.value / total) * 100 : 0;
    const angle = (percentage / 100) * 360;
    const startAngle = currentAngle;
    currentAngle += angle;
    const color = item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length];

    return {
      ...item,
      percentage,
      startAngle,
      endAngle: currentAngle,
      color
    };
  });

  return (
    <div className="flex items-center justify-center gap-6">
      <div className="relative w-32 h-32">
        <svg viewBox="0 0 100 100" className="transform -rotate-90">
          {slices.map((slice, index) => {
            const startRad = (slice.startAngle * Math.PI) / 180;
            const endRad = (slice.endAngle * Math.PI) / 180;
            const largeArc = slice.endAngle - slice.startAngle > 180 ? 1 : 0;
            
            const x1 = 50 + 45 * Math.cos(startRad);
            const y1 = 50 + 45 * Math.sin(startRad);
            const x2 = 50 + 45 * Math.cos(endRad);
            const y2 = 50 + 45 * Math.sin(endRad);

            const pathData = slice.percentage === 100
              ? `M 50 5 A 45 45 0 1 1 49.99 5 Z`
              : `M 50 50 L ${x1} ${y1} A 45 45 0 ${largeArc} 1 ${x2} ${y2} Z`;

            return (
              <path
                key={slice.label}
                d={pathData}
                className={`fill-current transition-all duration-300`}
                style={{ color: getComputedColor(slice.color) }}
              />
            );
          })}
          <circle cx="50" cy="50" r="25" className="fill-slate-800" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold text-white">{total}</span>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {slices.map((slice, index) => (
          <div key={slice.label} className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full bg-gradient-to-r ${slice.color}`}
            />
            <span className="text-xs text-slate-300">{slice.label}</span>
            <span className="text-xs text-slate-500">{slice.percentage.toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChart({ data }: { data: ChartData[] }) {
  const maxValue = Math.max(...data.map(d => d.value), 1);
  const points = data.map((item, index) => ({
    x: (index / (data.length - 1)) * 100,
    y: 100 - (item.value / maxValue) * 80
  }));

  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${pathData} L 100 100 L 0 100 Z`;

  return (
    <div className="h-32 relative">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <defs>
          <linearGradient id="line-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#line-gradient)" />
        <path
          d={pathData}
          fill="none"
          stroke="#6366f1"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="2"
            fill="#6366f1"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <div className="absolute bottom-0 left-0 right-0 flex justify-between px-1">
        {data.map((item, index) => (
          <span key={index} className="text-xs text-slate-500 truncate">
            {index === 0 || index === data.length - 1 ? item.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

function getComputedColor(colorClass: string): string {
  const colorMap: Record<string, string> = {
    'from-blue-500 to-blue-600': '#3b82f6',
    'from-violet-500 to-violet-600': '#8b5cf6',
    'from-emerald-500 to-emerald-600': '#10b981',
    'from-amber-500 to-amber-600': '#f59e0b',
    'from-pink-500 to-pink-600': '#ec4899',
    'from-cyan-500 to-cyan-600': '#06b6d4',
    'from-purple-500 to-purple-600': '#a855f7',
    'from-rose-500 to-rose-600': '#f43f5e'
  };
  return colorMap[colorClass] || '#6366f1';
}

export default function ReportCard({
  title,
  description,
  icon,
  data,
  chartType = 'bar',
  totalValue,
  totalLabel,
  trend,
  onExportCSV,
  onExportPDF,
  onShare,
  loading = false,
  actions,
  children
}: ReportCardProps) {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const renderChart = () => {
    if (!data || data.length === 0) {
      return (
        <div className="h-32 flex items-center justify-center text-slate-500 text-sm">
          No data available
        </div>
      );
    }

    switch (chartType) {
      case 'pie':
        return <PieChartComponent data={data} />;
      case 'line':
        return <LineChart data={data} />;
      default:
        return <BarChart data={data} />;
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-800/50 backdrop-blur-xl overflow-hidden">
      <div className="p-5 border-b border-white/5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20">
                {icon}
              </div>
            )}
            <div>
              <h3 className="font-semibold text-white">{title}</h3>
              {description && (
                <p className="text-xs text-slate-400 mt-0.5">{description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {actions && <div>{actions}</div>}

            {(onExportCSV || onExportPDF || onShare) && (
              <div className="relative">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="p-2 rounded-lg bg-slate-700/50 border border-white/10 text-slate-300 hover:text-white hover:bg-slate-600/50 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>

                {showExportMenu && (
                  <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-slate-900/95 border border-white/10 backdrop-blur-sm shadow-xl z-10 py-1">
                    {onExportCSV && (
                      <button
                        onClick={() => {
                          onExportCSV();
                          setShowExportMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-800/50 hover:text-white flex items-center gap-2"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        Export CSV
                      </button>
                    )}
                    {onExportPDF && (
                      <button
                        onClick={() => {
                          onExportPDF();
                          setShowExportMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-800/50 hover:text-white flex items-center gap-2"
                      >
                        <FileText className="w-4 h-4" />
                        Export PDF
                      </button>
                    )}
                    {onShare && (
                      <button
                        onClick={() => {
                          onShare();
                          setShowExportMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-800/50 hover:text-white flex items-center gap-2"
                      >
                        <Share2 className="w-4 h-4" />
                        Share
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {(totalValue !== undefined || trend) && (
          <div className="flex items-end gap-4 mt-4">
            {totalValue !== undefined && (
              <div>
                <span className="text-xs text-slate-500">{totalLabel || 'Total'}</span>
                <p className="text-2xl font-bold text-white">{totalValue}</p>
              </div>
            )}
            {trend && (
              <div className={`flex items-center gap-1 text-sm font-medium ${trend.positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                <TrendingUp className={`w-4 h-4 ${!trend.positive && 'rotate-180'}`} />
                {Math.abs(trend.value)}%
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-5">
        {loading ? (
          <div className="h-32 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
          </div>
        ) : (
          renderChart()
        )}
      </div>

      {children && (
        <div className="px-5 pb-5">
          {children}
        </div>
      )}
    </div>
  );
}

export { BarChart, PieChartComponent, LineChart };
export type { ChartData };