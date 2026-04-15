'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, updateDoc, doc, addDoc } from 'firebase/firestore';
import { Campaign, Platform } from '@/lib/types';
import CampaignModal from '@/components/CampaignModal';

type SortOption = 'newest' | 'oldest' | 'name' | 'status';
type FilterStatus = 'all' | 'active' | 'archived';

export default function CampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function fetchCampaigns() {
      if (!auth.currentUser) return;

      const uid = auth.currentUser.uid;
      const snapshot = await getDocs(
        query(collection(db, 'campaigns'), where('uid', '==', uid))
      );

      setCampaigns(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Campaign)));
      setLoading(false);
    }

    fetchCampaigns();
  }, []);

  const handleArchive = async (campaign: Campaign) => {
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), { active: false });
      setCampaigns(prev => prev.map(c => c.id === campaign.id ? { ...c, active: false } : c));
    } catch (error) {
      console.error('Failed to archive campaign:', error);
    }
  };

  const handleUnarchive = async (campaign: Campaign) => {
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), { active: true });
      setCampaigns(prev => prev.map(c => c.id === campaign.id ? { ...c, active: true } : c));
    } catch (error) {
      console.error('Failed to unarchive campaign:', error);
    }
  };

  const handleDuplicate = async (campaign: Campaign) => {
    if (!auth.currentUser) return;

    try {
      const docRef = await addDoc(collection(db, 'campaigns'), {
        name: `${campaign.name} (Copy)`,
        goal: campaign.goal,
        tone: campaign.tone,
        platforms: campaign.platforms,
        active: true,
        createdAt: new Date().toISOString(),
        uid: auth.currentUser.uid
      });

      const newCampaign: Campaign = {
        id: docRef.id,
        name: `${campaign.name} (Copy)`,
        goal: campaign.goal,
        tone: campaign.tone,
        platforms: campaign.platforms,
        active: true,
        createdAt: new Date().toISOString(),
        uid: auth.currentUser.uid
      };

      setCampaigns(prev => [...prev, newCampaign]);
    } catch (error) {
      console.error('Failed to duplicate campaign:', error);
    }
  };

  const filteredCampaigns = campaigns
    .filter(campaign => {
      if (filterStatus === 'active') return campaign.active;
      if (filterStatus === 'archived') return !campaign.active;
      return true;
    })
    .filter(campaign =>
      campaign.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      campaign.goal.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'name':
          return a.name.localeCompare(b.name);
        case 'status':
          return (a.active ? 1 : 0) - (b.active ? 1 : 0);
        default:
          return 0;
      }
    });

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
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading campaigns...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Campaigns</h1>
          <p className="mt-2 text-slate-400">Manage your marketing campaigns</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-2 font-semibold text-white"
        >
          Create Campaign
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search campaigns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white placeholder-slate-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">Filter:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name A-Z</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredCampaigns.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-white/10 bg-slate-800/50 p-12 text-center backdrop-blur-sm">
            <p className="text-slate-400">No campaigns found. Create your first campaign!</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 rounded-lg bg-purple-500/20 px-6 py-2 text-purple-400 hover:bg-purple-500/30"
            >
              Create Campaign
            </button>
          </div>
        ) : (
          filteredCampaigns.map(campaign => (
            <div
              key={campaign.id}
              className="group rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm transition-colors hover:bg-slate-800/70"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-white">{campaign.name}</h3>
                  <span className={`h-3 w-3 rounded-full ${campaign.active ? 'bg-green-500' : 'bg-slate-500'}`} />
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => router.push(`/campaigns/${campaign.id}`)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="View"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDuplicate(campaign)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="Duplicate"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                  {campaign.active ? (
                    <button
                      onClick={() => handleArchive(campaign)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-amber-400"
                      title="Archive"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                      </svg>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUnarchive(campaign)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-green-400"
                      title="Unarchive"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4">{campaign.goal}</p>
              <div className="flex gap-2">
                {campaign.platforms.map(platform => (
                  <span key={platform} className="text-xl">{getPlatformIcon(platform)}</span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-slate-400">Tone: {campaign.tone}</span>
                {!campaign.active && (
                  <span className="text-amber-400 text-xs font-medium px-2 py-0.5 rounded bg-amber-400/10">Archived</span>
                )}
              </div>
              <button
                onClick={() => router.push(`/campaigns/${campaign.id}`)}
                className="mt-4 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-center text-sm text-slate-300 hover:bg-white/10"
              >
                View Campaign
              </button>
            </div>
          ))
        )}
      </div>

      <CampaignModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={(newCampaign) => {
          setCampaigns(prev => [...prev, newCampaign]);
          setShowCreateModal(false);
        }}
      />
    </div>
  );
}
