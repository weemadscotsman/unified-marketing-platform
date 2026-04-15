'use client';

import { useState, useEffect, useMemo } from 'react';
import { auth } from '@/lib/firebase';
import { AttributionService } from '@/services/attribution';
import { Platform, Lead, Campaign, SocialPost } from '@/lib/types';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  Megaphone,
  Users,
  Clock,
  DollarSign,
  Plus,
  Mic2,
  Wand2,
  UserCheck,
  TrendingUp,
  TrendingDown,
  Instagram,
  Twitter,
  Linkedin,
  Facebook,
  Youtube,
  Calendar,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Target,
  Eye,
  MessageSquare,
  ChevronRight,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
  PauseCircle,
  Play,
  Bell,
  Settings,
  BarChart3,
  PieChart,
  Activity,
  ArrowRight,
  User,
  CreditCard,
  Send,
  FileText,
  Headphones
} from 'lucide-react';

interface DashboardStats {
  activeCampaigns: number;
  totalLeads: number;
  queuedPosts: number;
  revenueTracked: number;
  leadsGrowth: number;
  revenueGrowth: number;
  campaignsGrowth: number;
  postsGrowth: number;
}

interface ActivityItem {
  id: string;
  type: 'campaign' | 'lead' | 'post' | 'revenue' | 'ai';
  title: string;
  description: string;
  timestamp: string;
  user?: {
    name: string;
    avatar?: string;
  };
}

interface QuickAction {
  id: string;
  icon: React.ReactNode;
  label: string;
  description: string;
  shortcut: string;
  gradient: string;
  href?: string;
}

interface CampaignHealth {
  active: number;
  paused: number;
  completed: number;
  draft: number;
}

interface ScheduledPost {
  id: string;
  title: string;
  platform: Platform;
  scheduledFor: string;
  status: 'scheduled' | 'published' | 'failed';
}

interface LeadStage {
  name: string;
  count: number;
  value: number;
  color: string;
}

const SPARKLINE_POINTS = {
  campaigns: [12, 19, 15, 22, 18, 25, 12],
  leads: [420, 510, 490, 630, 720, 680, 847],
  posts: [28, 32, 25, 38, 42, 35, 34],
  revenue: [85000, 92000, 105000, 98000, 115000, 122000, 128450]
};

function generateSparklinePath(data: number[], width: number = 80, height: number = 32): string {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);
  
  return data.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / range) * height;
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');
}

const DEMO_STATS: DashboardStats = {
  activeCampaigns: 12,
  totalLeads: 847,
  queuedPosts: 34,
  revenueTracked: 128450,
  leadsGrowth: 18.5,
  revenueGrowth: 12.3,
  campaignsGrowth: 8.2,
  postsGrowth: -5.1
};

const DEMO_ACTIVITY: ActivityItem[] = [
  { id: '1', type: 'campaign', title: 'Summer Sale Campaign Launched', description: 'Multi-platform campaign activated across 5 channels', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), user: { name: 'Sarah Chen' } },
  { id: '2', type: 'lead', title: 'High-Value Lead Captured', description: 'Enterprise lead from LinkedIn - $12,500 potential', timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), user: { name: 'Mike Johnson' } },
  { id: '3', type: 'post', title: 'Content Auto-Posted', description: 'Scheduled post published to Instagram Reels', timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), user: { name: 'AI Assistant' } },
  { id: '4', type: 'revenue', title: 'Conversion Tracked', description: '$2,450 attributed to Twitter campaign', timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(), user: { name: 'Analytics' } },
  { id: '5', type: 'campaign', title: 'A/B Test Results', description: 'Variant B outperforming control by 23%', timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(), user: { name: 'Data Team' } },
  { id: '6', type: 'lead', title: 'Lead Stage Updated', description: 'Prospect moved to "Booked Demo" stage', timestamp: new Date(Date.now() - 1000 * 60 * 300).toISOString(), user: { name: 'James Wilson' } },
  { id: '7', type: 'ai', title: 'AI Insight Generated', description: 'Best posting time recommendation updated', timestamp: new Date(Date.now() - 1000 * 60 * 400).toISOString(), user: { name: 'AI Engine' } },
  { id: '8', type: 'post', title: 'Weekly Report Generated', description: 'Performance report ready for review', timestamp: new Date(Date.now() - 1000 * 60 * 500).toISOString(), user: { name: 'System' } }
];

