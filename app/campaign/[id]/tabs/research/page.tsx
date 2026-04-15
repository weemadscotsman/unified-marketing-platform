'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, addDoc, getDocs, query, where, deleteDoc, updateDoc } from 'firebase/firestore';
import { Campaign, Platform } from '@/lib/types';
import { 
  Search, Plus, Trash2, ExternalLink, ChevronDown, ChevronRight,
  TrendingUp, TrendingDown, Minus, BarChart3, PieChart, Activity,
  MessageSquare, AlertCircle, Check, X, Edit3, Save, Eye, Globe,
  Sparkles, Lightbulb, Zap, Clock, Hash, Users, Calendar,
  Copy, Download, RefreshCw, Filter, Tag, ArrowUp, ArrowDown,
  Volume2, Music, Mic2, Share2, Heart, MessageCircle, Repeat2
} from 'lucide-react';

interface CompetitorAnalysis {
  id: string;
  name: string;
  url: string;
  platform: Platform;
  lastAnalyzed: string;
  scrapedData?: {
    followerCount: string;
    engagementRate: string;
    postingFrequency: string;
    topContentTypes: string[];
    hashtagUsage: string[];
    contentThemes: string[];
    postingTimes: string[];
    audienceSentiment: string;
    strengths: string[];
    weaknesses: string[];
    topPosts: { content: string; engagement: string; date: string }[];
  };
}

interface TrendData {
  id: string;
  topic: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  volume: number;
  velocity: number;
  platforms: Platform[];
  keywords: string[];
  createdAt: string;
  sources: number;
}

interface SocialListeningKeyword {
  id: string;
  keyword: string;
  sentiment: 'positive' | 'negative' | 'neutral' | 'all';
  platforms: Platform[];
  volume: number;
  sentimentScore: number;
  trending: boolean;
}

interface ViralTemplate {
  id: string;
  name: string;
  platform: Platform;
  structure: string;
  hookType: string;
  engagement: string;
  usageCount: number;
  examples: { content: string; author: string; url: string }[];
}

interface FormatReference {
  id: string;
  campaignId: string;
  name: string;
  url: string;
  platform: Platform;
  contentType: string;
  engagement: string;
  notes: string;
  extractedFeatures: string[];
  createdAt: string;
}

interface SentimentGauge {
  score: number;
  positive: number;
  negative: number;
  neutral: number;
  overall: 'positive' | 'negative' | 'neutral' | 'mixed';
}

