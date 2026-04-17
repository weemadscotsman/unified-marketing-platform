'use client';

import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, updateDoc, doc, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import { SocialPost, PostStatus, Campaign, Platform, BusinessProfile } from '@/lib/types';
import { ContentAutomationService } from '@/services/content-automation';
import { UniversalAIService } from '@/lib/ai/universal';
import { SmartSchedulerService, PlatformOptimalTimes } from '@/services/smart-scheduler';

interface ContentQueueProps {
  profile: BusinessProfile;
}

export default function ContentQueue({ profile }: ContentQueueProps) {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [batchCount, setBatchCount] = useState(10);
  const [generationProgress, setGenerationProgress] = useState<Record<string, 'pending' | 'generating' | 'done'>>({});
  const [remixPostId, setRemixPostId] = useState<string | null>(null);
  const [variationsPostId, setVariationsPostId] = useState<string | null>(null);
  const [showScheduler, setShowScheduler] = useState(false);
  const [optimalTimes, setOptimalTimes] = useState<PlatformOptimalTimes[]>([]);
  const [schedulerLoading, setSchedulerLoading] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!auth.currentUser) return;

      const uid = auth.currentUser.uid;

      const campaignIds = (await getDocs(query(collection(db, 'campaigns'), where('uid', '==', uid)))).docs.map(d => d.id);
      const [postsSnap, campaignsSnap] = await Promise.all([
        campaignIds.length > 0 
          ? getDocs(query(collection(db, 'posts'), where('campaignId', 'in', campaignIds)))
          : getDocs(query(collection(db, 'posts'), where('campaignId', '==', '__none__'))),
        getDocs(query(collection(db, 'campaigns'), where('uid', '==', uid)))
      ]);

      setPosts(postsSnap.docs.map(d => ({ id: d.id, ...d.data() } as SocialPost)));
      setCampaigns(campaignsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Campaign)));
      setLoading(false);
    }

    fetchData();
  }, []);

  const handleGeneratePosts = async () => {
    if (!selectedCampaign) return;

    const campaign = campaigns.find(c => c.id === selectedCampaign);
    if (!campaign) return;

    setGenerating(true);
    try {
      const newPosts = await ContentAutomationService.generateAndQueuePosts(campaign, profile, batchCount);
      setPosts(prev => [...newPosts, ...prev]);
    } catch (error) {
      console.error('Failed to generate posts:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleBatchGenerate = async () => {
    if (!selectedCampaign) return;

    const campaign = campaigns.find(c => c.id === selectedCampaign);
    if (!campaign) return;

    const steps = Math.ceil(batchCount / 5);
    setGenerationProgress({ ...generationProgress, [selectedCampaign]: 'generating' });

    try {
      for (let i = 0; i < steps; i++) {
        const count = Math.min(5, batchCount - i * 5);
        const newPosts = await ContentAutomationService.generateAndQueuePosts(campaign, profile, count);
        setPosts(prev => [...newPosts, ...prev]);
        setGenerationProgress(prev => ({ ...prev, [selectedCampaign]: 'generating' }));
      }
      setGenerationProgress(prev => ({ ...prev, [selectedCampaign]: 'done' }));
    } catch (error) {
      console.error('Batch generation failed:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleRemixPost = async (post: SocialPost) => {
    setRemixPostId(post.id);
    try {
      const remixPrompt = `Remix this post with a different angle, hook, or style while keeping the same core message. Make it feel fresh and engaging:\n\n"${post.content}"`;
      const newContent = await UniversalAIService.generateText(remixPrompt, profile);
      const safety = await UniversalAIService.evaluateSafety(newContent);

      const newPost: SocialPost = {
        id: `remix-${Date.now()}`,
        uid: auth.currentUser?.uid || '',
        campaignId: post.campaignId,
        content: newContent,
        platform: post.platform,
        status: safety.safe ? PostStatus.Draft : PostStatus.Flagged,
        engagementPrediction: post.engagementPrediction,
        imageUrl: post.imageUrl,
        safetyRating: safety,
        attribution: { clicks: 0, revenue: 0 },
        createdAt: new Date().toISOString()
      };

      const docRef = await addDoc(collection(db, 'posts'), newPost);
      setPosts(prev => [{ ...newPost, id: docRef.id }, ...prev]);
    } catch (error) {
      console.error('Remix failed:', error);
    } finally {
      setRemixPostId(null);
    }
  };

  const handleGenerateVariations = async (post: SocialPost) => {
    setVariationsPostId(post.id);
    try {
      const varPrompt = `Generate 5 variations of this post for the same platform. Each should have a different hook or angle but the same core message. Output ONLY a JSON array of objects: { "content": string }.\n\nPost: "${post.content}"`;
      const result = await UniversalAIService.generateText(varPrompt, profile);
      const variations = JSON.parse(result || '[]');

      const newPosts: SocialPost[] = await Promise.all(variations.map(async (v: unknown, i: number) => {
        const varObj = v as { content: string };
        const safety = await UniversalAIService.evaluateSafety(varObj.content);
        return {
          id: `var-${Date.now()}-${i}`,
          uid: auth.currentUser?.uid || '',
          campaignId: post.campaignId,
          content: varObj.content,
          platform: post.platform,
          status: safety.safe ? PostStatus.Draft : PostStatus.Flagged,
          engagementPrediction: Math.floor(Math.random() * 30) + 60,
          imageUrl: post.imageUrl,
          safetyRating: safety,
          attribution: { clicks: 0, revenue: 0 },
          createdAt: new Date().toISOString()
        } satisfies SocialPost;
      }));

      for (const p of newPosts) {
        await addDoc(collection(db, 'posts'), p);
      }
      setPosts(prev => [...newPosts, ...prev]);
    } catch (error) {
      console.error('Variation generation failed:', error);
    } finally {
      setVariationsPostId(null);
    }
  };

  const handleAnalyzeSchedule = async () => {
    setSchedulerLoading(true);
    try {
      const historicalData = SmartSchedulerService.analyzeHistoricalPerformance(posts);
      const times = SmartSchedulerService.getAllOptimalTimes(profile.platforms, historicalData);
      setOptimalTimes(times);
      setShowScheduler(true);
    } catch (error) {
      console.error('Failed to analyze optimal times:', error);
    } finally {
      setSchedulerLoading(false);
    }
  };

  const handleAutoSchedule = async () => {
    if (optimalTimes.length === 0) return;

    const historicalData = SmartSchedulerService.analyzeHistoricalPerformance(posts);
    const draftPosts = posts.filter(p => p.status === PostStatus.Draft);
    const scheduleMap = SmartSchedulerService.autoScheduleForOptimalTimes(draftPosts, historicalData);

    for (const [postId, scheduledTime] of scheduleMap.entries()) {
      const post = posts.find(p => p.id === postId);
      if (post) {
        await ContentAutomationService.schedulePost(post, scheduledTime);
      }
    }

    // Refresh posts state
    const updated = posts.map(p => {
      const newTime = scheduleMap.get(p.id);
      if (newTime) {
        return { ...p, status: PostStatus.Scheduled as PostStatus, scheduledTime: newTime.toISOString() };
      }
      return p;
    });
    setPosts(updated);
    setShowScheduler(false);
  };

  const handleSchedulePost = async (postId: string, scheduledTime: Date) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    await ContentAutomationService.schedulePost(post, scheduledTime);
    setPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? { ...p, status: PostStatus.Scheduled, scheduledTime: scheduledTime.toISOString() }
          : p
      )
    );
  };

  const getStatusColor = (status: PostStatus) => {
    switch (status) {
      case PostStatus.Draft: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case PostStatus.Scheduled: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case PostStatus.Posted: return 'bg-green-500/20 text-green-400 border-green-500/30';
      case PostStatus.Flagged: return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getPlatformIcon = (platform: Platform) => {
    const icons: Record<Platform, string> = {
      [Platform.Twitter]: '🐦',
      [Platform.Instagram]: '📷',
      [Platform.LinkedIn]: '💼',
      [Platform.Facebook]: '📘',
      [Platform.GoogleBusiness]: '📍',
      [Platform.TikTok]: '🎵',
      [Platform.YouTube]: '📺',
      [Platform.Email]: '📧'
    };
    return icons[platform] || '📝';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Content Generator</h2>
          {generationProgress[selectedCampaign] === 'generating' && (
            <span className="text-sm text-purple-400 animate-pulse">Generating {batchCount} posts...</span>
          )}
          {generationProgress[selectedCampaign] === 'done' && (
            <span className="text-sm text-green-400">Batch complete!</span>
          )}
        </div>

        <div className="flex gap-4">
          <select
            value={selectedCampaign}
            onChange={(e) => setSelectedCampaign(e.target.value)}
            className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white"
          >
            <option value="">Select Campaign</option>
            {campaigns.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <button
            onClick={handleBatchGenerate}
            disabled={!selectedCampaign || generating}
            className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-2 font-semibold text-white disabled:opacity-50"
          >
            {generating ? 'Generating...' : `Generate ${batchCount}`}
          </button>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <label className="text-sm text-slate-400 whitespace-nowrap">Batch Count:</label>
          <input
            type="range"
            min={1}
            max={50}
            value={batchCount}
            onChange={(e) => setBatchCount(Number(e.target.value))}
            className="flex-1 accent-purple-500"
          />
          <span className="text-white font-mono w-8">{batchCount}</span>
        </div>

        <div className="mt-3 flex gap-2 flex-wrap">
          {[5, 10, 20, 50].map(n => (
            <button
              key={n}
              onClick={() => setBatchCount(n)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                batchCount === n
                  ? 'bg-purple-500/30 text-purple-300 border border-purple-500/50'
                  : 'bg-white/5 text-slate-400 border border-white/10 hover:border-purple-500/30'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Smart Scheduler Panel */}
      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-white">Smart Scheduler</h2>
            <p className="mt-1 text-sm text-slate-400">AI-optimized posting times based on your audience activity</p>
          </div>
          <button
            onClick={handleAnalyzeSchedule}
            disabled={schedulerLoading || posts.length === 0}
            className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 font-semibold text-white disabled:opacity-50 transition-all hover:scale-105"
          >
            {schedulerLoading ? 'Analyzing...' : 'Find Best Times'}
          </button>
        </div>

        {showScheduler && optimalTimes.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-slate-400">
                Top 3 optimal posting windows per platform
                {optimalTimes.some(t => t.basedOnData) && (
                  <span className="ml-2 text-emerald-400">(based on your history)</span>
                )}
                {!optimalTimes.some(t => t.basedOnData) && (
                  <span className="ml-2 text-amber-400">(platform best practices)</span>
                )}
              </p>
              <button
                onClick={handleAutoSchedule}
                className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-1.5 text-sm text-emerald-300 hover:bg-emerald-500/30 transition-colors"
              >
                Auto-Schedule All Drafts →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {optimalTimes.filter(t => t.slots.length > 0).map(({ platform, slots, basedOnData }) => (
                <div key={platform} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">{getPlatformIcon(platform)}</span>
                    <span className="text-white font-medium text-sm">{platform}</span>
                    {basedOnData && <span className="ml-auto text-xs text-emerald-400">📊 data</span>}
                  </div>
                  <div className="space-y-2">
                    {slots.map((slot, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span className="text-slate-300">{slot.label}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${basedOnData ? 'bg-emerald-400' : 'bg-amber-400'}`}
                              style={{ width: `${slot.score}%` }}
                            />
                          </div>
                          <span className={`text-xs w-8 text-right ${basedOnData ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {slot.score}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showScheduler && optimalTimes.length === 0 && (
          <p className="text-center text-slate-400 py-4">
            No engagement data yet. We'll use platform best practices until you have history.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h2 className="text-xl font-semibold text-white mb-4">Content Queue</h2>

        <div className="space-y-4">
          {posts.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No posts yet. Generate some content!</p>
          ) : (
            posts.map((post, idx) => {
              const isTopPerformer = idx < 3 && post.engagementPrediction && post.engagementPrediction >= 75;
              return (
                <div
                  key={post.id}
                  className={`rounded-xl border p-4 transition-all ${
                    isTopPerformer
                      ? 'border-yellow-500/30 bg-yellow-500/5'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  {isTopPerformer && (
                    <div className="flex items-center gap-1 mb-2 text-yellow-400 text-xs font-medium">
                      <span>🔥</span> Top Performer
                    </div>
                  )}
                  <div className="flex items-start justify-between">
                    <div className="flex gap-3">
                      <span className="text-2xl">{getPlatformIcon(post.platform)}</span>
                      <div>
                        <p className="text-white">{post.content}</p>
                        <p className="mt-1 text-sm text-slate-400">
                          {post.platform}
                          {post.engagementPrediction ? (
                            <span className={`ml-2 ${post.engagementPrediction >= 75 ? 'text-yellow-400' : 'text-slate-500'}`}>
                              {post.engagementPrediction}% predicted
                            </span>
                          ) : ''}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(post.status)}`}>
                      {post.status}
                    </span>
                  </div>

                  {post.status === PostStatus.Draft && (
                    <div className="mt-3 flex gap-2 flex-wrap">
                      <input
                        type="datetime-local"
                        className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-sm text-white min-w-0"
                        onChange={(e) => {
                          const date = new Date(e.target.value);
                          if (!isNaN(date.getTime())) {
                            handleSchedulePost(post.id, date);
                          }
                        }}
                      />
                      <button
                        onClick={() => handleRemixPost(post)}
                        disabled={remixPostId === post.id}
                        className="px-3 py-1 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-300 text-sm hover:bg-blue-500/30 disabled:opacity-50 transition-colors"
                        title="Regenerate with different angle"
                      >
                        {remixPostId === post.id ? '...' : 'Remix'}
                      </button>
                      <button
                        onClick={() => handleGenerateVariations(post)}
                        disabled={variationsPostId === post.id}
                        className="px-3 py-1 rounded-lg bg-purple-500/20 border border-purple-500/30 text-purple-300 text-sm hover:bg-purple-500/30 disabled:opacity-50 transition-colors"
                        title="Generate 5 variations"
                      >
                        {variationsPostId === post.id ? '...' : '+5 Variations'}
                      </button>
                    </div>
                  )}

                  {post.scheduledTime && (
                    <p className="mt-2 text-xs text-slate-500">
                      Scheduled: {new Date(post.scheduledTime).toLocaleString()}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}