const DEMO_PLATFORM_REVENUE = [
  { platform: Platform.Twitter, revenue: 45200, percentage: 35 },
  { platform: Platform.Instagram, revenue: 38100, percentage: 30 },
  { platform: Platform.LinkedIn, revenue: 22400, percentage: 17 },
  { platform: Platform.Facebook, revenue: 15800, percentage: 12 },
  { platform: Platform.GoogleBusiness, revenue: 6950, percentage: 6 }
];

const DEMO_CAMPAIGN_HEALTH: CampaignHealth = {
  active: 12,
  paused: 5,
  completed: 28,
  draft: 8
};

const DEMO_SCHEDULED_POSTS: ScheduledPost[] = [
  { id: '1', title: 'Product Launch Announcement', platform: Platform.Twitter, scheduledFor: new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString(), status: 'scheduled' },
  { id: '2', title: 'Behind the Scenes Story', platform: Platform.Instagram, scheduledFor: new Date(Date.now() + 1000 * 60 * 60 * 5).toISOString(), status: 'scheduled' },
  { id: '3', title: 'Case Study Highlight', platform: Platform.LinkedIn, scheduledFor: new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString(), status: 'scheduled' },
  { id: '4', title: 'Customer Testimonial', platform: Platform.Facebook, scheduledFor: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(), status: 'scheduled' }
];

const DEMO_LEAD_PIPELINE: LeadStage[] = [
  { name: 'New Leads', count: 312, value: 156000, color: 'from-blue-500 to-blue-600' },
  { name: 'Contacted', count: 245, value: 183750, color: 'from-violet-500 to-violet-600' },
  { name: 'Qualified', count: 156, value: 234000, color: 'from-purple-500 to-purple-600' },
  { name: 'Proposal', count: 89, value: 311500, color: 'from-pink-500 to-pink-600' },
  { name: 'Negotiation', count: 34, value: 204000, color: 'from-rose-500 to-rose-600' },
  { name: 'Closed Won', count: 11, value: 143000, color: 'from-emerald-500 to-emerald-600' }
];

const DEMO_QUICK_STATS = [
  { label: 'Avg. Click Rate', value: '3.42%', change: 12.5, positive: true },
  { label: 'Conversion Rate', value: '4.81%', change: 8.2, positive: true },
  { label: 'Avg. Session', value: '2m 34s', change: -3.1, positive: false },
  { label: 'Bounce Rate', value: '32.1%', change: 5.7, positive: false }
];

const DEMO_AI_INSIGHTS = [
  { type: 'opportunity', message: 'Your Instagram engagement peaks at 6-8 PM. Schedule more content during this window for 23% higher reach.' },
  { type: 'warning', message: 'LinkedIn campaign CTR dropped 15% this week. Consider refreshing ad copy or adjusting targeting.' },
  { type: 'success', message: 'Lead quality improved 28% since implementing AI scoring. Keep using the qualified leads filter.' }
];

const QUICK_ACTIONS: QuickAction[] = [
  { id: 'campaign', icon: <Megaphone className="w-6 h-6" />, label: 'Create Campaign', description: 'Start a new multi-platform campaign', shortcut: 'C', gradient: 'from-blue-500 to-violet-600' },
  { id: 'voice', icon: <Mic2 className="w-6 h-6" />, label: 'Voice War Room', description: 'AI-powered insights & voice commands', shortcut: 'W', gradient: 'from-emerald-500 to-teal-600' },
  { id: 'content', icon: <Wand2 className="w-6 h-6" />, label: 'Generate Content', description: 'AI-powered content creation', shortcut: 'G', gradient: 'from-amber-500 to-orange-600' },
  { id: 'leads', icon: <UserCheck className="w-6 h-6" />, label: 'View Leads', description: 'Manage your lead pipeline', shortcut: 'L', gradient: 'from-violet-500 to-purple-600' },
  { id: 'report', icon: <BarChart3 className="w-6 h-6" />, label: 'View Reports', description: 'Analytics & performance metrics', shortcut: 'R', gradient: 'from-pink-500 to-rose-600' },
  { id: 'settings', icon: <Settings className="w-6 h-6" />, label: 'Settings', description: 'Configure your workspace', shortcut: 'S', gradient: 'from-slate-500 to-slate-600' }
];

