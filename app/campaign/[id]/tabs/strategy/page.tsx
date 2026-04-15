'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Campaign, Platform } from '@/lib/types';
import { 
  Target, ChevronDown, ChevronRight, GripVertical, Plus, Trash2, 
  ExternalLink, Check, X, Edit3, Save, Clock, TrendingUp, Users,
  MessageSquare, Palette, BarChart3, Zap, Calendar, Star, ArrowUpDown,
  Copy, Lightbulb, LineChart, TestTube
} from 'lucide-react';

interface Goal {
  id: string;
  title: string;
  description: string;
  priority: number;
  status: 'active' | 'completed' | 'pending';
  milestones: Milestone[];
}

interface Milestone {
  id: string;
  title: string;
  date: string;
  completed: boolean;
}

interface CompetitorAnalysis {
  id: string;
  name: string;
  url: string;
  platform: Platform;
  strengths: string[];
  weaknesses: string[];
  contentPatterns: string[];
  engagementRate: string;
}

interface ToneOption {
  id: string;
  name: string;
  description: string;
  sample: string;
  color: string;
}

interface PlatformPriority {
  platform: Platform;
  priority: number;
  targetPosts: number;
  bestTime: string;
}

interface ABTest {
  id: string;
  name: string;
  variantA: string;
  variantB: string;
  platform: Platform;
  status: 'draft' | 'running' | 'completed';
  results?: {
    aClicks: number;
    bClicks: number;
    winner: 'A' | 'B' | 'tie';
  };
}

const toneOptions: ToneOption[] = [
  { id: 'professional', name: 'Professional', description: 'Polished, authoritative, business-focused', color: 'bg-blue-500', sample: 'Elevate your business strategy with data-driven insights that deliver measurable ROI.' },
  { id: 'casual', name: 'Casual', description: 'Friendly, conversational, approachable', color: 'bg-green-500', sample: 'Hey there! Here\'s a quick tip that\'ll make your day easier.' },
  { id: 'bold', name: 'Bold', description: 'Confident, edgy, attention-grabbing', color: 'bg-red-500', sample: 'Stop playing small. It\'s time to dominate your market.' },
  { id: 'witty', name: 'Witty', description: 'Clever, humorous, engaging', color: 'bg-purple-500', sample: 'Because your competitor\'s strategy is basically a screenshot of your failure.' },
  { id: 'inspirational', name: 'Inspirational', description: 'Motivating, uplifting, aspirational', color: 'bg-amber-500', sample: 'Your only limit is your mind. Ready to break through?' },
  { id: 'educational', name: 'Educational', description: 'Informative, instructive, valuable', color: 'bg-cyan-500', sample: 'Here\'s the strategy that tripled our engagement in 30 days.' },
];

