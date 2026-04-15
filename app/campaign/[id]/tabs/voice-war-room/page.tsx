'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, collection, getDocs, query, where, updateDoc } from 'firebase/firestore';
import { Campaign, BusinessProfile, Platform, StrategicPlan } from '@/lib/types';
import WarRoomComponent from '@/components/WarRoom';

export default function VoiceWarRoomPage() {
  const params = useParams();
  const campaignId = params.id as string;
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState<string>('');
  const [battlePlans, setBattlePlans] = useState<StrategicPlan[]>([]);

  useEffect(() => {
    async function fetchData() {
      if (!campaignId || !auth.currentUser) return;

      const uid = auth.currentUser.uid;

      try {
        const docRef = doc(db, 'campaigns', campaignId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setCampaign({ id: docSnap.id, ...docSnap.data() } as Campaign);
        }

        const profileQuery = query(collection(db, 'businessProfiles'), where('uid', '==', uid));
        const profileSnap = await getDocs(profileQuery);
        if (!profileSnap.empty) {
          const profileData = { id: profileSnap.docs[0].id, ...profileSnap.docs[0].data() } as BusinessProfile;
          setProfile(profileData);
          if (profileData.integrations.geminiApiKey) {
            setApiKey(profileData.integrations.geminiApiKey);
          }
        }

        const plansQuery = query(
          collection(db, 'battlePlans'),
          where('campaignId', '==', campaignId)
        );
        const plansSnap = await getDocs(plansQuery);
        setBattlePlans(plansSnap.docs.map(d => ({ id: d.id, ...d.data() } as StrategicPlan)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [campaignId]);

  const handlePlanGenerated = async (plan: StrategicPlan) => {
    if (!campaign) return;

    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), {
        goal: plan.goal,
        tone: plan.tone,
        platforms: plan.platforms
      });

      setCampaign(prev => prev ? {
        ...prev,
        goal: plan.goal,
        tone: plan.tone,
        platforms: plan.platforms
      } : null);

      setBattlePlans(prev => [...prev, plan]);
    } catch (err) {
      console.error('Failed to save battle plan to campaign:', err);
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
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading Voice War Room...</div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400">{error || 'Campaign not found'}</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Business profile not found</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Voice War Room</h2>
        <p className="mt-2 text-slate-400">
          Campaign: {campaign.name}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WarRoomComponent
            profile={profile}
            apiKey={apiKey}
            onPlanGenerated={handlePlanGenerated}
          />
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-white mb-4">Campaign Context</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-400">Goal</p>
                <p className="text-white">{campaign.goal}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Tone</p>
                <p className="text-white">{campaign.tone}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Platforms</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {campaign.platforms.map((platform) => (
                    <span key={platform} className="flex items-center gap-1 text-sm text-slate-300">
                      <span>{getPlatformIcon(platform)}</span>
                      <span>{platform}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-white mb-4">Voice Commands</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <span className="text-purple-400">🎤</span>
                <p className="text-slate-300">"Create a campaign to promote our new product launch"</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-purple-400">🎤</span>
                <p className="text-slate-300">"Generate 5 social media posts for Twitter and Instagram"</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-purple-400">🎤</span>
                <p className="text-slate-300">"What are the best times to post this week?"</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-purple-400">🎤</span>
                <p className="text-slate-300">"Analyze our competitor's social strategy"</p>
              </div>
            </div>
          </div>

          {battlePlans.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
              <h3 className="text-lg font-semibold text-white mb-4">Battle Plans</h3>
              <div className="space-y-3">
                {battlePlans.slice(-3).reverse().map((plan, index) => (
                  <div key={index} className="rounded-lg border border-white/10 bg-white/5 p-3">
                    <p className="font-medium text-white text-sm">{plan.campaignName}</p>
                    <p className="text-xs text-slate-400 mt-1">{plan.goal}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {plan.platforms.map(p => (
                        <span key={p} className="text-xs">{getPlatformIcon(p)}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-white mb-4">Tips</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p>• Speak clearly and at a natural pace</p>
              <p>• Be specific about your goals</p>
              <p>• Mention target platforms by name</p>
              <p>• Ask follow-up questions for details</p>
              <p>• Say "help" for available commands</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}