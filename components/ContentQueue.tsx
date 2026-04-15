'use client';

import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, updateDoc, doc, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import { SocialPost, PostStatus, Campaign, Platform, BusinessProfile } from '@/lib/types';
import { ContentAutomationService } from '@/services/content-automation';

interface ContentQueueProps {
  profile: BusinessProfile;
}

export default function ContentQueue({ profile }: ContentQueueProps) {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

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
      const newPosts = await ContentAutomationService.generateAndQueuePosts(campaign, profile, 3);
      setPosts(prev => [...newPosts, ...prev]);
    } catch (error) {
      console.error('Failed to generate posts:', error);
    } finally {
      setGenerating(false);
    }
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
        <h2 className="text-xl font-semibold text-white mb-4">Content Generator</h2>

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
            onClick={handleGeneratePosts}
            disabled={!selectedCampaign || generating}
            className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-2 font-semibold text-white disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate Posts'}
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-400">
          Volume Mode: {profile.maddoxPlaybook.volumeModeActive ? '3 posts/day' : '1 post/day'}
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h2 className="text-xl font-semibold text-white mb-4">Content Queue</h2>

        <div className="space-y-4">
          {posts.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No posts yet. Generate some content!</p>
          ) : (
            posts.map(post => (
              <div
                key={post.id}
                className="rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex gap-3">
                    <span className="text-2xl">{getPlatformIcon(post.platform)}</span>
                    <div>
                      <p className="text-white">{post.content}</p>
                      <p className="mt-1 text-sm text-slate-400">
                        {post.platform} • {post.engagementPrediction ? `${post.engagementPrediction}% predicted engagement` : ''}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(post.status)}`}>
                    {post.status}
                  </span>
                </div>

                {post.status === PostStatus.Draft && (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="datetime-local"
                      className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-sm text-white"
                      onChange={(e) => {
                        const date = new Date(e.target.value);
                        if (!isNaN(date.getTime())) {
                          handleSchedulePost(post.id, date);
                        }
                      }}
                    />
                  </div>
                )}

                {post.scheduledTime && (
                  <p className="mt-2 text-xs text-slate-500">
                    Scheduled: {new Date(post.scheduledTime).toLocaleString()}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}