export default function ResearchPage() {
  const params = useParams();
  const campaignId = params.id as string;
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    competitors: true,
    trends: true,
    keywords: false,
    sentiment: false,
    templates: false,
    formats: true,
  });

  const [competitors, setCompetitors] = useState<CompetitorAnalysis[]>([]);
  const [newCompetitorUrl, setNewCompetitorUrl] = useState('');
  const [scrapeLoading, setScrapeLoading] = useState(false);
  const [scrapingId, setScrapingId] = useState<string | null>(null);

  const [trends, setTrends] = useState<TrendData[]>([]);
  const [selectedTrendPeriod, setSelectedTrendPeriod] = useState<'24h' | '7d' | '30d'>('7d');

  const [keywords, setKeywords] = useState<SocialListeningKeyword[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [keywordFilter, setKeywordFilter] = useState<'all' | 'positive' | 'negative' | 'neutral'>('all');

  const [sentimentData, setSentimentData] = useState<SentimentGauge>({
    score: 72,
    positive: 45,
    negative: 12,
    neutral: 43,
    overall: 'positive',
  });

  const [viralTemplates, setViralTemplates] = useState<ViralTemplate[]>([]);

  const [formatReferences, setFormatReferences] = useState<FormatReference[]>([]);
  const [showAddFormat, setShowAddFormat] = useState(false);
  const [newFormat, setNewFormat] = useState({
    name: '',
    url: '',
    platform: Platform.Twitter as Platform,
    contentType: 'carousel',
    notes: '',
  });
  const [extractingFormat, setExtractingFormat] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!campaignId) return;

      try {
        const docRef = doc(db, 'campaigns', campaignId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setCampaign({ id: docSnap.id, ...docSnap.data() } as Campaign);
          const campaignData = docSnap.data();
          if (campaignData.competitors) setCompetitors(campaignData.competitors);
          if (campaignData.trends) setTrends(campaignData.trends);
          if (campaignData.keywords) setKeywords(campaignData.keywords);
          if (campaignData.viralTemplates) setViralTemplates(campaignData.viralTemplates);
          if (campaignData.formatReferences) setFormatReferences(campaignData.formatReferences);
          if (campaignData.sentimentData) setSentimentData(campaignData.sentimentData);
        } else {
          setCompetitors([
            {
              id: '1',
              name: 'TechVentures',
              url: 'https://twitter.com/techventures',
              platform: Platform.Twitter,
              lastAnalyzed: new Date().toISOString(),
              scrapedData: {
                followerCount: '125K',
                engagementRate: '4.8%',
                postingFrequency: '3 posts/day',
                topContentTypes: ['Educational threads', 'Industry news', 'Tool reviews'],
                hashtagUsage: ['#tech', '#startup', '#ai', '#productivity'],
                contentThemes: ['AI tools', 'Productivity hacks', 'Founder stories'],
                postingTimes: ['9 AM', '1 PM', '6 PM'],
                audienceSentiment: '71% positive',
                strengths: ['Consistent branding', 'High-quality visuals', 'Engaging threads'],
                weaknesses: ['Limited video content', 'Rarely replies to comments'],
                topPosts: [
                  { content: '10 AI tools that will 10x your productivity in 2024...', engagement: '15.2K', date: '2024-01-15' },
                  { content: 'We went from 0 to 100K followers in 18 months. Here\'s how...', engagement: '12.8K', date: '2024-01-10' },
                ],
              },
            },
            {
              id: '2',
              name: 'GrowthMasters',
              url: 'https://instagram.com/growthmasters',
              platform: Platform.Instagram,
              lastAnalyzed: new Date().toISOString(),
              scrapedData: {
                followerCount: '89K',
                engagementRate: '6.2%',
                postingFrequency: '1 post/day',
                topContentTypes: ['Reels', 'Carousels', 'Stories'],
                hashtagUsage: ['#growth', '#marketing', '#success', '#business'],
                contentThemes: ['Growth strategies', 'Case studies', 'Behind-the-scenes'],
                postingTimes: ['7 AM', '12 PM', '5 PM'],
                audienceSentiment: '82% positive',
                strengths: ['Excellent video quality', 'Strong CTA usage', 'High audience trust'],
                weaknesses: ['Inconsistent posting schedule', 'Limited blog content'],
                topPosts: [
                  { content: 'How we 3x\'d our engagement in 60 days...', engagement: '8.4K', date: '2024-01-14' },
                  { content: 'The exact template we use for every carousel...', engagement: '7.9K', date: '2024-01-12' },
                ],
              },
            },
          ]);
          
          setTrends([
            { id: '1', topic: 'AI Productivity Tools', sentiment: 'positive', volume: 245000, velocity: 32, platforms: [Platform.Twitter, Platform.LinkedIn], keywords: ['AI tools', 'productivity', 'GPT'], createdAt: new Date().toISOString(), sources: 156 },
            { id: '2', topic: 'Remote Work Culture', sentiment: 'neutral', volume: 189000, velocity: -5, platforms: [Platform.Instagram, Platform.LinkedIn], keywords: ['remote work', 'WFH', 'work-life balance'], createdAt: new Date().toISOString(), sources: 203 },
            { id: '3', topic: 'Startup Funding Crisis', sentiment: 'negative', volume: 156000, velocity: 45, platforms: [Platform.Twitter], keywords: ['startup', 'funding', ' VC'], createdAt: new Date().toISOString(), sources: 89 },
            { id: '4', topic: 'Creator Economy 2.0', sentiment: 'positive', volume: 98000, velocity: 28, platforms: [Platform.TikTok, Platform.YouTube], keywords: ['creator economy', 'monetization', 'content creator'], createdAt: new Date().toISOString(), sources: 124 },
            { id: '5', topic: 'Short-form Video Dominance', sentiment: 'positive', volume: 312000, velocity: 41, platforms: [Platform.TikTok, Platform.Instagram], keywords: ['short video', 'reels', 'TikTok'], createdAt: new Date().toISOString(), sources: 267 },
          ]);

          setKeywords([
            { id: '1', keyword: 'AI automation', sentiment: 'positive', platforms: [Platform.Twitter, Platform.LinkedIn], volume: 45000, sentimentScore: 85, trending: true },
            { id: '2', keyword: 'startup struggles', sentiment: 'negative', platforms: [Platform.Twitter], volume: 12000, sentimentScore: 25, trending: false },
            { id: '3', keyword: 'growth hacking', sentiment: 'positive', platforms: [Platform.LinkedIn, Platform.Instagram], volume: 28000, sentimentScore: 78, trending: true },
            { id: '4', keyword: 'marketing strategy', sentiment: 'neutral', platforms: [Platform.LinkedIn], volume: 35000, sentimentScore: 55, trending: false },
            { id: '5', keyword: 'content creator', sentiment: 'positive', platforms: [Platform.TikTok, Platform.YouTube], volume: 89000, sentimentScore: 82, trending: true },
          ]);

          setViralTemplates([
            { id: '1', name: 'Day in the Life', platform: Platform.TikTok, structure: 'POV-style narrative with daily routine', hookType: 'Relatability', engagement: 'High', usageCount: 245, examples: [] },
            { id: '2', name: '10 Things I Wish I Knew', platform: Platform.LinkedIn, structure: 'Numbered list with experience-based insights', hookType: 'Educational', engagement: 'Very High', usageCount: 189, examples: [] },
            { id: '3', name: 'Hot Take', platform: Platform.Twitter, structure: 'Controversial opinion with supporting evidence', hookType: 'Provocative', engagement: 'High', usageCount: 412, examples: [] },
            { id: '4', name: 'Before/After Transformation', platform: Platform.Instagram, structure: 'Visual comparison with story narrative', hookType: 'Transformation', engagement: 'Very High', usageCount: 156, examples: [] },
          ]);

          setFormatReferences([
            { id: '1', campaignId, name: 'TechVentures Thread Format', url: 'https://twitter.com/techventures/status/123', platform: Platform.Twitter, contentType: 'Thread', engagement: '15.2K', notes: 'Educational thread with clear structure', extractedFeatures: ['Hook first line', 'Numbered steps', 'CTA at end'], createdAt: new Date().toISOString() },
            { id: '2', campaignId, name: 'GrowthMasters Carousel', url: 'https://instagram.com/p/123', platform: Platform.Instagram, contentType: 'Carousel', engagement: '8.4K', notes: '10-slide educational carousel', extractedFeatures: ['Bold numbers', 'Dark background', 'Minimal text per slide'], createdAt: new Date().toISOString() },
          ]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load research data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [campaignId]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleAddCompetitor = async () => {
    if (!newCompetitorUrl) return;
    setScrapeLoading(true);
    
    const mockCompetitor: CompetitorAnalysis = {
      id: Date.now().toString(),
      name: newCompetitorUrl.replace(/(https?:\/\/)?(www\.)?/gi, '').split('/')[1] || 'New Competitor',
      url: newCompetitorUrl.startsWith('http') ? newCompetitorUrl : `https://${newCompetitorUrl}`,
      platform: Platform.Twitter,
      lastAnalyzed: new Date().toISOString(),
    };

    setScrapingId(mockCompetitor.id);
    setCompetitors(prev => [...prev, mockCompetitor]);

    setTimeout(() => {
      setCompetitors(prev => prev.map(c => 
        c.id === mockCompetitor.id ? {
          ...c,
          scrapedData: {
            followerCount: Math.floor(Math.random() * 200) + 'K',
            engagementRate: (Math.random() * 5 + 2).toFixed(1) + '%',
            postingFrequency: Math.floor(Math.random() * 4 + 1) + ' posts/day',
            topContentTypes: ['Educational', 'Promotional', 'Engagement posts'],
            hashtagUsage: ['#marketing', '#growth', '#business'],
            contentThemes: ['Tips & tricks', 'Case studies', 'Industry trends'],
            postingTimes: ['9 AM', '12 PM', '6 PM'],
            audienceSentiment: Math.floor(Math.random() * 30 + 60) + '% positive',
            strengths: ['Consistent posting', 'Good visuals', 'Strong engagement'],
            weaknesses: ['Limited variety', 'Rarely replies'],
            topPosts: [
              { content: 'Sample post content...', engagement: Math.floor(Math.random() * 10) + 'K', date: '2024-01-15' },
            ],
          },
        } : c
      ));
      setScrapeLoading(false);
      setScrapingId(null);
      setNewCompetitorUrl('');
      saveData();
    }, 2500);
  };

  const handleDeleteCompetitor = (id: string) => {
    setCompetitors(prev => prev.filter(c => c.id !== id));
    saveData();
  };

  const handleAddKeyword = () => {
    if (!newKeyword.trim()) return;
    const keyword: SocialListeningKeyword = {
      id: Date.now().toString(),
      keyword: newKeyword,
      sentiment: 'all',
      platforms: [Platform.Twitter, Platform.LinkedIn],
      volume: Math.floor(Math.random() * 50000),
      sentimentScore: Math.floor(Math.random() * 40 + 50),
      trending: Math.random() > 0.5,
    };
    setKeywords(prev => [...prev, keyword]);
    setNewKeyword('');
    saveData();
  };

  const handleDeleteKeyword = (id: string) => {
    setKeywords(prev => prev.filter(k => k.id !== id));
    saveData();
  };

  const handleAddFormat = async () => {
    if (!newFormat.name || !newFormat.url) return;
    
    setExtractingFormat(newFormat.name);
    
    setTimeout(() => {
      const format: FormatReference = {
        id: Date.now().toString(),
        campaignId,
        name: newFormat.name,
        url: newFormat.url,
        platform: newFormat.platform,
        contentType: newFormat.contentType,
        engagement: Math.floor(Math.random() * 20 + 5) + 'K',
        notes: newFormat.notes,
        extractedFeatures: [
          'Strong hook in first 3 seconds',
          'Clear value proposition',
          'Call-to-action at end',
          'Uses storytelling structure',
        ],
        createdAt: new Date().toISOString(),
      };
      
      setFormatReferences(prev => [...prev, format]);
      setNewFormat({ name: '', url: '', platform: Platform.Twitter, contentType: 'carousel', notes: '' });
      setShowAddFormat(false);
      setExtractingFormat(null);
      saveData();
    }, 2000);
  };

  const handleDeleteFormat = (id: string) => {
    setFormatReferences(prev => prev.filter(f => f.id !== id));
    saveData();
  };

  const handleExtractTemplate = (formatId: string) => {
    const format = formatReferences.find(f => f.id === formatId);
    if (!format) return;

    const newTemplate: ViralTemplate = {
      id: Date.now().toString(),
      name: `Based on: ${format.name}`,
      platform: format.platform,
      structure: format.extractedFeatures.join(' → '),
      hookType: 'Pattern-based',
      engagement: format.engagement,
      usageCount: 1,
      examples: [{ content: format.notes, author: 'Extracted', url: format.url }],
    };

    setViralTemplates(prev => [...prev, newTemplate]);
    saveData();
  };

  const saveData = useCallback(async () => {
    if (!campaign) return;
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), {
        competitors,
        trends,
        keywords,
        viralTemplates,
        formatReferences,
        sentimentData,
      });
    } catch (err) {
      console.error('Failed to save:', err);
    }
  }, [campaign, competitors, trends, keywords, viralTemplates, formatReferences, sentimentData]);

  const getPlatformIcon = (platform: Platform) => {
    const icons: Record<Platform, React.ReactNode> = {
      [Platform.Twitter]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
      [Platform.Instagram]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
      [Platform.LinkedIn]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>,
      [Platform.Facebook]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>,
      [Platform.GoogleBusiness]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C8.438 0 5.556 2.829 5.556 6.361c0 1.442.476 2.765 1.29 3.768l-.362 1.456 1.456-.362c.974.774 2.256 1.242 3.616 1.242 3.583 0 6.444-2.829 6.444-6.361S15.583 0 12 0zm0 9.944c-1.525 0-2.778-1.245-2.778-2.778s1.253-2.778 2.778-2.778 2.778 1.245 2.778 2.778-1.253 2.778-2.778 2.778z"/></svg>,
      [Platform.TikTok]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>,
      [Platform.YouTube]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>,
      [Platform.Email]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>,
    };
    return icons[platform] || <Globe className="w-4 h-4" />;
  };

  const getSentimentIcon = (sentiment: 'positive' | 'negative' | 'neutral') => {
    switch (sentiment) {
      case 'positive': return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'negative': return <TrendingDown className="w-4 h-4 text-red-400" />;
      case 'neutral': return <Minus className="w-4 h-4 text-slate-400" />;
    }
  };

  const getSentimentColor = (sentiment: 'positive' | 'negative' | 'neutral' | 'all') => {
    switch (sentiment) {
      case 'positive': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'negative': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'neutral': return 'text-slate-400 bg-slate-500/20 border-slate-500/30';
      case 'all': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
    }
  };

  const SectionHeader = ({ title, section, icon: Icon, count, badge }: { title: string; section: string; icon: React.ElementType; count?: number; badge?: string }) => (
    <button
      onClick={() => toggleSection(section)}
      className="flex items-center gap-3 w-full p-4 hover:bg-white/5 transition-colors rounded-xl group"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 group-hover:from-green-500/30 group-hover:to-emerald-500/30 transition-all">
        <Icon className="w-5 h-5 text-green-400" />
      </div>
      <div className="flex-1 text-left">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="text-sm text-slate-400">{count !== undefined ? `${count} items` : 'Click to expand'}</p>
      </div>
      {badge && (
        <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-medium">
          {badge}
        </span>
      )}
      {expandedSections[section] ? (
        <ChevronDown className="w-5 h-5 text-slate-400" />
      ) : (
        <ChevronRight className="w-5 h-5 text-slate-400" />
      )}
    </button>
  );

  const filteredKeywords = keywords.filter(k => keywordFilter === 'all' || k.sentiment === keywordFilter);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-green-500/30 border-t-green-500 rounded-full animate-spin" />
          <span className="text-slate-400">Loading research data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Search className="w-7 h-7 text-green-400" />
            Campaign Research
          </h2>
          <p className="mt-1 text-slate-400">Competitor analysis, trend tracking, social listening, and viral content templates</p>
        </div>
        <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20">
          <Activity className="w-4 h-4 text-green-400" />
          <span className="text-sm text-slate-300">Real-time insights active</span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
          <AlertCircle className="w-5 h-5" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Competitor URL Analysis" section="competitors" icon={Globe} count={competitors.length} />
            {expandedSections.competitors && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex gap-3">
                  <div className="flex-1 relative">
                    <input
                      type="url"
                      value={newCompetitorUrl}
                      onChange={(e) => setNewCompetitorUrl(e.target.value)}
                      placeholder="Enter competitor URL (e.g., https://twitter.com/competitor)"
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-green-500 focus:outline-none pl-10"
                      onKeyDown={(e) => e.key === 'Enter' && handleAddCompetitor()}
                    />
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  </div>
                  <button
                    onClick={handleAddCompetitor}
                    disabled={scrapeLoading}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 disabled:opacity-50"
                  >
                    {scrapeLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        Analyze
                      </>
                    )}
                  </button>
                </div>

                {competitors.length === 0 ? (
                  <div className="text-center py-12 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Globe className="w-10 h-10 text-green-400/50 mx-auto mb-3" />
                    <p className="text-slate-400">No competitors tracked yet</p>
                    <p className="text-sm text-slate-500 mt-1">Enter a URL above to start auto-scraping analysis</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {competitors.map(competitor => (
                      <div
                        key={competitor.id}
                        className="rounded-xl border border-white/10 bg-white/5 overflow-hidden hover:border-green-500/30 transition-all"
                      >
                        <div className="p-4">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20">
                                {getPlatformIcon(competitor.platform)}
                              </div>
                              <div>
                                <h4 className="font-semibold text-white">{competitor.name}</h4>
                                <a
                                  href={competitor.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-green-400 hover:text-green-300 flex items-center gap-1"
                                >
                                  {competitor.url.slice(0, 40)}...
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {scrapingId === competitor.id ? (
                                <span className="flex items-center gap-1 text-xs text-amber-400">
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  Scraping...
                                </span>
                              ) : (
                                <span className="text-xs text-slate-500">
                                  Analyzed {new Date(competitor.lastAnalyzed).toLocaleDateString()}
                                </span>
                              )}
                              <button
                                onClick={() => handleDeleteCompetitor(competitor.id)}
                                className="p-2 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {competitor.scrapedData ? (
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-3 rounded-lg bg-white/5">
                                  <span className="text-xs text-slate-500 block">Followers</span>
                                  <span className="text-lg font-semibold text-white">{competitor.scrapedData.followerCount}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-white/5">
                                  <span className="text-xs text-slate-500 block">Engagement</span>
                                  <span className="text-lg font-semibold text-green-400">{competitor.scrapedData.engagementRate}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-white/5">
                                  <span className="text-xs text-slate-500 block">Frequency</span>
                                  <span className="text-lg font-semibold text-white">{competitor.scrapedData.postingFrequency}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-white/5">
                                  <span className="text-xs text-slate-500 block">Sentiment</span>
                                  <span className="text-lg font-semibold text-white">{competitor.scrapedData.audienceSentiment}</span>
                                </div>
                              </div>

                              <div>
                                <span className="text-xs text-slate-500 uppercase tracking-wider">Content Types</span>
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {competitor.scrapedData.topContentTypes.map((type, i) => (
                                    <span key={i} className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                      {type}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <span className="text-xs text-slate-500 uppercase tracking-wider">Hashtags</span>
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {competitor.scrapedData.hashtagUsage.map((tag, i) => (
                                    <span key={i} className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <span className="text-xs text-slate-500 uppercase tracking-wider">Top Posts</span>
                                <div className="mt-2 space-y-2">
                                  {competitor.scrapedData.topPosts.map((post, i) => (
                                    <div key={i} className="p-3 rounded-lg bg-white/5 border border-white/5">
                                      <p className="text-sm text-slate-300 line-clamp-2">{post.content}</p>
                                      <div className="flex items-center justify-between mt-2">
                                        <span className="text-xs text-green-400">{post.engagement} engagement</span>
                                        <span className="text-xs text-slate-500">{post.date}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                                <div>
                                  <span className="text-xs text-green-400 uppercase tracking-wider">Strengths</span>
                                  <ul className="mt-2 space-y-1">
                                    {competitor.scrapedData.strengths.map((s, i) => (
                                      <li key={i} className="text-sm text-slate-300 flex items-center gap-2">
                                        <Check className="w-3.5 h-3.5 text-green-400" />
                                        {s}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                <div>
                                  <span className="text-xs text-red-400 uppercase tracking-wider">Weaknesses</span>
                                  <ul className="mt-2 space-y-1">
                                    {competitor.scrapedData.weaknesses.map((w, i) => (
                                      <li key={i} className="text-sm text-slate-300 flex items-center gap-2">
                                        <X className="w-3.5 h-3.5 text-red-400" />
                                        {w}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          ) : scrapingId === competitor.id ? (
                            <div className="flex items-center justify-center py-8">
                              <div className="flex items-center gap-3 text-slate-400">
                                <RefreshCw className="w-5 h-5 animate-spin" />
                                <span>Scraping competitor data...</span>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Viral Content Templates" section="templates" icon={Sparkles} count={viralTemplates.length} />
            {expandedSections.templates && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex items-center gap-2 text-sm text-slate-400 mb-2">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  <span>Steal these formats and adapt them for your content</span>
                </div>

                {viralTemplates.length === 0 ? (
                  <div className="text-center py-8 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Sparkles className="w-8 h-8 text-purple-400/50 mx-auto mb-2" />
                    <p className="text-slate-400">No viral templates yet</p>
                    <p className="text-xs text-slate-500 mt-1">Extract templates from competitor formats below</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {viralTemplates.map(template => (
                      <div
                        key={template.id}
                        className="p-5 rounded-xl border border-white/10 bg-white/5 hover:border-purple-500/30 transition-all"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            {getPlatformIcon(template.platform)}
                            <h4 className="font-semibold text-white">{template.name}</h4>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            template.engagement === 'Very High' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'
                          }`}>
                            {template.engagement}
                          </span>
                        </div>

                        <div className="space-y-2 mb-4">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-slate-500 w-20">Hook:</span>
                            <span className="text-purple-400">{template.hookType}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-slate-500 w-20">Structure:</span>
                            <span className="text-slate-300">{template.structure}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-slate-500 w-20">Used:</span>
                            <span className="text-slate-300">{template.usageCount} times</span>
                          </div>
                        </div>

                        <button className="w-full py-2 rounded-lg bg-purple-500/20 text-purple-400 text-sm hover:bg-purple-500/30 flex items-center justify-center gap-2">
                          <Copy className="w-4 h-4" />
                          Use Template
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Steal This Format" section="formats" icon={Copy} count={formatReferences.length} />
            {expandedSections.formats && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                {showAddFormat ? (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={newFormat.name}
                        onChange={(e) => setNewFormat(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Format name (e.g., 'Engaging Thread Format')"
                        className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-green-500 focus:outline-none"
                      />
                      <input
                        type="url"
                        value={newFormat.url}
                        onChange={(e) => setNewFormat(prev => ({ ...prev, url: e.target.value }))}
                        placeholder="URL to the content"
                        className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-green-500 focus:outline-none"
                      />
                      <select
                        value={newFormat.platform}
                        onChange={(e) => setNewFormat(prev => ({ ...prev, platform: e.target.value as Platform }))}
                        className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-green-500 focus:outline-none"
                      >
                        {Object.values(Platform).map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <select
                        value={newFormat.contentType}
                        onChange={(e) => setNewFormat(prev => ({ ...prev, contentType: e.target.value }))}
                        className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-green-500 focus:outline-none"
                      >
                        <option value="thread">Thread</option>
                        <option value="carousel">Carousel</option>
                        <option value="reel">Reel/Video</option>
                        <option value="post">Single Post</option>
                        <option value="story">Story</option>
                      </select>
                    </div>
                    <textarea
                      value={newFormat.notes}
                      onChange={(e) => setNewFormat(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Notes about this format..."
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-green-500 focus:outline-none resize-none"
                      rows={2}
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={handleAddFormat}
                        disabled={extractingFormat !== null}
                        className="px-4 py-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 text-white font-semibold hover:opacity-90 flex items-center gap-2 disabled:opacity-50"
                      >
                        {extractingFormat ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            Extracting with AI...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            Extract & Analyze
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => { setShowAddFormat(false); setNewFormat({ name: '', url: '', platform: Platform.Twitter, contentType: 'carousel', notes: '' }); }}
                        className="px-4 py-2 rounded-lg border border-white/10 text-slate-400 hover:bg-white/5"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddFormat(true)}
                    className="w-full py-4 rounded-xl border-2 border-dashed border-white/10 text-slate-400 hover:border-green-500/30 hover:text-green-400 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Add Format to Steal
                  </button>
                )}

                {formatReferences.length === 0 ? (
                  <div className="text-center py-8 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Copy className="w-8 h-8 text-green-400/50 mx-auto mb-2" />
                    <p className="text-slate-400">No formats saved yet</p>
                    <p className="text-xs text-slate-500 mt-1">Save competitor content formats to analyze and replicate them</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {formatReferences.map(format => (
                      <div
                        key={format.id}
                        className="group p-4 rounded-xl border border-white/10 bg-white/5 hover:border-green-500/30 transition-all"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-green-500/20 to-emerald-500/20">
                              {getPlatformIcon(format.platform)}
                            </div>
                            <span className="text-xs text-slate-500">{format.platform}</span>
                          </div>
                          <button
                            onClick={() => handleDeleteFormat(format.id)}
                            className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <h4 className="font-semibold text-white mb-1">{format.name}</h4>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                          <span>{format.contentType}</span>
                          <span>•</span>
                          <span>{format.engagement} engagement</span>
                        </div>

                        {format.extractedFeatures.length > 0 && (
                          <div className="mb-3">
                            <span className="text-xs text-green-400 uppercase tracking-wider">Extracted Features</span>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {format.extractedFeatures.slice(0, 3).map((feature, i) => (
                                <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                                  {feature}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        <button
                          onClick={() => handleExtractTemplate(format.id)}
                          className="w-full py-2 rounded-lg bg-purple-500/20 text-purple-400 text-xs hover:bg-purple-500/30 flex items-center justify-center gap-1"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Extract as Template
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Trend Analysis" section="trends" icon={TrendingUp} count={trends.length} />
            {expandedSections.trends && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex gap-2">
                  {(['24h', '7d', '30d'] as const).map(period => (
                    <button
                      key={period}
                      onClick={() => setSelectedTrendPeriod(period)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        selectedTrendPeriod === period
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : 'bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>

                {trends.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-sm">
                    No trends available
                  </div>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {trends.map(trend => (
                      <div
                        key={trend.id}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 hover:border-green-500/30 transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h5 className="font-medium text-white text-sm">{trend.topic}</h5>
                          {getSentimentIcon(trend.sentiment)}
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span className={`px-2 py-0.5 rounded-full ${getSentimentColor(trend.sentiment)}`}>
                            {trend.sentiment}
                          </span>
                          <span className="text-slate-400">{trend.volume.toLocaleString()} mentions</span>
                          <span className={`flex items-center gap-1 ${trend.velocity > 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {trend.velocity > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                            {Math.abs(trend.velocity)}%
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {trend.platforms.map(p => (
                            <span key={p} className="text-xs text-slate-500">{getPlatformIcon(p)}</span>
                          ))}
                          {trend.keywords.slice(0, 2).map(k => (
                            <span key={k} className="text-xs text-slate-600">#{k}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Social Listening Keywords" section="keywords" icon={Hash} count={keywords.length} />
            {expandedSections.keywords && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="Add keyword..."
                    className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white placeholder-slate-500 focus:border-green-500 focus:outline-none text-sm"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddKeyword()}
                  />
                  <button
                    onClick={handleAddKeyword}
                    className="px-3 py-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex gap-2">
                  {(['all', 'positive', 'negative', 'neutral'] as const).map(filter => (
                    <button
                      key={filter}
                      onClick={() => setKeywordFilter(filter)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        keywordFilter === filter
                          ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                          : 'text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                {filteredKeywords.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-sm">
                    No keywords in this category
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {filteredKeywords.map(keyword => (
                      <div
                        key={keyword.id}
                        className="group flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-all"
                      >
                        <Hash className="w-4 h-4 text-purple-400" />
                        <span className="flex-1 text-white text-sm">{keyword.keyword}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getSentimentColor(keyword.sentiment)}`}>
                          {keyword.sentiment}
                        </span>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          {keyword.trending && (
                            <span className="text-green-400 flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" />
                              Trending
                            </span>
                          )}
                          <span>{keyword.volume.toLocaleString()}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteKeyword(keyword.id)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/10 text-slate-400 hover:text-red-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Market Sentiment Gauge" section="sentiment" icon={PieChart} />
            {expandedSections.sentiment && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="relative w-40 h-40 mx-auto">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="40" strokeWidth="12" fill="none" className="stroke-slate-700" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      strokeWidth="12"
                      fill="none"
                      stroke="url(#sentimentGradient)"
                      strokeDasharray={`${sentimentData.score * 2.51} 251`}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="sentimentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#ef4444" />
                        <stop offset="50%" stopColor="#eab308" />
                        <stop offset="100%" stopColor="#22c55e" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <span className={`text-2xl font-bold ${
                        sentimentData.overall === 'positive' ? 'text-green-400' :
                        sentimentData.overall === 'negative' ? 'text-red-400' :
                        sentimentData.overall === 'mixed' ? 'text-amber-400' : 'text-slate-400'
                      }`}>
                        {sentimentData.score}
                      </span>
                      <div className="text-xs text-slate-400">/ 100</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-green-400">Positive</span>
                    </div>
                    <span className="font-semibold text-green-400">{sentimentData.positive}%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-red-400" />
                      <span className="text-sm text-red-400">Negative</span>
                    </div>
                    <span className="font-semibold text-red-400">{sentimentData.negative}%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-500/10 border border-slate-500/20">
                    <div className="flex items-center gap-2">
                      <Minus className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-400">Neutral</span>
                    </div>
                    <span className="font-semibold text-slate-400">{sentimentData.neutral}%</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">Overall:</span>
                    <span className={`text-sm font-semibold uppercase ${
                      sentimentData.overall === 'positive' ? 'text-green-400' :
                      sentimentData.overall === 'negative' ? 'text-red-400' :
                      'text-amber-400'
                    }`}>
                      {sentimentData.overall}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20">
                <Lightbulb className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Research Tips</h3>
              </div>
            </div>
            <div className="space-y-3 text-sm text-slate-400">
              <p className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                Track at least 5 competitors for comprehensive insights
              </p>
              <p className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                Update competitor analysis weekly for best results
              </p>
              <p className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                Focus on content patterns, not just metrics
              </p>
              <p className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                Use "Steal This Format" to quickly replicate successful content
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}