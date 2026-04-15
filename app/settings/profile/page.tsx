'use client';

import { useState } from 'react';
import { ThemeColor, AIProvider } from '@/lib/types';

const THEME_COLORS: { value: ThemeColor; label: string; gradient: string }[] = [
  { value: 'indigo', label: 'Indigo', gradient: 'from-indigo-500 to-indigo-600' },
  { value: 'emerald', label: 'Emerald', gradient: 'from-emerald-500 to-emerald-600' },
  { value: 'rose', label: 'Rose', gradient: 'from-rose-500 to-rose-600' },
  { value: 'amber', label: 'Amber', gradient: 'from-amber-500 to-amber-600' },
  { value: 'violet', label: 'Violet', gradient: 'from-violet-500 to-violet-600' },
  { value: 'blue', label: 'Blue', gradient: 'from-blue-500 to-blue-600' },
];

export default function ProfilePage() {
  const [displayName, setDisplayName] = useState('Demo User');
  const [email] = useState('demo@unifiedplatform.io');
  const [businessName, setBusinessName] = useState('Demo Business');
  const [businessWebsite, setBusinessWebsite] = useState('https://demobusiness.com');
  const [businessIndustry, setBusinessIndustry] = useState('Technology');
  const [theme, setTheme] = useState<ThemeColor>('indigo');
  const [notifications, setNotifications] = useState({
    highPriority: true,
    rejectedPosts: true,
    campaignLaunch: false,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Profile Settings</h1>
        <p className="mt-2 text-slate-400">Manage your account and preferences</p>
      </div>

      <div className="max-w-3xl space-y-6">
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">User Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                readOnly
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-slate-500 cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-slate-500">Email is managed by Firebase authentication</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Business Profile</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Business Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Website
              </label>
              <input
                type="url"
                value={businessWebsite}
                onChange={(e) => setBusinessWebsite(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Industry
              </label>
              <input
                type="text"
                value={businessIndustry}
                onChange={(e) => setBusinessIndustry(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Theme Color</h2>
          <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
            {THEME_COLORS.map(color => (
              <button
                key={color.value}
                onClick={() => setTheme(color.value)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                  theme === color.value
                    ? 'border-purple-500 bg-white/10'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${color.gradient}`} />
                <span className="text-xs text-slate-300">{color.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Notification Preferences</h2>
          <div className="space-y-3">
            {[
              { key: 'highPriority', label: 'High Priority Alerts', description: 'Get notified about urgent matters' },
              { key: 'rejectedPosts', label: 'Rejected Posts', description: 'When your content is rejected' },
              { key: 'campaignLaunch', label: 'Campaign Launch', description: 'When new campaigns go live' },
            ].map(item => (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <div>
                  <p className="font-medium text-white">{item.label}</p>
                  <p className="text-sm text-slate-400">{item.description}</p>
                </div>
                <button
                  onClick={() => toggleNotification(item.key as keyof typeof notifications)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    notifications[item.key as keyof typeof notifications]
                      ? 'bg-purple-500'
                      : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                      notifications[item.key as keyof typeof notifications]
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 py-3 font-semibold text-white transition-all hover:from-purple-600 hover:to-pink-600 disabled:opacity-50"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </span>
            ) : (
              'Save Changes'
            )}
          </button>
          {saved && (
            <span className="text-green-400 font-medium">Changes saved!</span>
          )}
        </div>
      </div>
    </div>
  );
}