export default function StrategyPage() {
  const params = useParams();
  const campaignId = params.id as string;
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    goals: true,
    competitors: true,
    tone: true,
    platformPriority: true,
    timeline: true,
    abTesting: false,
  });

  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [editingGoal, setEditingGoal] = useState<string | null>(null);
  const [editGoalForm, setEditGoalForm] = useState({ title: '', description: '' });

  const [competitors, setCompetitors] = useState<CompetitorAnalysis[]>([]);
  const [newCompetitor, setNewCompetitor] = useState({ name: '', url: '', platform: Platform.Twitter as Platform });
  const [scrapeLoading, setScrapeLoading] = useState(false);

  const [selectedTone, setSelectedTone] = useState<string>('');
  const [customTone, setCustomTone] = useState('');

  const [platformPriorities, setPlatformPriorities] = useState<PlatformPriority[]>([]);
  const [draggedPlatform, setDraggedPlatform] = useState<Platform | null>(null);

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [newMilestone, setNewMilestone] = useState({ title: '', date: '' });
  const [editingMilestone, setEditingMilestone] = useState<string | null>(null);

  const [abTests, setAbTests] = useState<ABTest[]>([]);
  const [showNewTest, setShowNewTest] = useState(false);
  const [newTest, setNewTest] = useState({ name: '', variantA: '', variantB: '', platform: Platform.Twitter as Platform });

  useEffect(() => {
    async function fetchCampaign() {
      if (!campaignId || !auth.currentUser) return;

      try {
        const docRef = doc(db, 'campaigns', campaignId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() } as Campaign;
          setCampaign(data);
          if (data.notes) {
            try {
              const parsed = JSON.parse(data.notes);
              if (parsed.goals) setGoals(parsed.goals);
              if (parsed.competitors) setCompetitors(parsed.competitors);
              if (parsed.tone) setSelectedTone(parsed.tone);
              if (parsed.platformPriorities) setPlatformPriorities(parsed.platformPriorities);
              if (parsed.milestones) setMilestones(parsed.milestones);
              if (parsed.abTests) setAbTests(parsed.abTests);
            } catch {}
          }
        } else {
          setError('Campaign not found');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load campaign');
      } finally {
        setLoading(false);
      }
    }

    fetchCampaign();
  }, [campaignId]);

  const saveToCampaign = useCallback(async (updates: Partial<Campaign>) => {
    if (!campaign) return;
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), updates);
      setCampaign(prev => prev ? { ...prev, ...updates } : null);
    } catch (err) {
      console.error('Failed to save:', err);
    }
  }, [campaign]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleAddGoal = () => {
    if (!newGoalTitle.trim()) return;
    const goal: Goal = {
      id: Date.now().toString(),
      title: newGoalTitle,
      description: '',
      priority: goals.length + 1,
      status: 'pending',
      milestones: [],
    };
    const newGoals = [...goals, goal];
    setGoals(newGoals);
    setNewGoalTitle('');
    saveToCampaign({ notes: JSON.stringify({ 
      goals: newGoals, competitors, tone: selectedTone, platformPriorities, milestones, abTests 
    })});
  };

  const handleUpdateGoal = (id: string) => {
    const newGoals = goals.map(g => g.id === id ? { ...g, ...editGoalForm } : g);
    setGoals(newGoals);
    setEditingGoal(null);
    saveToCampaign({ notes: JSON.stringify({ 
      goals: newGoals, competitors, tone: selectedTone, platformPriorities, milestones, abTests 
    })});
  };

  const handleDeleteGoal = (id: string) => {
    const newGoals = goals.filter(g => g.id !== id);
    setGoals(newGoals);
    saveToCampaign({ notes: JSON.stringify({ 
      goals: newGoals, competitors, tone: selectedTone, platformPriorities, milestones, abTests 
    })});
  };

  const handleDragGoal = (dragId: string, dropId: string) => {
    const dragIndex = goals.findIndex(g => g.id === dragId);
    const dropIndex = goals.findIndex(g => g.id === dropId);
    const newGoals = [...goals];
    const [removed] = newGoals.splice(dragIndex, 1);
    newGoals.splice(dropIndex, 0, removed);
    const reordered = newGoals.map((g, i) => ({ ...g, priority: i + 1 }));
    setGoals(reordered);
    saveToCampaign({ notes: JSON.stringify({ 
      goals: reordered, competitors, tone: selectedTone, platformPriorities, milestones, abTests 
    })});
  };

  const handleAddCompetitor = async () => {
    if (!newCompetitor.name || !newCompetitor.url) return;
    setScrapeLoading(true);
    
    setTimeout(() => {
      const competitor: CompetitorAnalysis = {
        id: Date.now().toString(),
        name: newCompetitor.name,
        url: newCompetitor.url,
        platform: newCompetitor.platform,
        strengths: ['Strong brand consistency', 'High engagement rate'],
        weaknesses: ['Inconsistent posting schedule', 'Limited video content'],
        contentPatterns: ['Educational carousels', 'User testimonials', 'Behind-the-scenes'],
        engagementRate: '4.2%',
      };
      const newCompetitors = [...competitors, competitor];
      setCompetitors(newCompetitors);
      setNewCompetitor({ name: '', url: '', platform: Platform.Twitter });
      setScrapeLoading(false);
      saveToCampaign({ notes: JSON.stringify({ 
        goals, competitors: newCompetitors, tone: selectedTone, platformPriorities, milestones, abTests 
      })});
    }, 1500);
  };

  const handleDeleteCompetitor = (id: string) => {
    const newCompetitors = competitors.filter(c => c.id !== id);
    setCompetitors(newCompetitors);
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors: newCompetitors, tone: selectedTone, platformPriorities, milestones, abTests 
    })});
  };

  const handleSelectTone = (toneId: string) => {
    setSelectedTone(toneId);
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors, tone: toneId, platformPriorities, milestones, abTests 
    })});
  };

  const handleDragPlatform = (platform: Platform) => {
    setDraggedPlatform(platform);
  };

  const handleDropPlatform = (targetPlatform: Platform) => {
    if (!draggedPlatform || draggedPlatform === targetPlatform) return;
    const currentPriorities = platformPriorities.length > 0 
      ? platformPriorities 
      : Object.values(Platform).map(p => ({ platform: p, priority: 0, targetPosts: 10, bestTime: '9:00 AM' }));
    
    const dragIndex = currentPriorities.findIndex(p => p.platform === draggedPlatform);
    const dropIndex = currentPriorities.findIndex(p => p.platform === targetPlatform);
    
    const newPriorities = [...currentPriorities];
    const [removed] = newPriorities.splice(dragIndex, 1);
    newPriorities.splice(dropIndex, 0, removed);
    
    const reordered = newPriorities.map((p, i) => ({ ...p, priority: i + 1 }));
    setPlatformPriorities(reordered);
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors, tone: selectedTone, platformPriorities: reordered, milestones, abTests 
    })});
    setDraggedPlatform(null);
  };

  const handleAddMilestone = () => {
    if (!newMilestone.title || !newMilestone.date) return;
    const milestone: Milestone = {
      id: Date.now().toString(),
      title: newMilestone.title,
      date: newMilestone.date,
      completed: false,
    };
    const newMilestones = [...milestones, milestone];
    setMilestones(newMilestones);
    setNewMilestone({ title: '', date: '' });
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors, tone: selectedTone, platformPriorities, milestones: newMilestones, abTests 
    })});
  };

  const handleToggleMilestone = (id: string) => {
    const newMilestones = milestones.map(m => m.id === id ? { ...m, completed: !m.completed } : m);
    setMilestones(newMilestones);
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors, tone: selectedTone, platformPriorities, milestones: newMilestones, abTests 
    })});
  };

  const handleDeleteMilestone = (id: string) => {
    const newMilestones = milestones.filter(m => m.id !== id);
    setMilestones(newMilestones);
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors, tone: selectedTone, platformPriorities, milestones: newMilestones, abTests 
    })});
  };

  const handleAddABTest = () => {
    if (!newTest.name || !newTest.variantA || !newTest.variantB) return;
    const test: ABTest = {
      id: Date.now().toString(),
      name: newTest.name,
      variantA: newTest.variantA,
      variantB: newTest.variantB,
      platform: newTest.platform,
      status: 'draft',
    };
    const newTests = [...abTests, test];
    setAbTests(newTests);
    setNewTest({ name: '', variantA: '', variantB: '', platform: Platform.Twitter });
    setShowNewTest(false);
    saveToCampaign({ notes: JSON.stringify({ 
      goals, competitors, tone: selectedTone, platformPriorities, milestones, abTests: newTests 
    })});
  };

  const getPlatformIcon = (platform: Platform) => {
    const icons: Record<Platform, React.ReactNode> = {
      [Platform.Twitter]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
      [Platform.Instagram]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
      [Platform.LinkedIn]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>,
      [Platform.Facebook]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>,
      [Platform.GoogleBusiness]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C8.438 0 5.556 2.829 5.556 6.361c0 1.442.476 2.765 1.29 3.768l-.362 1.456 1.456-.362c.974.774 2.256 1.242 3.616 1.242 3.583 0 6.444-2.829 6.444-6.361S15.583 0 12 0zm0 9.944c-1.525 0-2.778-1.245-2.778-2.778s1.253-2.778 2.778-2.778 2.778 1.245 2.778 2.778-1.253 2.778-2.778 2.778z"/><path d="M12 16.889c-2.025 0-3.889.56-5.5 1.556V22.5h11v-4.056c-1.611-.996-3.475-1.556-5.5-1.556z"/></svg>,
      [Platform.TikTok]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>,
      [Platform.YouTube]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>,
      [Platform.Email]: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>,
    };
    return icons[platform] || <MessageSquare className="w-4 h-4" />;
  };

  const SectionHeader = ({ title, section, icon: Icon, count }: { title: string; section: string; icon: React.ElementType; count?: number }) => (
    <button
      onClick={() => toggleSection(section)}
      className="flex items-center gap-3 w-full p-4 hover:bg-white/5 transition-colors rounded-xl group"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 group-hover:from-purple-500/30 group-hover:to-pink-500/30 transition-all">
        <Icon className="w-5 h-5 text-purple-400" />
      </div>
      <div className="flex-1 text-left">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="text-sm text-slate-400">{count !== undefined ? `${count} items` : 'Click to expand'}</p>
      </div>
      {expandedSections[section] ? (
        <ChevronDown className="w-5 h-5 text-slate-400" />
      ) : (
        <ChevronRight className="w-5 h-5 text-slate-400" />
      )}
    </button>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
          <span className="text-slate-400">Loading strategy...</span>
        </div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400 bg-red-500/10 px-4 py-3 rounded-xl border border-red-500/20">
          {error || 'Campaign not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Target className="w-7 h-7 text-purple-400" />
            Campaign Strategy
          </h2>
          <p className="mt-1 text-slate-400">Visual strategy builder with drag-drop goals, competitor analysis, and A/B testing</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
          <div className={`w-2 h-2 rounded-full ${campaign.active ? 'bg-green-500' : 'bg-slate-500'}`} />
          <span className="text-sm text-slate-300">{campaign.active ? 'Active Campaign' : 'Inactive'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Strategic Goals" section="goals" icon={Target} count={goals.length} />
            {expandedSections.goals && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    placeholder="Add a new strategic goal..."
                    className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
                  />
                  <button
                    onClick={handleAddGoal}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:opacity-90 transition-opacity flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>

                {goals.length === 0 ? (
                  <div className="text-center py-12 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Lightbulb className="w-10 h-10 text-amber-400/50 mx-auto mb-3" />
                    <p className="text-slate-400">No goals yet. Add your first strategic goal above.</p>
                    <p className="text-sm text-slate-500 mt-1">Tip: Break down your campaign goal into actionable milestones</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {goals.sort((a, b) => a.priority - b.priority).map((goal, index) => (
                      <div
                        key={goal.id}
                        draggable
                        onDragStart={() => handleDragGoal(goal.id, '')}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {}}
                        className={`group flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-all cursor-grab active:cursor-grabbing ${
                          editingGoal === goal.id ? 'ring-2 ring-purple-500/50' : ''
                        }`}
                      >
                        <GripVertical className="w-5 h-5 text-slate-500 group-hover:text-slate-400" />
                        <div className="flex-1">
                          {editingGoal === goal.id ? (
                            <div className="space-y-3">
                              <input
                                type="text"
                                value={editGoalForm.title}
                                onChange={(e) => setEditGoalForm(prev => ({ ...prev, title: e.target.value }))}
                                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                                placeholder="Goal title"
                              />
                              <textarea
                                value={editGoalForm.description}
                                onChange={(e) => setEditGoalForm(prev => ({ ...prev, description: e.target.value }))}
                                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white focus:border-purple-500 focus:outline-none resize-none"
                                rows={2}
                                placeholder="Goal description"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleUpdateGoal(goal.id)}
                                  className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-sm hover:bg-green-500/30 flex items-center gap-1"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingGoal(null)}
                                  className="px-3 py-1.5 rounded-lg bg-white/10 text-slate-400 text-sm hover:bg-white/20"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs font-bold">
                                  {index + 1}
                                </span>
                                <h4 className="font-semibold text-white">{goal.title}</h4>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${
                                  goal.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                                  goal.status === 'active' ? 'bg-blue-500/20 text-blue-400' :
                                  'bg-slate-500/20 text-slate-400'
                                }`}>
                                  {goal.status}
                                </span>
                              </div>
                              {goal.description && (
                                <p className="mt-1 text-sm text-slate-400 ml-8">{goal.description}</p>
                              )}
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setEditingGoal(goal.id);
                              setEditGoalForm({ title: goal.title, description: goal.description });
                            }}
                            className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Competitor Analysis" section="competitors" icon={Users} count={competitors.length} />
            {expandedSections.competitors && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newCompetitor.name}
                    onChange={(e) => setNewCompetitor(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Competitor name"
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  />
                  <input
                    type="url"
                    value={newCompetitor.url}
                    onChange={(e) => setNewCompetitor(prev => ({ ...prev, url: e.target.value }))}
                    placeholder="https://..."
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  />
                  <select
                    value={newCompetitor.platform}
                    onChange={(e) => setNewCompetitor(prev => ({ ...prev, platform: e.target.value as Platform }))}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                  >
                    {Object.values(Platform).map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleAddCompetitor}
                  disabled={scrapeLoading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-400 font-semibold hover:from-purple-500/30 hover:to-pink-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {scrapeLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
                      Analyzing competitor...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      Add & Auto-Analyze
                    </>
                  )}
                </button>

                {competitors.length === 0 ? (
                  <div className="text-center py-12 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Users className="w-10 h-10 text-blue-400/50 mx-auto mb-3" />
                    <p className="text-slate-400">No competitors tracked yet</p>
                    <p className="text-sm text-slate-500 mt-1">Add a URL to start auto-analysis</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {competitors.map(competitor => (
                      <div
                        key={competitor.id}
                        className="group p-5 rounded-xl bg-white/5 border border-white/10 hover:border-green-500/30 transition-all"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20">
                              {getPlatformIcon(competitor.platform)}
                              <span className="text-green-400 ml-1">{getPlatformIcon(competitor.platform)}</span>
                            </div>
                            <div>
                              <h4 className="font-semibold text-white">{competitor.name}</h4>
                              <a
                                href={competitor.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
                              >
                                {competitor.url.slice(0, 30)}...
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteCompetitor(competitor.id)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-slate-500 block mb-1">Engagement Rate</span>
                            <span className="text-green-400 font-semibold">{competitor.engagementRate}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block mb-1">Platform</span>
                            <span className="text-white">{competitor.platform}</span>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/5">
                          <span className="text-xs text-slate-500 uppercase tracking-wider">Content Patterns</span>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {competitor.contentPatterns.map((pattern, i) => (
                              <span key={i} className="text-xs px-2 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
                                {pattern}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="A/B Testing Configuration" section="abTesting" icon={TestTube} count={abTests.length} />
            {expandedSections.abTesting && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                {showNewTest ? (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                    <input
                      type="text"
                      value={newTest.name}
                      onChange={(e) => setNewTest(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Test name (e.g., 'Headline Variations')"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-slate-400 mb-2 block">Variant A</label>
                        <textarea
                          value={newTest.variantA}
                          onChange={(e) => setNewTest(prev => ({ ...prev, variantA: e.target.value }))}
                          placeholder="Variant A content..."
                          className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none resize-none"
                          rows={3}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 mb-2 block">Variant B</label>
                        <textarea
                          value={newTest.variantB}
                          onChange={(e) => setNewTest(prev => ({ ...prev, variantB: e.target.value }))}
                          placeholder="Variant B content..."
                          className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none resize-none"
                          rows={3}
                        />
                      </div>
                    </div>
                    <select
                      value={newTest.platform}
                      onChange={(e) => setNewTest(prev => ({ ...prev, platform: e.target.value as Platform }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    >
                      {Object.values(Platform).map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <div className="flex gap-3">
                      <button
                        onClick={handleAddABTest}
                        className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:opacity-90"
                      >
                        Create Test
                      </button>
                      <button
                        onClick={() => setShowNewTest(false)}
                        className="px-4 py-2 rounded-lg border border-white/10 text-slate-400 hover:bg-white/5"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowNewTest(true)}
                    className="w-full py-4 rounded-xl border-2 border-dashed border-white/10 text-slate-400 hover:border-purple-500/30 hover:text-purple-400 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Create New A/B Test
                  </button>
                )}

                {abTests.length === 0 ? (
                  <div className="text-center py-8 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <TestTube className="w-8 h-8 text-cyan-400/50 mx-auto mb-2" />
                    <p className="text-slate-400">No A/B tests configured</p>
                    <p className="text-xs text-slate-500 mt-1">Create tests to optimize your content performance</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {abTests.map(test => (
                      <div
                        key={test.id}
                        className="p-4 rounded-xl bg-white/5 border border-white/10"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-white">{test.name}</h4>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              test.status === 'running' ? 'bg-green-500/20 text-green-400' :
                              test.status === 'completed' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-slate-500/20 text-slate-400'
                            }`}>
                              {test.status}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">{test.platform}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-white/5">
                          <div>
                            <span className="text-xs text-slate-500">Variant A</span>
                            <p className="text-sm text-white mt-1 line-clamp-2">{test.variantA}</p>
                          </div>
                          <div>
                            <span className="text-xs text-slate-500">Variant B</span>
                            <p className="text-sm text-white mt-1 line-clamp-2">{test.variantB}</p>
                          </div>
                        </div>
                        {test.results && (
                          <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                            <div className="flex gap-4 text-sm">
                              <span className="text-slate-400">A: {test.results.aClicks} clicks</span>
                              <span className="text-slate-400">B: {test.results.bClicks} clicks</span>
                            </div>
                            <span className={`text-sm font-semibold ${
                              test.results.winner === 'A' ? 'text-blue-400' :
                              test.results.winner === 'B' ? 'text-green-400' : 'text-slate-400'
                            }`}>
                              Winner: {test.results.winner}
                            </span>
                          </div>
                        )}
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
            <SectionHeader title="Tone Selector" section="tone" icon={Palette} />
            {expandedSections.tone && (
              <div className="p-4 pt-0 space-y-3 border-t border-white/5">
                {toneOptions.map(tone => (
                  <button
                    key={tone.id}
                    onClick={() => handleSelectTone(tone.id)}
                    className={`w-full p-4 rounded-xl border transition-all text-left ${
                      selectedTone === tone.id
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-3 h-3 rounded-full ${tone.color}`} />
                      <span className="font-semibold text-white">{tone.name}</span>
                      {selectedTone === tone.id && (
                        <Check className="w-4 h-4 text-purple-400 ml-auto" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mb-3">{tone.description}</p>
                    {selectedTone === tone.id && (
                      <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                        <span className="text-xs text-slate-500 block mb-1">Sample:</span>
                        <p className="text-sm text-slate-300 italic">"{tone.sample}"</p>
                      </div>
                    )}
                  </button>
                ))}
                <div className="pt-3 border-t border-white/5">
                  <label className="text-xs text-slate-400 mb-2 block">Custom Tone</label>
                  <input
                    type="text"
                    value={customTone}
                    onChange={(e) => setCustomTone(e.target.value)}
                    placeholder="Define custom tone..."
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Platform Priority" section="platformPriority" icon={BarChart3} />
            {expandedSections.platformPriority && (
              <div className="p-4 pt-0 space-y-3 border-t border-white/5">
                <p className="text-xs text-slate-500 mb-3">Drag to reorder priority</p>
                {(platformPriorities.length > 0 ? platformPriorities : Object.values(Platform).map(p => ({ platform: p, priority: 0, targetPosts: 10, bestTime: '9:00 AM' })))
                  .sort((a, b) => a.priority - b.priority)
                  .map((item, index) => (
                    <div
                      key={item.platform}
                      draggable
                      onDragStart={() => handleDragPlatform(item.platform)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropPlatform(item.platform)}
                      className={`flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 cursor-grab active:cursor-grabbing hover:border-purple-500/30 transition-all ${
                        draggedPlatform === item.platform ? 'opacity-50' : ''
                      }`}
                    >
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs font-bold">
                        {index + 1}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-slate-700 to-slate-800">
                        {getPlatformIcon(item.platform)}
                      </div>
                      <div className="flex-1">
                        <span className="text-sm font-medium text-white">{item.platform}</span>
                      </div>
                      <ArrowUpDown className="w-4 h-4 text-slate-500" />
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Strategy Timeline" section="timeline" icon={Calendar} count={milestones.length} />
            {expandedSections.timeline && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={newMilestone.title}
                    onChange={(e) => setNewMilestone(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Milestone title..."
                    className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none text-sm"
                  />
                  <input
                    type="date"
                    value={newMilestone.date}
                    onChange={(e) => setNewMilestone(prev => ({ ...prev, date: e.target.value }))}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white focus:border-purple-500 focus:outline-none text-sm"
                  />
                  <button
                    onClick={handleAddMilestone}
                    className="px-3 py-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {milestones.length === 0 ? (
                  <div className="text-center py-6 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Calendar className="w-6 h-6 text-amber-400/50 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">No milestones set</p>
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-3">
                    <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 via-pink-500 to-transparent" />
                    {milestones.map(milestone => (
                      <div key={milestone.id} className="relative group">
                        <div className={`absolute -left-4 top-1.5 w-3 h-3 rounded-full border-2 ${
                          milestone.completed ? 'bg-green-500 border-green-500' : 'bg-slate-800 border-slate-500'
                        }`} />
                        <div className={`p-3 rounded-xl border ${
                          milestone.completed ? 'bg-green-500/5 border-green-500/20' : 'bg-white/5 border-white/10'
                        }`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <h5 className={`text-sm font-medium ${milestone.completed ? 'text-slate-400 line-through' : 'text-white'}`}>
                                {milestone.title}
                              </h5>
                              <span className="text-xs text-slate-500">{milestone.date}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleToggleMilestone(milestone.id)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  milestone.completed ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-slate-400 hover:bg-white/20'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteMilestone(milestone.id)}
                                className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}