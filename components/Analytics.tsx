'use client';

import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { AttributionService, ROIMetrics } from '@/services/attribution';
import { Platform } from '@/lib/types';

export default function Analytics() {
  const [metrics, setMetrics] = useState<ROIMetrics | null>(null);
  const [platformRevenue, setPlatformRevenue] = useState<{ platform: Platform; revenue: number }[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAnalytics() {
      if (!auth.currentUser) return;

      const uid = auth.currentUser.uid;

      try {
        const [metricsData, revenueData] = await Promise.all([
          AttributionService.getPlatformAnalytics(uid, selectedPlatform),
          AttributionService.getRevenueByPlatform(uid)
        ]);

        setMetrics(metricsData);
        setPlatformRevenue(revenueData);
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, [selectedPlatform]);

  const getMaxRevenue = () => Math.max(...platformRevenue.map(p => p.revenue), 1);

  const getPlatformColor = (platform: Platform) => {
    const colors: Record<Platform, string> = {
      [Platform.Twitter]: 'from-blue-400 to-blue-600',
      [Platform.Instagram]: 'from-pink-400 to-purple-600',
      [Platform.LinkedIn]: 'from-sky-400 to-sky-600',
      [Platform.Facebook]: 'from-indigo-400 to-indigo-600',
      [Platform.GoogleBusiness]: 'from-green-400 to-green-600',
      [Platform.TikTok]: 'from-cyan-400 to-pink-600',
      [Platform.YouTube]: 'from-red-400 to-red-600',
      [Platform.Email]: 'from-gray-400 to-gray-600'
    };
    return colors[platform] || 'from-slate-400 to-slate-600';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Analytics</h1>
        <p className="mt-2 text-slate-400">Track your marketing ROI and attribution</p>
      </div>

      {metrics && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total Revenue"
            value={`$${metrics.totalRevenue.toLocaleString()}`}
            subtitle={`${metrics.roi.toFixed(1)}% ROI`}
            trend={metrics.roi > 0 ? 'up' : 'down'}
          />
          <MetricCard
            title="Total Leads"
            value={metrics.totalLeads.toString()}
            subtitle={`$${metrics.costPerLead.toFixed(2)} per lead`}
          />
          <MetricCard
            title="Total Clicks"
            value={metrics.totalClicks.toString()}
            subtitle={`${metrics.conversionRate.toFixed(1)}% conversion`}
          />
          <MetricCard
            title="Campaigns"
            value={platformRevenue.length.toString()}
            subtitle="Active platforms"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Revenue by Platform</h2>

          {platformRevenue.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No revenue data yet</p>
          ) : (
            <div className="space-y-4">
              {platformRevenue.map(({ platform, revenue }) => (
                <div key={platform} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300">{platform}</span>
                    <span className="text-white font-medium">${revenue.toLocaleString()}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div
                      className={`h-2 rounded-full bg-gradient-to-r ${getPlatformColor(platform)}`}
                      style={{ width: `${(revenue / getMaxRevenue()) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Top Performing Posts</h2>
          <div className="space-y-3">
            <p className="text-center text-slate-400 py-8">Post performance data will appear here</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h2 className="text-lg font-semibold text-white mb-4">Attribution Timeline</h2>
        <p className="text-center text-slate-400 py-8">Multi-touch attribution tracking over time</p>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  trend
}: {
  title: string;
  value: string;
  subtitle: string;
  trend?: 'up' | 'down';
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
      <p className="text-sm font-medium text-slate-400">{title}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="text-3xl font-bold text-white">{value}</p>
        {trend && (
          <span className={trend === 'up' ? 'text-green-400' : 'text-red-400'}>
            {trend === 'up' ? '↑' : '↓'}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}