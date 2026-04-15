'use client';

import { useState, useEffect } from 'react';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, updateDoc, doc, orderBy } from 'firebase/firestore';
import { Message, Platform } from '@/lib/types';
import { AutopilotService } from '@/services/autopilot-mode';
import { UniversalAIService } from '@/lib/ai/universal';
import { BusinessProfile } from '@/lib/types';

type SentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';
type PlatformFilter = Platform | 'all';

const platformIcons: Record<Platform, string> = {
  [Platform.Twitter]: '🐦',
  [Platform.Instagram]: '📷',
  [Platform.LinkedIn]: '💼',
  [Platform.Facebook]: '📘',
  [Platform.GoogleBusiness]: '📍',
  [Platform.TikTok]: '🎵',
  [Platform.YouTube]: '📺',
  [Platform.Email]: '📧'
};

const sentimentColors = {
  positive: 'bg-green-500/20 text-green-400 border-green-500/30',
  neutral: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  negative: 'bg-red-500/20 text-red-400 border-red-500/30'
};

const sentimentDots = {
  positive: 'bg-green-400',
  neutral: 'bg-slate-400',
  negative: 'bg-red-400'
};

export default function InboxPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>('all');
  const [replyText, setReplyText] = useState('');
  const [replySuggestions, setReplySuggestions] = useState<string[]>([]);
  const [generatingSuggestions, setGeneratingSuggestions] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);

  useEffect(() => {
    async function fetchMessages() {
      if (!auth.currentUser) return;

      const uid = auth.currentUser.uid;
      const snapshot = await getDocs(
        query(
          collection(db, 'messages'),
          where('uid', '==', uid),
          orderBy('timestamp', 'desc')
        )
      );

      setMessages(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Message)));
      setLoading(false);
    }

    async function fetchProfile() {
      if (!auth.currentUser) return;
      
      const profileSnapshot = await getDocs(
        query(collection(db, 'profiles'), where('uid', '==', auth.currentUser!.uid))
      );
      
      if (!profileSnapshot.empty) {
        setProfile({ id: profileSnapshot.docs[0].id, ...profileSnapshot.docs[0].data() } as BusinessProfile);
      }
    }

    fetchMessages();
    fetchProfile();
  }, []);

  useEffect(() => {
    if (selectedMessage && profile) {
      generateReplySuggestions(selectedMessage);
    }
  }, [selectedMessage, profile]);

  const generateReplySuggestions = async (message: Message) => {
    if (!profile) return;
    
    setGeneratingSuggestions(true);
    try {
      const suggestions = await Promise.all([
        UniversalAIService.generateReply(message, profile),
        UniversalAIService.generateReply({ ...message, content: message.content + " (Make it more enthusiastic)" } as Message, profile),
        UniversalAIService.generateReply({ ...message, content: message.content + " (Make it more professional)" } as Message, profile)
      ]);
      setReplySuggestions(suggestions);
    } catch (error) {
      console.error('Failed to generate suggestions:', error);
      setReplySuggestions(['Thank you for reaching out!', 'Thanks for your message!', 'Got it, will follow up shortly.']);
    }
    setGeneratingSuggestions(false);
  };

  const filteredMessages = messages.filter(msg => {
    if (platformFilter !== 'all' && msg.platform !== platformFilter) return false;
    if (sentimentFilter !== 'all' && msg.sentiment !== sentimentFilter) return false;
    return true;
  });

  const handleMarkAsRead = async (messageId: string) => {
    await updateDoc(doc(db, 'messages', messageId), { read: true });
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, read: true } : m));
    if (selectedMessage?.id === messageId) {
      setSelectedMessage(prev => prev ? { ...prev, read: true } : null);
    }
  };

  const handleMarkAsReplied = async (messageId: string) => {
    await AutopilotService.markMessageReplied(messageId);
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, replied: true, read: true } : m));
    if (selectedMessage?.id === messageId) {
      setSelectedMessage(prev => prev ? { ...prev, replied: true, read: true } : null);
    }
  };

  const handleSendReply = async () => {
    if (!selectedMessage || !replyText.trim() || !profile) return;

    setSendingReply(true);
    try {
      await AutopilotService.triggerAutoReply(selectedMessage, replyText, profile);
      await handleMarkAsReplied(selectedMessage.id);
      setReplyText('');
    } catch (error) {
      console.error('Failed to send reply:', error);
    }
    setSendingReply(false);
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const unreadCount = messages.filter(m => !m.read).length;
  const repliedCount = messages.filter(m => m.replied).length;

  return (
    <div className="flex h-[calc(100vh-120px)] gap-6">
      <div className="w-96 flex flex-col bg-slate-800/50 rounded-2xl border border-white/10 backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-bold text-white">Inbox</h1>
          <p className="mt-1 text-sm text-slate-400">{unreadCount} unread · {repliedCount} replied</p>
        </div>

        <div className="p-4 border-b border-white/10 space-y-3">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as PlatformFilter)}
            className="w-full rounded-lg bg-slate-700/50 border border-white/10 text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Platforms</option>
            {Object.values(Platform).map(p => (
              <option key={p} value={p}>{platformIcons[p]} {p}</option>
            ))}
          </select>

          <div className="flex gap-2">
            {(['all', 'positive', 'neutral', 'negative'] as SentimentFilter[]).map(s => (
              <button
                key={s}
                onClick={() => setSentimentFilter(s)}
                className={`flex-1 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                  sentimentFilter === s
                    ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-slate-400">Loading messages...</div>
          ) : filteredMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <span className="text-4xl mb-3">📭</span>
              <p>No messages found</p>
            </div>
          ) : (
            <div className="p-2 space-y-2">
              {filteredMessages.map(message => (
                <button
                  key={message.id}
                  onClick={() => {
                    setSelectedMessage(message);
                    if (!message.read) handleMarkAsRead(message.id);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selectedMessage?.id === message.id
                      ? 'bg-purple-500/20 border-purple-500/30'
                      : message.read
                        ? 'bg-white/5 border-white/10 hover:bg-white/10'
                        : 'bg-white/10 border-white/20 hover:bg-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{platformIcons[message.platform]}</span>
                      <div className={`w-2 h-2 rounded-full ${sentimentDots[message.sentiment]}`} />
                    </div>
                    {!message.read && (
                      <span className="w-2 h-2 rounded-full bg-purple-400" />
                    )}
                  </div>
                  <p className="mt-2 font-medium text-white truncate">{message.sender}</p>
                  <p className="mt-1 text-sm text-slate-400 truncate">{message.content}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className={`px-2 py-0.5 text-xs rounded-full border ${sentimentColors[message.sentiment]}`}>
                      {message.sentiment}
                    </span>
                    <span className="text-xs text-slate-500">{formatTimestamp(message.timestamp)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 bg-slate-800/50 rounded-2xl border border-white/10 backdrop-blur-sm flex flex-col">
        {selectedMessage ? (
          <>
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center gap-4">
                <span className="text-3xl">{platformIcons[selectedMessage.platform]}</span>
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedMessage.sender}</h2>
                  <p className="text-sm text-slate-400">{selectedMessage.platform} · {formatTimestamp(selectedMessage.timestamp)}</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span className={`px-3 py-1 text-sm rounded-full border ${sentimentColors[selectedMessage.sentiment]}`}>
                    {selectedMessage.sentiment}
                  </span>
                  {selectedMessage.replied && (
                    <span className="px-3 py-1 text-sm rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                      ✓ Replied
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white whitespace-pre-wrap">{selectedMessage.content}</p>
              </div>

              <div className="mt-6">
                <h3 className="text-sm font-medium text-slate-400 mb-3">AI Reply Suggestions</h3>
                {generatingSuggestions ? (
                  <div className="flex items-center gap-2 text-slate-400">
                    <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                    Generating suggestions...
                  </div>
                ) : (
                  <div className="space-y-2">
                    {replySuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        onClick={() => setReplyText(suggestion)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          replyText === suggestion
                            ? 'bg-purple-500/20 border-purple-500/30 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-white/10">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply..."
                  className="flex-1 rounded-lg bg-slate-700/50 border border-white/10 text-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  disabled={sendingReply}
                />
                <button
                  onClick={handleSendReply}
                  disabled={!replyText.trim() || sendingReply}
                  className="px-6 py-3 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendingReply ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <span className="text-6xl mb-4">💬</span>
            <p className="text-lg">Select a message to view details</p>
            <p className="text-sm mt-1">Click on a message from the list</p>
          </div>
        )}
      </div>
    </div>
  );
}