function formatCurrency(value: number): string {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${value.toLocaleString()}`;
}

function formatTimeAgo(timestamp: string): string {
  const seconds = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatScheduledTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  if (diffHours < 1) return 'In < 1h';
  if (diffHours < 24) return `In ${diffHours}h`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function getActivityIcon(type: ActivityItem['type']) {
  const iconMap = {
    campaign: <Megaphone className="w-4 h-4" />,
    lead: <Users className="w-4 h-4" />,
    post: <Clock className="w-4 h-4" />,
    revenue: <DollarSign className="w-4 h-4" />,
    ai: <Sparkles className="w-4 h-4" />
  };
  return iconMap[type] || <Activity className="w-4 h-4" />;
}

function getActivityColor(type: ActivityItem['type']): string {
  const colorMap = {
    campaign: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    lead: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    post: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
    revenue: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
    ai: 'text-pink-400 bg-pink-400/10 border-pink-400/20'
  };
  return colorMap[type] || 'text-slate-400 bg-slate-400/10 border-slate-400/20';
}

function getPlatformIcon(platform: Platform) {
  const iconMap = {
    [Platform.Twitter]: <Twitter className="w-4 h-4" />,
    [Platform.Instagram]: <Instagram className="w-4 h-4" />,
    [Platform.LinkedIn]: <Linkedin className="w-4 h-4" />,
    [Platform.Facebook]: <Facebook className="w-4 h-4" />,
    [Platform.YouTube]: <Youtube className="w-4 h-4" />,
    [Platform.GoogleBusiness]: <Target className="w-4 h-4" />,
    [Platform.TikTok]: <Zap className="w-4 h-4" />,
    [Platform.Email]: <Mail className="w-4 h-4" />
  };
  return iconMap[platform] || <TrendingUp className="w-4 h-4" />;
}

function getPlatformGradient(platform: Platform): string {
  const gradients: Record<Platform, string> = {
    [Platform.Twitter]: 'from-blue-400 to-blue-600',
    [Platform.Instagram]: 'from-pink-400 via-purple-500 to-purple-600',
    [Platform.LinkedIn]: 'from-sky-400 to-sky-600',
    [Platform.Facebook]: 'from-indigo-400 to-indigo-600',
    [Platform.GoogleBusiness]: 'from-green-400 to-green-600',
    [Platform.TikTok]: 'from-cyan-400 via-pink-500 to-pink-600',
    [Platform.Email]: 'from-gray-400 to-gray-600',
    [Platform.YouTube]: 'from-red-400 to-red-600'
  };
  return gradients[platform] || 'from-slate-400 to-slate-600';
}

function getUserInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getInsightIcon(type: string) {
  switch (type) {
    case 'opportunity': return <Lightbulb className="w-4 h-4 text-amber-400" />;
    case 'warning': return <AlertCircle className="w-4 h-4 text-orange-400" />;
    case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    default: return <Sparkles className="w-4 h-4 text-violet-400" />;
  }
}

function getInsightColor(type: string): string {
  switch (type) {
    case 'opportunity': return 'border-amber-500/30 bg-amber-500/5';
    case 'warning': return 'border-orange-500/30 bg-orange-500/5';
    case 'success': return 'border-emerald-500/30 bg-emerald-500/5';
    default: return 'border-violet-500/30 bg-violet-500/5';
  }
}

function SparklineChart({ data, color }: { data: number[], color: string }) {
  const path = generateSparklinePath(data);
  const areaPath = `${path} L 80 32 L 0 32 Z`;
  
  return (
    <svg width="80" height="32" className="overflow-visible">
      <defs>
        <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#gradient-${color})`} />
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RingChart({ percentage, size = 80, strokeWidth = 8, gradient }: { percentage: number, size?: number, strokeWidth?: number, gradient: string }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;
  
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-slate-700"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#ring-gradient)"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-1000 ease-out"
      />
      <defs>
        <linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>(DEMO_STATS);
  const [activity, setActivity] = useState<ActivityItem[]>(DEMO_ACTIVITY);
  const [platformRevenue, setPlatformRevenue] = useState<{ platform: Platform; revenue: number; percentage: number }[]>(DEMO_PLATFORM_REVENUE);
  const [campaignHealth] = useState<CampaignHealth>(DEMO_CAMPAIGN_HEALTH);
  const [scheduledPosts] = useState<ScheduledPost[]>(DEMO_SCHEDULED_POSTS);
  const [leadPipeline] = useState<LeadStage[]>(DEMO_LEAD_PIPELINE);
  const [loading, setLoading] = useState(true);
  const [useDemoData, setUseDemoData] = useState(false);
  const [hoveredAction, setHoveredAction] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboardData() {
      if (!auth.currentUser) {
        setUseDemoData(true);
        setLoading(false);
        return;
      }

      const uid = auth.currentUser.uid;

      try {
        const [campaignsSnap, leadsSnap, postsSnap, revenueData] = await Promise.all([
          getDocs(query(collection(db, 'campaigns'), where('uid', '==', uid), where('active', '==', true))),
          getDocs(query(collection(db, 'leads'), where('uid', '==', uid))),
          getDocs(query(collection(db, 'contentQueue'))),
          AttributionService.getRevenueByPlatform(uid)
        ]);

        const activeCampaigns = campaignsSnap.size;
        const totalLeads = leadsSnap.size;
        const queuedPosts = postsSnap.docs.filter(d => d.data().status === 'pending').length;
        const revenueTracked = revenueData.reduce((sum, p) => sum + p.revenue, 0);

        setStats({ activeCampaigns, totalLeads, queuedPosts, revenueTracked, leadsGrowth: 18.5, revenueGrowth: 12.3, campaignsGrowth: 8.2, postsGrowth: -5.1 });
        setPlatformRevenue(revenueData.length > 0 ? revenueData.map(p => ({ ...p, percentage: (p.revenue / revenueData.reduce((s, x) => s + x.revenue, 0)) * 100 })) : DEMO_PLATFORM_REVENUE);

        const recentLeads = leadsSnap.docs.slice(0, 3).map(d => ({
          id: d.id,
          type: 'lead' as const,
          title: `Lead: ${d.data().name}`,
          description: `${d.data().stage} - $${d.data().value}`,
          timestamp: d.data().createdAt || new Date().toISOString()
        }));

        const recentCampaigns = campaignsSnap.docs.slice(0, 2).map(d => ({
          id: d.id,
          type: 'campaign' as const,
          title: `Campaign: ${d.data().name}`,
          description: `${d.data().platforms?.length || 0} platforms`,
          timestamp: d.data().createdAt || new Date().toISOString()
        }));

        const combinedActivity = [...recentLeads, ...recentCampaigns]
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          .slice(0, 6);

        if (combinedActivity.length > 0) {
          setActivity(combinedActivity);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setUseDemoData(true);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  const maxRevenue = Math.max(...platformRevenue.map(p => p.revenue), 1);
  const totalHealth = campaignHealth.active + campaignHealth.paused + campaignHealth.completed + campaignHealth.draft;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {useDemoData && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-amber-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          Using demo data. Connect Firebase to see real metrics.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          icon={<Megaphone className="w-5 h-5" />}
          label="Active Campaigns"
          value={stats.activeCampaigns.toString()}
          growth={stats.campaignsGrowth}
          sparklineData={SPARKLINE_POINTS.campaigns}
          gradient="from-blue-500 to-violet-600"
          color="blue"
        />
        <StatsCard
          icon={<Users className="w-5 h-5" />}
          label="Total Leads"
          value={stats.totalLeads.toLocaleString()}
          growth={stats.leadsGrowth}
          sparklineData={SPARKLINE_POINTS.leads}
          gradient="from-emerald-500 to-teal-600"
          color="emerald"
        />
        <StatsCard
          icon={<Clock className="w-5 h-5" />}
          label="Queued Posts"
          value={stats.queuedPosts.toString()}
          growth={stats.postsGrowth}
          sparklineData={SPARKLINE_POINTS.posts}
          gradient="from-amber-500 to-orange-600"
          color="amber"
        />
        <StatsCard
          icon={<DollarSign className="w-5 h-5" />}
          label="Revenue Tracked"
          value={formatCurrency(stats.revenueTracked)}
          growth={stats.revenueGrowth}
          sparklineData={SPARKLINE_POINTS.revenue}
          gradient="from-violet-500 to-purple-600"
          color="violet"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20">
                <Zap className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Quick Actions</h2>
                <p className="text-xs text-slate-400">Keyboard shortcuts available</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <kbd className="px-2 py-1 rounded bg-slate-700/50 border border-slate-600/50 text-slate-300">?</kbd>
              <span>for help</span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <div
                key={action.id}
                className="relative group"
                onMouseEnter={() => setHoveredAction(action.id)}
                onMouseLeave={() => setHoveredAction(null)}
              >
                <button className="w-full relative overflow-hidden rounded-xl border border-white/10 bg-slate-900/50 p-4 text-center transition-all duration-300 hover:border-white/20 hover:bg-slate-800/70 hover:scale-105 hover:shadow-lg hover:shadow-violet-500/10">
                  <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-0 group-hover:opacity-20 transition-opacity duration-300`} />
                  <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${action.gradient} mb-3 transition-transform duration-300 group-hover:scale-110`}>
                    {action.icon}
                  </div>
                  <p className="font-medium text-white text-sm group-hover:text-violet-300 transition-colors">{action.label}</p>
                </button>
                
                <div className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-slate-900/95 border border-white/10 backdrop-blur-sm text-xs text-white whitespace-nowrap transition-all duration-200 ${hoveredAction === action.id ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
                  <div className="text-slate-400 text-[10px] mb-1">{action.description}</div>
                  <div className="flex items-center justify-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-700/50 border border-slate-600/50 text-violet-300">{action.shortcut}</kbd>
                    <span className="text-slate-500">to open</span>
                  </div>
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-slate-900/95" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-slate-800/50 backdrop-blur-xl overflow-hidden">
          <div className="flex items-center justify-between p-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-600/20 border border-pink-500/20">
                <Activity className="w-5 h-5 text-pink-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
            </div>
            <button className="text-xs text-slate-400 hover:text-violet-400 transition-colors flex items-center gap-1">
              View all <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="px-6 pb-6 max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-px bg-gradient-to-b from-violet-500/50 via-pink-500/50 to-transparent" />
              <div className="space-y-4">
                {activity.map((item, index) => (
                  <div key={item.id} className="relative flex items-start gap-4 pl-8">
                    <div className={`absolute left-2.5 w-3 h-3 rounded-full border-2 border-slate-800 ${getActivityColor(item.type).split(' ')[0]} ${getActivityColor(item.type).split(' ')[1]}`} />
                    <div className={`flex-shrink-0 p-2 rounded-lg border ${getActivityColor(item.type)}`}>
                      {getActivityIcon(item.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-white truncate">{item.title}</p>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{item.description}</p>
                      <div className="flex items-center gap-3 mt-2">
                        {item.user && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                              <span className="text-[8px] font-medium text-white">{getUserInitials(item.user.name)}</span>
                            </div>
                            <span className="text-xs text-slate-500">{item.user.name}</span>
                          </div>
                        )}
                        <span className="text-xs text-slate-500">{formatTimeAgo(item.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-600/20 border border-blue-500/20">
                <BarChart3 className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Platform Performance</h2>
                <p className="text-xs text-slate-400">Revenue distribution by channel</p>
              </div>
            </div>
            <span className="text-sm text-slate-400">{formatCurrency(stats.revenueTracked)} total</span>
          </div>
          <div className="space-y-4">
            {platformRevenue.slice(0, 5).map(({ platform, revenue, percentage }) => {
              const barWidth = (revenue / maxRevenue) * 100;
              return (
                <div key={platform} className="group flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${getPlatformGradient(platform)} flex items-center justify-center flex-shrink-0`}>
                    {getPlatformIcon(platform)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-white capitalize">{platform.replace(/_/g, ' ')}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-300">{formatCurrency(revenue)}</span>
                        <span className="text-xs text-slate-500">{percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-700/50 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${getPlatformGradient(platform)} transition-all duration-700 ease-out group-hover:shadow-lg group-hover:shadow-violet-500/20`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-emerald-500/20">
                <PieChart className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Campaign Health</h2>
                <p className="text-xs text-slate-400">Status distribution</p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-8">
            <div className="relative">
              <svg width="120" height="120" className="transform -rotate-90">
                <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="12" className="text-slate-700" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="url(#campaign-active)" strokeWidth="12" strokeDasharray={`${(campaignHealth.active / totalHealth) * 314} 314`} strokeLinecap="round" className="transition-all duration-1000" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="url(#campaign-paused)" strokeWidth="12" strokeDasharray={`${(campaignHealth.paused / totalHealth) * 314} 314`} strokeDashoffset={`${-(campaignHealth.active / totalHealth) * 314}`} strokeLinecap="round" className="transition-all duration-1000" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="url(#campaign-completed)" strokeWidth="12" strokeDasharray={`${(campaignHealth.completed / totalHealth) * 314} 314`} strokeDashoffset={`${-((campaignHealth.active + campaignHealth.paused) / totalHealth) * 314}`} strokeLinecap="round" className="transition-all duration-1000" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="url(#campaign-draft)" strokeWidth="12" strokeDasharray={`${(campaignHealth.draft / totalHealth) * 314} 314`} strokeDashoffset={`${-((campaignHealth.active + campaignHealth.paused + campaignHealth.completed) / totalHealth) * 314}`} strokeLinecap="round" className="transition-all duration-1000" />
                <defs>
                  <linearGradient id="campaign-active" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#22c55e" />
                    <stop offset="100%" stopColor="#14b8a6" />
                  </linearGradient>
                  <linearGradient id="campaign-paused" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#fbbf24" />
                  </linearGradient>
                  <linearGradient id="campaign-completed" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                  <linearGradient id="campaign-draft" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#64748b" />
                    <stop offset="100%" stopColor="#94a3b8" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{totalHealth}</div>
                  <div className="text-xs text-slate-400">Total</div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600" />
                <div>
                  <div className="text-sm font-medium text-white">{campaignHealth.active}</div>
                  <div className="text-xs text-slate-400">Active</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-amber-500 to-yellow-600" />
                <div>
                  <div className="text-sm font-medium text-white">{campaignHealth.paused}</div>
                  <div className="text-xs text-slate-400">Paused</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-violet-500 to-purple-600" />
                <div>
                  <div className="text-sm font-medium text-white">{campaignHealth.completed}</div>
                  <div className="text-xs text-slate-400">Completed</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-slate-500 to-slate-600" />
                <div>
                  <div className="text-sm font-medium text-white">{campaignHealth.draft}</div>
                  <div className="text-xs text-slate-400">Draft</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 rounded-2xl border border-white/10 bg-slate-800/50 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-semibold text-white">Quick Stats</h3>
            </div>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="space-y-4">
            {DEMO_QUICK_STATS.map((stat, index) => (
              <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50 border border-white/5 hover:border-white/10 transition-colors">
                <div>
                  <div className="text-xs text-slate-400">{stat.label}</div>
                  <div className="text-lg font-bold text-white">{stat.value}</div>
                </div>
                <div className={`flex items-center gap-0.5 text-xs font-medium ${stat.positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {stat.positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {Math.abs(stat.change)}%
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20">
                <Sparkles className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">AI Insights</h2>
                <p className="text-xs text-slate-400">Generated recommendations</p>
              </div>
            </div>
            <button className="p-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-400 hover:bg-violet-500/20 transition-colors">
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            {DEMO_AI_INSIGHTS.map((insight, index) => (
              <div key={index} className={`flex items-start gap-3 p-3 rounded-xl border ${getInsightColor(insight.type)}`}>
                {getInsightIcon(insight.type)}
                <p className="text-sm text-slate-300 leading-relaxed">{insight.message}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-slate-800/50 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-600/20 border border-pink-500/20">
                <Calendar className="w-4 h-4 text-pink-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Upcoming</h3>
                <p className="text-xs text-slate-400">Scheduled posts</p>
              </div>
            </div>
            <span className="text-xs text-slate-400">{scheduledPosts.length} scheduled</span>
          </div>
          <div className="space-y-3">
            {scheduledPosts.slice(0, 3).map((post) => (
              <div key={post.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-900/50 border border-white/5 hover:border-white/10 transition-colors group">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${getPlatformGradient(post.platform)} flex items-center justify-center flex-shrink-0`}>
                  {getPlatformIcon(post.platform)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{post.title}</p>
                  <p className="text-xs text-slate-400">{formatScheduledTime(post.scheduledFor)}</p>
                </div>
                <button className="p-1 rounded hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100">
                  <Play className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 py-2 rounded-lg border border-dashed border-white/10 text-xs text-slate-400 hover:text-violet-400 hover:border-violet-500/30 transition-colors">
            View all scheduled posts
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/20">
              <Target className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Lead Pipeline</h2>
              <p className="text-xs text-slate-400">Conversion funnel visualization</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm font-medium text-white">{leadPipeline[leadPipeline.length - 1].count} Closed</div>
              <div className="text-xs text-slate-400">{formatCurrency(leadPipeline[leadPipeline.length - 1].value)}</div>
            </div>
          </div>
        </div>
        
        <div className="flex items-stretch gap-2">
          {leadPipeline.map((stage, index) => {
            const maxCount = leadPipeline[0].count;
            const heightPercent = (stage.count / maxCount) * 100;
            const isLast = index === leadPipeline.length - 1;
            
            return (
              <div key={stage.name} className="flex-1 group">
                <div className="h-48 flex flex-col items-center justify-end mb-2">
                  <div className="w-full flex flex-col items-center">
                    <div
                      className={`w-full max-w-16 rounded-t-xl bg-gradient-to-t ${stage.color} transition-all duration-500 hover:shadow-lg hover:shadow-violet-500/20 relative overflow-hidden`}
                      style={{ height: `${Math.max(heightPercent, 8)}%` }}
                    >
                      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                    </div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-bold text-white">{stage.count}</div>
                  <div className={`text-xs ${isLast ? 'text-emerald-400' : 'text-slate-400'} mt-0.5`}>{stage.name}</div>
                  <div className="text-xs text-slate-500">{formatCurrency(stage.value)}</div>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Users className="w-3 h-3" />
            <span>{leadPipeline.reduce((sum, s) => sum + s.count, 0)} Total Leads</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <DollarSign className="w-3 h-3" />
            <span>{formatCurrency(leadPipeline.reduce((sum, s) => sum + s.value, 0))} Total Pipeline Value</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <TrendingUp className="w-3 h-3" />
            <span>{((leadPipeline[leadPipeline.length - 1].count / leadPipeline[0].count) * 100).toFixed(1)}% Close Rate</span>
          </div>
        </div>
      </div>

      <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-50">
        <button className="w-12 h-12 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all duration-300 flex items-center justify-center hover:scale-110">
          <Bell className="w-5 h-5" />
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 border-2 border-slate-900 text-[10px] font-bold flex items-center justify-center">3</div>
        </button>
        <button className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/25 hover:shadow-pink-500/40 transition-all duration-300 flex items-center justify-center hover:scale-110">
          <MessageSquare className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

function StatsCard({
  icon,
  label,
  value,
  growth,
  sparklineData,
  gradient,
  color
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  growth: number;
  sparklineData: number[];
  gradient: string;
  color: string;
}) {
  const isPositive = growth >= 0;
  
  return (
    <div className="group rounded-2xl border border-white/10 bg-slate-800/50 p-5 backdrop-blur-sm hover:border-white/20 transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/5">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-2.5 rounded-xl bg-gradient-to-br ${gradient}`}>
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-sm font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'} ${isPositive ? 'bg-emerald-400/10' : 'bg-rose-400/10'} px-2 py-1 rounded-full`}>
          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {Math.abs(growth)}%
        </div>
      </div>
      
      <div className="flex items-end justify-between">
        <div>
          <p className="text-3xl font-bold text-white mb-1">{value}</p>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="text-xs text-slate-500 mt-1">vs last period</p>
        </div>
        <div className={`text-${color}-400`}>
          <SparklineChart data={sparklineData} color={color} />
        </div>
      </div>
      
      <div className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${gradient} opacity-0 group-hover:opacity-100 transition-opacity rounded-b-2xl`} />
    </div>
  );
}

function Mail(props: React.SVGProps<SVGSVGElement> & { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className} {...props}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}
