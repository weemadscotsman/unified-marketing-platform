'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  Megaphone, Users, Clock, DollarSign, Mic2, Wand2, 
  TrendingUp, Sparkles, Zap, BarChart3, Target, MessageSquare,
  Instagram, Twitter, Linkedin, Facebook, Youtube
} from 'lucide-react';
import { Platform, PostStatus, SocialPost, BusinessProfile } from '@/lib/types';

const DEMO_PROFILE = {
  id: 'demo-profile',
  uid: 'demo',
  businessName: 'Demo Business Co.',
  industry: 'Technology',
  targetAudience: 'Small business owners',
  MaddoxPlaybook: {
    volumeModeActive: true,
    dailyPostLimit: 3,
    aiContentTone: 'professional',
    autoCrossPost: true
  },
  createdAt: new Date().toISOString()
} as unknown as BusinessProfile;

const DEMO_POSTS = [
  {
    id: 'demo-1',
    platform: Platform.Instagram,
    content: 'Excited to announce our new product launch! 🚀 Building the future of marketing automation.',
    status: PostStatus.Scheduled,
    scheduledTime: new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString(),
    engagementPrediction: 72,
    campaignId: 'demo-campaign'
  },
  {
    id: 'demo-2',
    platform: Platform.Twitter,
    content: 'Just wrapped up an amazing strategy session. The future is AI-powered marketing! #marketing #ai',
    status: PostStatus.Draft,
    engagementPrediction: 65,
    campaignId: 'demo-campaign'
  },
  {
    id: 'demo-3',
    platform: Platform.LinkedIn,
    content: 'Thrilled to share our latest case study. See how we increased ROI by 340% for a B2B client.',
    status: PostStatus.Posted,
    postedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    engagementPrediction: 58,
    campaignId: 'demo-campaign'
  },
  {
    id: 'demo-4',
    platform: Platform.Facebook,
    content: 'Join us for a free webinar on AI-powered marketing strategies. Limited spots available!',
    status: PostStatus.Scheduled,
    scheduledTime: new Date(Date.now() + 1000 * 60 * 60 * 5).toISOString(),
    engagementPrediction: 81,
    campaignId: 'demo-campaign'
  }
];

const DEMO_ANALYTICS = {
  totalRevenue: 128450,
  roi: 340.2,
  totalLeads: 847,
  costPerLead: 12.50,
  totalClicks: 23456,
  conversionRate: 3.6,
  platformRevenue: [
    { platform: Platform.Twitter, revenue: 45200 },
    { platform: Platform.Instagram, revenue: 38100 },
    { platform: Platform.LinkedIn, revenue: 22400 },
    { platform: Platform.Facebook, revenue: 15800 },
    { platform: Platform.GoogleBusiness, revenue: 6950 }
  ]
};

const DEMO_WARROOM_PLAN = {
  campaignName: 'Q2 Growth Campaign',
  goal: 'Increase qualified leads by 150%',
  tone: 'Professional yet approachable',
  platforms: ['LinkedIn', 'Instagram', 'Twitter'],
  strategySummary: 'Multi-channel approach focusing on thought leadership content, engaging with industry communities, and targeted lead gen campaigns.'
};

const FEATURE_SHOWCASE = [
  {
    icon: <Mic2 className="w-6 h-6" />,
    title: 'Voice War Room',
    description: 'Create campaigns using voice commands with AI-powered strategic planning',
    gradient: 'from-emerald-500 to-teal-600',
    href: '/war-room'
  },
  {
    icon: <Wand2 className="w-6 h-6" />,
    title: 'Content Automation',
    description: 'AI-generated posts scheduled across all major platforms',
    gradient: 'from-amber-500 to-orange-600',
    href: '/queue'
  },
  {
    icon: <BarChart3 className="w-6 h-6" />,
    title: 'Analytics Dashboard',
    description: 'Track ROI, attribution, and performance metrics in real-time',
    gradient: 'from-blue-500 to-violet-600',
    href: '/analytics'
  },
  {
    icon: <Target className="w-6 h-6" />,
    title: 'Campaign Management',
    description: 'Launch multi-platform campaigns with automated optimization',
    gradient: 'from-pink-500 to-rose-600',
    href: '/campaigns'
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: 'Lead Tracking',
    description: 'Full-funnel lead management with conversion attribution',
    gradient: 'from-violet-500 to-purple-600',
    href: '/leads'
  },
  {
    icon: <MessageSquare className="w-6 h-6" />,
    title: 'Smart Inbox',
    description: 'Unified messaging across all platforms with AI responses',
    gradient: 'from-cyan-500 to-blue-600',
    href: '/inbox'
  }
];

