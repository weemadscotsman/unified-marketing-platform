'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Campaign } from '@/lib/types';
import ContentQueueComponent from '@/components/ContentQueue';
import AnalyticsComponent from '@/components/Analytics';

const tabs = [
  { id: 'strategy', label: 'Strategy', href: 'strategy' },
  { id: 'assets', label: 'Assets', href: 'assets' },
  { id: 'research', label: 'Research', href: 'research' },
  { id: 'content', label: 'Content', href: 'content' },
  { id: 'autopost', label: 'Autopost', href: 'autopost' },
  { id: 'voice-war-room', label: 'Voice', href: 'voice-war-room' },
  { id: 'analytics', label: 'Analytics', href: 'analytics' },
];

export default function CampaignDetailPage() {
  const params = useParams();
  const campaignId = params.id as string;
  const [activeTab, setActiveTab] = useState('content');
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCampaign() {
      if (!campaignId) return;

      const docRef = doc(db, 'campaigns', campaignId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setCampaign({ id: docSnap.id, ...docSnap.data() } as Campaign);
      }
      setLoading(false);
    }

    fetchCampaign();
  }, [campaignId]);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading campaign...</div>;
  }

  if (!campaign) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Campaign not found</div>;
  }

  return (
    <div className="min-h-screen">
      <div className="border-b border-white/10 bg-slate-900/50 backdrop-blur-sm">
        <div className="px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{campaign.name}</h1>
              <p className="text-slate-400">{campaign.goal}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-full ${campaign.active ? 'bg-green-500' : 'bg-slate-500'}`} />
              <span className="text-sm text-slate-400">{campaign.active ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-1 px-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'text-white border-b-2 border-purple-500'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-8">
        {activeTab === 'content' && <ContentTab campaign={campaign} />}
        {activeTab === 'analytics' && <AnalyticsComponent />}
        {activeTab === 'strategy' && <StrategyTab campaign={campaign} />}
        {activeTab === 'assets' && <AssetsTab campaign={campaign} />}
        {activeTab === 'research' && <ResearchTab campaign={campaign} />}
        {activeTab === 'autopost' && <AutopostTab campaign={campaign} />}
        {activeTab === 'voice-war-room' && <VoiceTab campaign={campaign} />}
      </div>
    </div>
  );
}

function ContentTab({ campaign }: { campaign: Campaign }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">Content Queue</h2>
      </div>
      <p className="text-slate-400">Content management for this campaign coming soon...</p>
    </div>
  );
}

function StrategyTab({ campaign }: { campaign: Campaign }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-white">Campaign Strategy</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6">
          <h3 className="text-lg font-medium text-white mb-2">Goal</h3>
          <p className="text-slate-400">{campaign.goal}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6">
          <h3 className="text-lg font-medium text-white mb-2">Tone</h3>
          <p className="text-slate-400">{campaign.tone}</p>
        </div>
      </div>
    </div>
  );
}

function AssetsTab({ campaign }: { campaign: Campaign }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-white">Campaign Assets</h2>
      <p className="text-slate-400">Asset management coming soon...</p>
    </div>
  );
}

function ResearchTab({ campaign }: { campaign: Campaign }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-white">Research</h2>
      <p className="text-slate-400">Competitor research coming soon...</p>
    </div>
  );
}

function AutopostTab({ campaign }: { campaign: Campaign }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-white">Autopost Settings</h2>
      <p className="text-slate-400">Auto-posting configuration coming soon...</p>
    </div>
  );
}

function VoiceTab({ campaign }: { campaign: Campaign }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-white">Voice War Room</h2>
      <p className="text-slate-400">Voice commands for this campaign coming soon...</p>
    </div>
  );
}