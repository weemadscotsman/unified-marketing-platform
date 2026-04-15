'use client';

import { useState } from 'react';
import { Lead, LeadStage, Platform, Message } from '@/lib/types';

const formatDate = (date: string | Date) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatTime = (date: string | Date) => {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

interface LeadDetailProps {
  lead: Lead;
  onUpdate: (lead: Lead) => void;
  onClose: () => void;
}

const STAGE_ORDER = [LeadStage.New, LeadStage.Contacted, LeadStage.Booked, LeadStage.Closed, LeadStage.Lost];

const STAGE_COLORS: Record<LeadStage, string> = {
  [LeadStage.New]: 'bg-blue-500',
  [LeadStage.Contacted]: 'bg-yellow-500',
  [LeadStage.Booked]: 'bg-purple-500',
  [LeadStage.Closed]: 'bg-green-500',
  [LeadStage.Lost]: 'bg-red-500',
};

const STAGE_BG_COLORS: Record<LeadStage, string> = {
  [LeadStage.New]: 'bg-blue-500/10 border-blue-500/30',
  [LeadStage.Contacted]: 'bg-yellow-500/10 border-yellow-500/30',
  [LeadStage.Booked]: 'bg-purple-500/10 border-purple-500/30',
  [LeadStage.Closed]: 'bg-green-500/10 border-green-500/30',
  [LeadStage.Lost]: 'bg-red-500/10 border-red-500/30',
};

const PLATFORM_ICONS: Record<Platform, string> = {
  [Platform.Twitter]: '🐦',
  [Platform.Instagram]: '📷',
  [Platform.LinkedIn]: '💼',
  [Platform.Facebook]: '📘',
  [Platform.GoogleBusiness]: '📍',
  [Platform.TikTok]: '🎵',
  [Platform.YouTube]: '📺',
  [Platform.Email]: '📧',
};

const SAMPLE_MESSAGES: Message[] = [
  { id: '1', platform: Platform.Email, sender: 'lead', content: 'Hi, I am interested in your services. Can you tell me more?', timestamp: new Date(Date.now() - 86400000).toISOString(), read: true, replied: true, sentiment: 'positive' },
  { id: '2', platform: Platform.Email, sender: 'user', content: 'Thank you for reaching out! I would be happy to share more details about our offerings.', timestamp: new Date(Date.now() - 82800000).toISOString(), read: true, replied: false, sentiment: 'neutral' },
  { id: '3', platform: Platform.Email, sender: 'lead', content: 'That sounds great! What are your availability like next week?', timestamp: new Date(Date.now() - 79200000).toISOString(), read: true, replied: true, sentiment: 'positive' },
];

const ACTIVITY_LOG = [
  { type: 'email', text: 'Sent follow-up email', time: '2 hours ago' },
  { type: 'call', text: 'Scheduled discovery call', time: '1 day ago' },
  { type: 'note', text: 'Interested in premium tier', time: '2 days ago' },
  { type: 'stage', text: 'Moved to Contacted stage', time: '3 days ago' },
];

export default function LeadDetail({ lead, onUpdate, onClose }: LeadDetailProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'conversations' | 'activity'>('overview');
  const [notes, setNotes] = useState(lead.notes);
  const [isEditing, setIsEditing] = useState(false);

  const handleStageChange = (newStage: LeadStage) => {
    onUpdate({ ...lead, stage: newStage });
  };

  const handleSaveNotes = () => {
    onUpdate({ ...lead, notes });
    setIsEditing(false);
  };

  const currentStageIndex = STAGE_ORDER.indexOf(lead.stage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-white/10 bg-slate-900 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold text-white">
              {lead.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{lead.name}</h2>
              <p className="text-slate-400 flex items-center gap-2">
                <span>{PLATFORM_ICONS[lead.platform]}</span>
                <span>{lead.platform}</span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
            <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-2 mb-4">
            {STAGE_ORDER.map((stage, index) => (
              <div key={stage} className="flex items-center flex-1">
                <div className={`h-2 flex-1 rounded-full ${index <= currentStageIndex ? STAGE_COLORS[stage] : 'bg-slate-700'}`} />
                {index < STAGE_ORDER.length - 1 && <div className={`w-2 h-2 rounded-full ${index < currentStageIndex ? STAGE_COLORS[STAGE_ORDER[index + 1]] : 'bg-slate-700'}`} />}
              </div>
            ))}
          </div>
          <div className="flex justify-between">
            {STAGE_ORDER.map((stage) => (
              <button
                key={stage}
                onClick={() => handleStageChange(stage)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  lead.stage === stage
                    ? `${STAGE_COLORS[stage]} text-white`
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {stage}
              </button>
            ))}
          </div>
        </div>

        <div className="flex border-b border-white/10">
          {(['overview', 'conversations', 'activity'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'text-white border-b-2 border-purple-500 bg-white/5'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <h3 className="text-sm font-medium text-slate-400 mb-3">Contact Information</h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span className="text-white">{lead.email || 'No email'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span className="text-white">{lead.phone || 'No phone'}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <h3 className="text-sm font-medium text-slate-400 mb-3">Deal Information</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Value</span>
                      <span className="text-xl font-bold text-green-400">${lead.value.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Source</span>
                      <span className="text-white">{lead.source}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Last Contact</span>
                      <span className="text-white">{formatDate(lead.lastContact)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <h3 className="text-sm font-medium text-slate-400 mb-3">Quick Actions</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <button className="flex flex-col items-center gap-2 p-3 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs">Email</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-3 rounded-lg bg-green-500/20 hover:bg-green-500/30 text-green-400 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span className="text-xs">Call</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-3 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs">Schedule</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-purple-400">✨</span>
                    <h3 className="text-sm font-medium text-white">AI Suggestion</h3>
                  </div>
                  <p className="text-sm text-slate-300 mb-3">
                    Based on this lead's behavior, they are highly engaged. Schedule a discovery call within the next 48 hours to maximize conversion probability.
                  </p>
                  <button className="w-full py-2 rounded-lg bg-purple-500/30 hover:bg-purple-500/50 text-purple-300 text-sm font-medium transition-colors">
                    Apply Suggestion
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-slate-400">Notes</h3>
                    <button
                      onClick={() => isEditing ? handleSaveNotes() : setIsEditing(true)}
                      className="text-xs text-purple-400 hover:text-purple-300"
                    >
                      {isEditing ? 'Save' : 'Edit'}
                    </button>
                  </div>
                  {isEditing ? (
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full h-24 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-white resize-none focus:outline-none focus:border-purple-500"
                    />
                  ) : (
                    <p className="text-sm text-slate-300">{lead.notes || 'No notes yet.'}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'conversations' && (
            <div className="space-y-4">
              {SAMPLE_MESSAGES.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-md rounded-2xl px-4 py-3 ${
                      msg.sender === 'user'
                        ? 'bg-purple-500 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-200 rounded-bl-none'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p className={`text-xs mt-1 ${msg.sender === 'user' ? 'text-purple-200' : 'text-slate-500'}`}>
                      {formatDate(msg.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-3">
              {ACTIVITY_LOG.map((activity, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-white/5">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    activity.type === 'email' ? 'bg-blue-500/20 text-blue-400' :
                    activity.type === 'call' ? 'bg-green-500/20 text-green-400' :
                    activity.type === 'stage' ? 'bg-purple-500/20 text-purple-400' :
                    'bg-slate-500/20 text-slate-400'
                  }`}>
                    {activity.type === 'email' && '✉️'}
                    {activity.type === 'call' && '📞'}
                    {activity.type === 'note' && '📝'}
                    {activity.type === 'stage' && '🔄'}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-white">{activity.text}</p>
                    <p className="text-xs text-slate-500">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}