export default function DemoPage() {
  const [warRoomConnected, setWarRoomConnected] = useState(false);
  const [showPlan, setShowPlan] = useState(false);

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-50 border-b border-amber-500/20 bg-amber-500/10 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-amber-400 font-medium text-sm">Demo Mode — Experience all features without signing up</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/20 px-4 py-1.5 mb-4">
            <Zap className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium text-purple-300">Interactive Demo</span>
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">
            Welcome to <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Unified</span>
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Your AI-powered marketing command center. Explore all features below without needing an account.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Mic2 className="w-5 h-5 text-emerald-400" />
              Voice War Room
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              Experience AI-powered campaign creation using voice commands. Just speak your strategy and watch the AI commander build your battle plan.
            </p>
            
            <div className="flex flex-col items-center gap-4">
              <div className={`h-32 w-32 rounded-full ${warRoomConnected ? 'animate-pulse bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-slate-700'} flex items-center justify-center transition-all duration-500`}>
                <span className="text-4xl">{warRoomConnected ? '🎙️' : '🔇'}</span>
              </div>
              
              <button
                onClick={() => { setWarRoomConnected(!warRoomConnected); if (!warRoomConnected) setTimeout(() => setShowPlan(true), 2000); }}
                className={`rounded-full px-6 py-2 font-semibold transition-all ${
                  warRoomConnected 
                    ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50' 
                    : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90'
                }`}
              >
                {warRoomConnected ? 'End Session' : 'Start Demo Session'}
              </button>
            </div>

            {showPlan && warRoomConnected && (
              <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 space-y-2">
                <h3 className="text-sm font-medium text-emerald-400 mb-3">Battle Plan Generated!</h3>
                <p className="text-sm"><span className="text-slate-400">Campaign:</span> <span className="text-white">{DEMO_WARROOM_PLAN.campaignName}</span></p>
                <p className="text-sm"><span className="text-slate-400">Goal:</span> <span className="text-white">{DEMO_WARROOM_PLAN.goal}</span></p>
                <p className="text-sm"><span className="text-slate-400">Tone:</span> <span className="text-white">{DEMO_WARROOM_PLAN.tone}</span></p>
                <p className="text-sm"><span className="text-slate-400">Platforms:</span> <span className="text-white">{DEMO_WARROOM_PLAN.platforms.join(', ')}</span></p>
                <p className="text-sm"><span className="text-slate-400">Strategy:</span> <span className="text-white">{DEMO_WARROOM_PLAN.strategySummary}</span></p>
              </div>
            )}

            <Link href="/war-room" className="mt-4 inline-flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300">
              Try the real War Room <TrendingUp className="w-3 h-3" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-amber-400" />
              Content Queue
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              AI-generated content queued for multiple platforms. Preview posts, see engagement predictions, and schedule directly.
            </p>

            <div className="space-y-3">
              {DEMO_POSTS.map(post => (
                <div key={post.id} className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-start gap-3">
                    <span className="text-xl">{getPlatformEmoji(post.platform)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{post.content}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {post.platform} • {post.engagementPrediction}% predicted engagement
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 text-xs rounded-full border ${getStatusColor(post.status)}`}>
                      {post.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Link href="/queue" className="mt-4 inline-flex items-center gap-1 text-sm text-amber-400 hover:text-amber-300">
              Try the real Content Queue <TrendingUp className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            Analytics Dashboard
          </h2>
          <p className="text-sm text-slate-400 mb-6">
            Real-time ROI tracking and attribution across all platforms. See exactly where your revenue is coming from.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Total Revenue</p>
              <p className="mt-1 text-2xl font-bold text-white">${DEMO_ANALYTICS.totalRevenue.toLocaleString()}</p>
              <p className="text-xs text-emerald-400">{DEMO_ANALYTICS.roi}% ROI</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Total Leads</p>
              <p className="mt-1 text-2xl font-bold text-white">{DEMO_ANALYTICS.totalLeads.toLocaleString()}</p>
              <p className="text-xs text-slate-400">${DEMO_ANALYTICS.costPerLead} per lead</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Total Clicks</p>
              <p className="mt-1 text-2xl font-bold text-white">{DEMO_ANALYTICS.totalClicks.toLocaleString()}</p>
              <p className="text-xs text-slate-400">{DEMO_ANALYTICS.conversionRate}% conversion</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Active Platforms</p>
              <p className="mt-1 text-2xl font-bold text-white">{DEMO_ANALYTICS.platformRevenue.length}</p>
              <p className="text-xs text-slate-400">Multi-channel tracking</p>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-sm font-medium text-slate-300 mb-4">Revenue by Platform</h3>
            <div className="space-y-3">
              {DEMO_ANALYTICS.platformRevenue.map(({ platform, revenue }) => (
                <div key={platform} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-300">
                      {getPlatformIcon(platform)}
                      {platform}
                    </span>
                    <span className="text-white font-medium">${revenue.toLocaleString()}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div
                      className={`h-2 rounded-full bg-gradient-to-r ${getPlatformGradient(platform)}`}
                      style={{ width: `${(revenue / 45200) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link href="/analytics" className="mt-4 inline-flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300">
            View full Analytics <TrendingUp className="w-3 h-3" />
          </Link>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white text-center mb-6">All Features</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_SHOWCASE.map(feature => (
              <Link key={feature.href} href={feature.href}>
                <div className="group rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm hover:border-white/20 hover:bg-slate-700/50 transition-all duration-300 h-full">
                  <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.gradient} mb-4`}>
                    {feature.icon}
                  </div>
                  <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">{feature.title}</h3>
                  <p className="mt-2 text-sm text-slate-400">{feature.description}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-sm text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    Try it now <TrendingUp className="w-3 h-3" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-pink-500/10 p-8 text-center">
          <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Ready to get started?</h2>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">
            Sign up for free to connect your social accounts and start automating your marketing with AI.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/campaigns" className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-3 font-semibold text-white hover:opacity-90 transition-opacity">
              Create Campaign
            </Link>
            <Link href="/settings/integrations" className="rounded-lg border border-white/20 bg-white/5 px-6 py-3 font-semibold text-white hover:bg-white/10 transition-colors">
              Connect Accounts
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function getPlatformEmoji(platform: Platform): string {
  const emojis: Record<Platform, string> = {
    [Platform.Twitter]: '🐦',
    [Platform.Instagram]: '📷',
    [Platform.LinkedIn]: '💼',
    [Platform.Facebook]: '📘',
    [Platform.GoogleBusiness]: '📍',
    [Platform.TikTok]: '🎵',
    [Platform.YouTube]: '📺',
    [Platform.Email]: '📧'
  };
  return emojis[platform] || '📝';
}

function getStatusColor(status: PostStatus): string {
  switch (status) {
    case PostStatus.Draft: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case PostStatus.Scheduled: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case PostStatus.Posted: return 'bg-green-500/20 text-green-400 border-green-500/30';
    case PostStatus.Flagged: return 'bg-red-500/20 text-red-400 border-red-500/30';
    default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }
}

function getPlatformIcon(platform: Platform) {
  switch (platform) {
    case Platform.Twitter: return <Twitter className="w-4 h-4" />;
    case Platform.Instagram: return <Instagram className="w-4 h-4" />;
    case Platform.LinkedIn: return <Linkedin className="w-4 h-4" />;
    case Platform.Facebook: return <Facebook className="w-4 h-4" />;
    default: return <TrendingUp className="w-4 h-4" />;
  }
}

function getPlatformGradient(platform: Platform): string {
  const gradients: Record<Platform, string> = {
    [Platform.Twitter]: 'from-blue-400 to-blue-600',
    [Platform.Instagram]: 'from-pink-400 via-purple-500 to-purple-600',
    [Platform.LinkedIn]: 'from-sky-400 to-sky-600',
    [Platform.Facebook]: 'from-indigo-400 to-indigo-600',
    [Platform.GoogleBusiness]: 'from-green-400 to-green-600',
    [Platform.TikTok]: 'from-cyan-400 via-pink-500 to-pink-600',
    [Platform.YouTube]: 'from-red-400 to-red-600',
    [Platform.Email]: 'from-gray-400 to-gray-600'
  };
  return gradients[platform] || 'from-slate-400 to-slate-600';
}
