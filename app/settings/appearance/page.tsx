'use client';

import { useState } from 'react';
import { ThemeColor } from '@/lib/types';

const THEME_COLORS: { value: ThemeColor; label: string; gradient: string; hex: string }[] = [
  { value: 'indigo', label: 'Indigo', gradient: 'from-indigo-500 to-indigo-600', hex: '#6366f1' },
  { value: 'emerald', label: 'Emerald', gradient: 'from-emerald-500 to-emerald-600', hex: '#10b981' },
  { value: 'rose', label: 'Rose', gradient: 'from-rose-500 to-rose-600', hex: '#f43f5e' },
  { value: 'amber', label: 'Amber', gradient: 'from-amber-500 to-amber-600', hex: '#f59e0b' },
  { value: 'violet', label: 'Violet', gradient: 'from-violet-500 to-violet-600', hex: '#8b5cf6' },
  { value: 'blue', label: 'Blue', gradient: 'from-blue-500 to-blue-600', hex: '#3b82f6' },
];

export default function AppearancePage() {
  const [themeColor, setThemeColor] = useState<ThemeColor>('indigo');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [spacingMode, setSpacingMode] = useState<'dense' | 'comfortable'>('comfortable');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="min-h-screen p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Appearance</h1>
        <p className="mt-2 text-slate-400">Customize the look and feel of your workspace</p>
      </div>

      <div className="max-w-3xl space-y-6">
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Theme Color</h2>
          <p className="text-sm text-slate-400 mb-4">
            Choose your preferred accent color for buttons, highlights, and interactive elements.
          </p>
          <div className="grid grid-cols-3 gap-4">
            {THEME_COLORS.map(color => (
              <button
                key={color.value}
                onClick={() => setThemeColor(color.value)}
                className={`flex flex-col items-center gap-3 rounded-xl border p-4 transition-all ${
                  themeColor === color.value
                    ? 'border-purple-500 bg-white/10 scale-105'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 hover:scale-102'
                }`}
              >
                <div className={`h-12 w-12 rounded-full bg-gradient-to-br ${color.gradient} shadow-lg`} />
                <span className="font-medium text-white">{color.label}</span>
                <span className="text-xs text-slate-400 font-mono">{color.hex}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Sidebar</h2>
          <p className="text-sm text-slate-400 mb-4">
            Control the visibility and width of the navigation sidebar.
          </p>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4">
            <div>
              <p className="font-medium text-white">Collapsed Sidebar</p>
              <p className="text-sm text-slate-400">Show only icons in the sidebar</p>
            </div>
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                sidebarCollapsed ? 'bg-purple-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                  sidebarCollapsed ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Spacing</h2>
          <p className="text-sm text-slate-400 mb-4">
            Adjust the density of content spacing throughout the interface.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setSpacingMode('dense')}
              className={`rounded-xl border p-4 text-left transition-all ${
                spacingMode === 'dense'
                  ? 'border-purple-500 bg-white/10'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="flex gap-1">
                  <div className="h-4 w-4 rounded bg-slate-500" />
                  <div className="h-4 w-4 rounded bg-slate-500" />
                  <div className="h-4 w-4 rounded bg-slate-500" />
                </div>
              </div>
              <p className="font-medium text-white">Dense</p>
              <p className="text-xs text-slate-400">More content visible</p>
            </button>
            <button
              onClick={() => setSpacingMode('comfortable')}
              className={`rounded-xl border p-4 text-left transition-all ${
                spacingMode === 'comfortable'
                  ? 'border-purple-500 bg-white/10'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <div className="flex flex-col gap-1 mb-2">
                <div className="flex gap-1">
                  <div className="h-6 w-6 rounded bg-slate-500" />
                  <div className="h-6 w-6 rounded bg-slate-500" />
                </div>
                <div className="flex gap-1">
                  <div className="h-6 w-6 rounded bg-slate-500" />
                  <div className="h-6 w-6 rounded bg-slate-500" />
                </div>
              </div>
              <p className="font-medium text-white">Comfortable</p>
              <p className="text-xs text-slate-400">More breathing room</p>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Preview</h2>
          <div className="rounded-xl border border-white/10 bg-white/5 p-6">
            <div className="flex items-center gap-4 mb-4">
              <button
                className={`h-10 w-10 rounded-lg bg-gradient-to-br ${THEME_COLORS.find(c => c.value === themeColor)?.gradient} flex items-center justify-center text-white font-bold`}
              >
                A
              </button>
              <div className="flex-1">
                <div className="h-3 w-32 rounded bg-white/20 mb-2" />
                <div className="h-2 w-48 rounded bg-white/10" />
              </div>
              <div className={`h-8 w-20 rounded-lg bg-gradient-to-r ${THEME_COLORS.find(c => c.value === themeColor)?.gradient}`} />
            </div>
            <div className={`flex ${spacingMode === 'dense' ? 'gap-2' : 'gap-4'} mb-3`}>
              <div className={`rounded-lg bg-white/5 p-${spacingMode === 'dense' ? '2' : '3'} flex-1`}>
                <div className="h-2 w-16 rounded bg-white/20 mb-1" />
                <div className="h-1 w-24 rounded bg-white/10" />
              </div>
              <div className={`rounded-lg bg-white/5 p-${spacingMode === 'dense' ? '2' : '3'} flex-1`}>
                <div className="h-2 w-20 rounded bg-white/20 mb-1" />
                <div className="h-1 w-16 rounded bg-white/10" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-8 rounded bg-white/10" />
              <div className="h-8 w-8 rounded bg-white/10" />
              <div className="h-8 w-8 rounded bg-white/10" />
            </div>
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
              'Save Appearance'
            )}
          </button>
          {saved && (
            <span className="text-green-400 font-medium">Settings saved!</span>
          )}
        </div>
      </div>
    </div>
  );
}
