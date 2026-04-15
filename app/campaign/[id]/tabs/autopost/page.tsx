'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc } from 'firebase/firestore';
import { Campaign, SocialPost, PostStatus, Platform, BusinessProfile } from '@/lib/types';
import { AutopostService } from '@/services/autopost-service';

interface ScheduledPost extends SocialPost {
  nextAttempt?: string;
  retryCount: number;
}

interface AutoReplySettings {
  enabled: boolean;
  responseTemplate: string;
  respondToLeadsOnly: boolean;
}

interface PostFrequencySettings {
  postsPerDay: number;
  minHoursBetween: number;
  preferredTimes: string[];
}

export default function AutopostPage() {
  const params = useParams();
  const campaignId = params.id as string;
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoReplySettings, setAutoReplySettings] = useState<AutoReplySettings>({
    enabled: false,
    responseTemplate: 'Thank you for your message! We will get back to you soon.',
    respondToLeadsOnly: true
  });
  const [autopostEnabled, setAutopostEnabled] = useState(false);
  const [volumeModeActive, setVolumeModeActive] = useState(false);
  const [frequencySettings, setFrequencySettings] = useState<PostFrequencySettings>({
    postsPerDay: 3,
    minHoursBetween: 4,
    preferredTimes: ['09:00', '12:00', '17:00']
  });

  useEffect(() => {
    async function fetchData() {
      if (!campaignId || !auth.currentUser) return;

      const uid = auth.currentUser.uid;

      try {
        const docRef = doc(db, 'campaigns', campaignId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const campaignData = { id: docSnap.id, ...docSnap.data() } as Campaign;
          setCampaign(campaignData);
          setAutopostEnabled(campaignData.autopostEnabled || false);
        }

        const profileQuery = query(collection(db, 'businessProfiles'), where('uid', '==', uid));
        const profileSnap = await getDocs(profileQuery);
        if (!profileSnap.empty) {
          const profileData = { id: profileSnap.docs[0].id, ...profileSnap.docs[0].data() } as BusinessProfile;
          setProfile(profileData);
          if (profileData.maddoxPlaybook?.volumeModeActive !== undefined) {
            setVolumeModeActive(profileData.maddoxPlaybook.volumeModeActive);
          }
          const postFrequency = profileData.maddoxPlaybook?.postFrequency;
          if (postFrequency) {
            setFrequencySettings(prev => ({
              ...prev,
              postsPerDay: postFrequency.postsPerDay || 3,
              minHoursBetween: postFrequency.minHoursBetween || 4
            }));
          }
        }

        const postsQuery = query(
          collection(db, 'posts'),
          where('campaignId', '==', campaignId)
        );
        const postsSnap = await getDocs(postsQuery);
        const allPosts = postsSnap.docs.map(d => ({ id: d.id, ...d.data() } as SocialPost));

        const scheduled = allPosts
          .filter(p => p.status === PostStatus.Scheduled)
          .map(p => ({ ...p, retryCount: 0 }));
        setScheduledPosts(scheduled);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [campaignId]);

  const handleToggleAutopost = async () => {
    if (!campaign) return;

    try {
      const newState = !autopostEnabled;
      await updateDoc(doc(db, 'campaigns', campaign.id), {
        autopostEnabled: newState
      });
      setAutopostEnabled(newState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update autopost settings');
    }
  };

  const handleToggleAutoReply = async () => {
    setAutoReplySettings(prev => ({ ...prev, enabled: !prev.enabled }));
  };

  const handleToggleVolumeMode = async () => {
    if (!profile) return;

    try {
      const newState = !volumeModeActive;
      await updateDoc(doc(db, 'businessProfiles', profile.id), {
        'maddoxPlaybook.volumeModeActive': newState
      });
      setVolumeModeActive(newState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update volume mode');
    }
  };

  const handleUpdateFrequency = async (newFrequency: Partial<PostFrequencySettings>) => {
    if (!profile) return;

    try {
      const updated = { ...frequencySettings, ...newFrequency };
      await updateDoc(doc(db, 'businessProfiles', profile.id), {
        'maddoxPlaybook.postFrequency': {
          postsPerDay: updated.postsPerDay,
          minHoursBetween: updated.minHoursBetween,
          preferredTimes: updated.preferredTimes
        }
      });
      setFrequencySettings(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update frequency settings');
    }
  };

  const handleUpdateTemplate = (template: string) => {
    setAutoReplySettings(prev => ({ ...prev, responseTemplate: template }));
  };

  const handleManualPost = async (post: SocialPost) => {
    if (!profile) return;

    try {
      const result = await AutopostService.triggerRealPost(post, profile);
      if (result.success) {
        await updateDoc(doc(db, 'posts', post.id), {
          status: PostStatus.Posted,
          postedAt: new Date().toISOString()
        });
        setScheduledPosts(prev =>
          prev.map(p =>
            p.id === post.id ? { ...p, status: PostStatus.Posted, postedAt: new Date().toISOString() } : p
          )
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post');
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

  const getStatusColor = (status: PostStatus) => {
    switch (status) {
      case PostStatus.Draft: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case PostStatus.Scheduled: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case PostStatus.Posted: return 'bg-green-500/20 text-green-400 border-green-500/30';
      case PostStatus.Flagged: return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading autopost settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Autopost & Auto-Reply</h2>
        <p className="mt-1 text-slate-400">Manage scheduled posts and automated responses</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/20 border border-red-500/30 px-4 py-3 text-red-400">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Auto-Posting</h3>
            <p className="mt-1 text-sm text-slate-400">Automatically publish scheduled posts at their assigned times</p>
          </div>
          <button
            onClick={handleToggleAutopost}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              autopostEnabled ? 'bg-purple-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                autopostEnabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
        {autopostEnabled && (
          <div className="mt-4 rounded-lg bg-purple-500/10 border border-purple-500/20 p-3">
            <p className="text-sm text-purple-400">
              Autopost is active. Posts will be published automatically based on their scheduled times.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Volume Mode</h3>
            <p className="mt-1 text-sm text-slate-400">High-frequency posting across multiple platforms</p>
          </div>
          <button
            onClick={handleToggleVolumeMode}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              volumeModeActive ? 'bg-amber-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                volumeModeActive ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
        {volumeModeActive && (
          <div className="mt-4 rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
            <p className="text-sm text-amber-400">
              Volume mode enabled. Content will be cross-posted to multiple platforms aggressively.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h3 className="text-lg font-semibold text-white mb-4">Post Frequency Settings</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Posts Per Day</label>
            <input
              type="number"
              min="1"
              max="24"
              value={frequencySettings.postsPerDay}
              onChange={(e) => handleUpdateFrequency({ postsPerDay: parseInt(e.target.value) || 1 })}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Min Hours Between Posts</label>
            <input
              type="number"
              min="1"
              max="24"
              value={frequencySettings.minHoursBetween}
              onChange={(e) => handleUpdateFrequency({ minHoursBetween: parseInt(e.target.value) || 1 })}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Preferred Times</label>
            <input
              type="text"
              value={frequencySettings.preferredTimes.join(', ')}
              onChange={(e) => handleUpdateFrequency({ 
                preferredTimes: e.target.value.split(',').map(t => t.trim()).filter(Boolean)
              })}
              placeholder="09:00, 12:00, 17:00"
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Auto-Reply</h3>
            <p className="mt-1 text-sm text-slate-400">Automatically respond to incoming messages</p>
          </div>
          <button
            onClick={handleToggleAutoReply}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              autoReplySettings.enabled ? 'bg-purple-500' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                autoReplySettings.enabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {autoReplySettings.enabled && (
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Response Template</label>
              <textarea
                value={autoReplySettings.responseTemplate}
                onChange={(e) => handleUpdateTemplate(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                placeholder="Enter auto-reply message..."
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="leadsOnly"
                checked={autoReplySettings.respondToLeadsOnly}
                onChange={(e) => setAutoReplySettings(prev => ({ ...prev, respondToLeadsOnly: e.target.checked }))}
                className="h-4 w-4 rounded border-white/20 bg-white/5 text-purple-500 focus:ring-purple-500"
              />
              <label htmlFor="leadsOnly" className="text-sm text-slate-400">
                Only respond to leads and potential customers
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h3 className="text-lg font-semibold text-white mb-4">Scheduled Posts</h3>

        {scheduledPosts.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📅</div>
            <p className="text-slate-400">No scheduled posts for this campaign.</p>
            <p className="text-sm text-slate-500 mt-1">Create posts in the Content tab to schedule them here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {scheduledPosts.map((post) => (
              <div
                key={post.id}
                className="flex items-start justify-between rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex gap-3">
                  <span className="text-2xl">{getPlatformIcon(post.platform)}</span>
                  <div>
                    <p className="text-white">{post.content}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${getStatusColor(post.status)}`}>
                        {post.status}
                      </span>
                      {post.scheduledTime && (
                        <span className="text-xs text-slate-500">
                          {new Date(post.scheduledTime).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleManualPost(post)}
                  className="rounded-lg bg-purple-500/20 px-3 py-1.5 text-sm text-purple-400 hover:bg-purple-500/30"
                >
                  Post Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h3 className="text-lg font-semibold text-white mb-4">Automation Stats</h3>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-white">{scheduledPosts.length}</p>
            <p className="text-sm text-slate-400">Scheduled</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-white">0</p>
            <p className="text-sm text-slate-400">Posted Today</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-white">0</p>
            <p className="text-sm text-slate-400">Replies Sent</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-white">0</p>
            <p className="text-sm text-slate-400">Failed</p>
          </div>
        </div>
      </div>
    </div>
  );
}