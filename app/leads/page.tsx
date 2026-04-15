'use client';

import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, updateDoc, doc, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { Lead, LeadStage, Platform } from '@/lib/types';

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    async function fetchLeads() {
      if (!auth.currentUser) return;

      const uid = auth.currentUser.uid;
      const snapshot = await getDocs(
        query(collection(db, 'leads'), where('uid', '==', uid), where('stage', '!=', LeadStage.Lost))
      );

      setLeads(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Lead)));
      setLoading(false);
    }

    fetchLeads();
  }, []);

  const getStageColor = (stage: LeadStage) => {
    switch (stage) {
      case LeadStage.New: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case LeadStage.Contacted: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case LeadStage.Booked: return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case LeadStage.Closed: return 'bg-green-500/20 text-green-400 border-green-500/30';
      case LeadStage.Lost: return 'bg-red-500/20 text-red-400 border-red-500/30';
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

  const totalValue = leads.reduce((sum, lead) => sum + lead.value, 0);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading leads...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">CRM</h1>
          <p className="mt-2 text-slate-400">Manage your leads and track conversations</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-2 font-semibold text-white"
        >
          Add Lead
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <p className="text-sm font-medium text-slate-400">Total Leads</p>
          <p className="mt-2 text-3xl font-bold text-white">{leads.length}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <p className="text-sm font-medium text-slate-400">Pipeline Value</p>
          <p className="mt-2 text-3xl font-bold text-white">${totalValue.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <p className="text-sm font-medium text-slate-400">New This Week</p>
          <p className="mt-2 text-3xl font-bold text-white">
            {leads.filter(l => l.stage === LeadStage.New).length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <p className="text-sm font-medium text-slate-400">Won</p>
          <p className="mt-2 text-3xl font-bold text-green-400">
            {leads.filter(l => l.stage === LeadStage.Closed).length}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <div className="space-y-4">
          {leads.length === 0 ? (
            <p className="text-center text-slate-400 py-12">No leads yet. Add your first lead!</p>
          ) : (
            leads.map(lead => (
              <div
                key={lead.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl">{getPlatformIcon(lead.platform)}</span>
                  <div>
                    <p className="font-medium text-white">{lead.name}</p>
                    <p className="text-sm text-slate-400">{lead.source}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-3 py-1 text-xs rounded-full border ${getStageColor(lead.stage)}`}>
                    {lead.stage}
                  </span>
                  <span className="text-white font-semibold">${lead.value}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}