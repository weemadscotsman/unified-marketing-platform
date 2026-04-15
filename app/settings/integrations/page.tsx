'use client';

import { useState } from 'react';
import { Platform, SocialAccount } from '@/lib/types';

interface PlatformConfig {
  platform: Platform;
  name: string;
  icon: string;
  color: string;
  apiKey: string;
  webhookUrl: string;
  connected: boolean;
  status: 'connected' | 'disconnected' | 'error' | 'testing';
  lastSync?: string;
  rateLimit: number;
  retryCount: number;
  retryDelay: number;
  customHeaders: Record<string, string>;
  proxyUrl: string;
  connectionLogs: Array<{ timestamp: string; event: string; status: 'success' | 'error' | 'info' }>;
}

const PLATFORMS: Platform[] = [
  Platform.Twitter,
  Platform.Facebook,
  Platform.Instagram,
  Platform.LinkedIn,
  Platform.TikTok,
  Platform.GoogleBusiness,
  Platform.Email,
];

const PLATFORM_CONFIG: Record<Platform, { name: string; icon: string; color: string }> = {
  [Platform.Twitter]: { name: 'X (Twitter)', icon: '𝕏', color: 'from-slate-400 to-slate-500' },
  [Platform.Facebook]: { name: 'Meta (Facebook)', icon: '📘', color: 'from-blue-500 to-blue-600' },
  [Platform.Instagram]: { name: 'Instagram', icon: '📷', color: 'from-pink-500 to-purple-500' },
  [Platform.LinkedIn]: { name: 'LinkedIn', icon: '💼', color: 'from-blue-600 to-blue-700' },
  [Platform.TikTok]: { name: 'TikTok', icon: '🎵', color: 'from-pink-400 to-pink-500' },
  [Platform.GoogleBusiness]: { name: 'Google Business', icon: '📍', color: 'from-green-500 to-green-600' },
  [Platform.YouTube]: { name: 'YouTube', icon: '📺', color: 'from-red-500 to-red-600' },
  [Platform.Email]: { name: 'Email (SMTP)', icon: '📧', color: 'from-amber-500 to-amber-600' },
};

const generateLogs = () => [
  { timestamp: new Date(Date.now() - 300000).toISOString(), event: 'Connection established', status: 'success' as const },
  { timestamp: new Date(Date.now() - 600000).toISOString(), event: 'Webhook received: post.published', status: 'info' as const },
  { timestamp: new Date(Date.now() - 900000).toISOString(), event: 'API rate limit hit (80%)', status: 'info' as const },
  { timestamp: new Date(Date.now() - 1200000).toISOString(), event: 'Retry attempt 2/3', status: 'error' as const },
  { timestamp: new Date(Date.now() - 1800000).toISOString(), event: 'Token refreshed successfully', status: 'success' as const },
];

export default function IntegrationsPage() {
  const [expandedPlatform, setExpandedPlatform] = useState<Platform | null>(null);
  const [showAdvanced, setShowAdvanced] = useState<Record<Platform, boolean>>({} as Record<Platform, boolean>);
  const [configs, setConfigs] = useState<Record<Platform, PlatformConfig>>(
    Object.values(Platform).reduce((acc, platform) => ({
      ...acc,
      [platform]: {
        platform,
        ...PLATFORM_CONFIG[platform],
        apiKey: '',
        webhookUrl: '',
        connected: false,
        status: 'disconnected',
        rateLimit: 60,
        retryCount: 3,
        retryDelay: 1000,
        customHeaders: { 'Content-Type': 'application/json' },
        proxyUrl: '',
        connectionLogs: generateLogs(),
      }
    }), {} as Record<Platform, PlatformConfig>)
  );
  const [accounts] = useState<SocialAccount[]>([
    { id: '1', platform: Platform.Twitter, accountName: '@demobusiness', accountId: '123', connected: false },
    { id: '2', platform: Platform.Instagram, accountName: 'demo_business', accountId: '456', connected: false },
    { id: '3', platform: Platform.LinkedIn, accountName: 'Demo Business', accountId: '789', connected: false },
  ]);

  const updateConfig = (platform: Platform, updates: Partial<PlatformConfig>) => {
    setConfigs(prev => ({
      ...prev,
      [platform]: { ...prev[platform], ...updates }
    }));
  };

  const handleTestConnection = async (platform: Platform) => {
    const config = configs[platform];
    if (!config.apiKey) return;

    updateConfig(platform, { status: 'testing' });
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const success = Math.random() > 0.2;
    const newLog = {
      timestamp: new Date().toISOString(),
      event: success ? 'Test connection successful' : 'Connection failed - invalid credentials',
      status: success ? 'success' as const : 'error' as const,
    };
    
    updateConfig(platform, {
      status: success ? 'connected' : 'error',
      connected: success,
      connectionLogs: [newLog, ...config.connectionLogs].slice(0, 20)
    });
  };

  const handleDisconnect = (platform: Platform) => {
    updateConfig(platform, { connected: false, status: 'disconnected' });
  };

  const handleReconnectAll = async () => {
    for (const platform of PLATFORMS) {
      if (configs[platform].apiKey && !configs[platform].connected) {
        await handleTestConnection(platform);
      }
    }
  };

  const handleDisconnectAll = () => {
    PLATFORMS.forEach(platform => {
      updateConfig(platform, { connected: false, status: 'disconnected' });
    });
  };

  const toggleAdvanced = (platform: Platform) => {
    setShowAdvanced(prev => ({ ...prev, [platform]: !prev[platform] }));
  };

  const getStatusBadge = (status: PlatformConfig['status'], connected: boolean) => {
    if (connected || status === 'connected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Connected
        </span>
      );
    }
    if (status === 'testing') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
          <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Testing
        </span>
      );
    }
    if (status === 'error') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
          <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
          Error
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-500/20 text-slate-400 border border-slate-500/30">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Disconnected
      </span>
    );
  };

  return (
    <div className="min-h-screen p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Integrations</h1>
          <p className="mt-1.5 text-slate-400">Connect and manage your social platforms and services</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDisconnectAll}
            className="px-4 py-2 rounded-lg border border-red-500/30 text-red-400 text-sm font-medium hover:bg-red-500/10 transition-all duration-200"
          >
            Disconnect All
          </button>
          <button
            onClick={handleReconnectAll}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-medium hover:from-purple-600 hover:to-pink-600 transition-all duration-200 shadow-lg shadow-purple-500/20"
          >
            Reconnect All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {PLATFORMS.map((platform) => {
            const config = configs[platform];
            const isExpanded = expandedPlatform === platform;
            const hasAdvanced = showAdvanced[platform];

            return (
              <div
                key={platform}
                className={`rounded-2xl border border-white/10 bg-slate-800/60 backdrop-blur-sm transition-all duration-300 overflow-hidden ${
                  isExpanded ? 'shadow-xl shadow-purple-500/5 border-purple-500/30' : ''
                }`}
              >
                <button
                  onClick={() => setExpandedPlatform(isExpanded ? null : platform)}
                  className="w-full p-5 flex items-center justify-between hover:bg-white/5 transition-colors duration-200"
                >
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${config.color} flex items-center justify-center text-xl shadow-lg`}>
                      {config.icon}
                    </div>
                    <div className="text-left">
                      <h3 className="text-white font-semibold">{config.name}</h3>
                      <p className="text-sm text-slate-400 mt-0.5">Platform integration</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {getStatusBadge(config.status, config.connected)}
                    <svg
                      className={`h-5 w-5 text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                <div className={`transition-all duration-300 ease-out ${isExpanded ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                  <div className="p-5 pt-0 space-y-5">
                    <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                          <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                          </svg>
                          API Key
                        </label>
                        <input
                          type="password"
                          value={config.apiKey}
                          onChange={(e) => updateConfig(platform, { apiKey: e.target.value })}
                          placeholder="Enter API key..."
                          className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none transition-all duration-200"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                          <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                          </svg>
                          Webhook URL
                        </label>
                        <input
                          type="url"
                          value={config.webhookUrl}
                          onChange={(e) => updateConfig(platform, { webhookUrl: e.target.value })}
                          placeholder="https://..."
                          className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none transition-all duration-200"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleTestConnection(platform)}
                        disabled={!config.apiKey || config.status === 'testing'}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-300 font-medium hover:from-purple-500/30 hover:to-pink-500/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        Test Connection
                      </button>
                      {config.connected && (
                        <button
                          onClick={() => handleDisconnect(platform)}
                          className="px-4 py-2.5 rounded-lg border border-red-500/30 text-red-400 font-medium hover:bg-red-500/10 transition-all duration-200"
                        >
                          Disconnect
                        </button>
                      )}
                    </div>

                    <div>
                      <button
                        onClick={() => toggleAdvanced(platform)}
                        className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors duration-200"
                      >
                        <svg className={`h-4 w-4 transition-transform duration-200 ${hasAdvanced ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        Advanced Options
                      </button>

                      <div className={`mt-4 space-y-4 transition-all duration-300 ${hasAdvanced ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                            <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                            </svg>
                            Rate Limits & Retries
                          </h4>
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-xs text-slate-400">Rate Limit (req/min)</label>
                              <input
                                type="number"
                                value={config.rateLimit}
                                onChange={(e) => updateConfig(platform, { rateLimit: parseInt(e.target.value) || 60 })}
                                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs text-slate-400">Max Retries</label>
                              <input
                                type="number"
                                value={config.retryCount}
                                onChange={(e) => updateConfig(platform, { retryCount: parseInt(e.target.value) || 3 })}
                                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs text-slate-400">Retry Delay (ms)</label>
                              <input
                                type="number"
                                value={config.retryDelay}
                                onChange={(e) => updateConfig(platform, { retryDelay: parseInt(e.target.value) || 1000 })}
                                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                            <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
                            </svg>
                            Proxy Settings
                          </h4>
                          <input
                            type="url"
                            value={config.proxyUrl}
                            onChange={(e) => updateConfig(platform, { proxyUrl: e.target.value })}
                            placeholder="socks5://proxy.example.com:1080"
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:border-purple-500 focus:outline-none"
                          />
                        </div>

                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                            <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                            Custom Headers
                          </h4>
                          {Object.entries(config.customHeaders).map(([key, value], index) => (
                            <div key={key} className="flex gap-2">
                              <input
                                value={key}
                                disabled
                                className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-slate-400 text-sm"
                              />
                              <input
                                value={value}
                                onChange={(e) => {
                                  const newHeaders = { ...config.customHeaders };
                                  newHeaders[key] = e.target.value;
                                  updateConfig(platform, { customHeaders: newHeaders });
                                }}
                                className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {config.connected && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                            <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Connection History
                          </h4>
                          <span className="text-xs text-slate-500">{config.connectionLogs.length} events</span>
                        </div>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 custom-scrollbar">
                          {config.connectionLogs.map((log, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 text-sm hover:bg-white/10 transition-colors duration-150"
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${
                                log.status === 'success' ? 'bg-emerald-400' :
                                log.status === 'error' ? 'bg-red-400' : 'bg-blue-400'
                              }`} />
                              <span className="text-slate-300 flex-1">{log.event}</span>
                              <span className="text-slate-500 text-xs font-mono">
                                {new Date(log.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Connected Accounts
            </h3>
            <div className="space-y-3">
              {Object.values(configs)
                .filter(c => c.connected)
                .map(config => (
                  <div key={config.platform} className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                    <div className={`h-8 w-8 rounded-lg bg-gradient-to-br ${config.color} flex items-center justify-center text-sm`}>
                      {config.icon}
                    </div>
                    <span className="text-white text-sm font-medium">{config.name}</span>
                    <span className="ml-auto h-2 w-2 rounded-full bg-emerald-400" />
                  </div>
                ))}
              {Object.values(configs).filter(c => c.connected).length === 0 && (
                <p className="text-slate-500 text-sm text-center py-4">No platforms connected yet</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <svg className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Quick Alerts
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <span className="text-amber-400 text-sm">Meta API rate limit at 80%</span>
              </div>
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <span className="text-blue-400 text-sm">LinkedIn webhook needs verification</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4">Social Accounts</h3>
            <div className="space-y-2">
              {accounts.map(account => (
                <div key={account.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                  <span className="text-lg">
                    {PLATFORM_CONFIG[account.platform]?.icon || '📝'}
                  </span>
                  <div className="flex-1">
                    <p className="text-white text-sm">{account.accountName}</p>
                    <p className="text-slate-500 text-xs">{account.platform}</p>
                  </div>
                  <span className={`text-xs ${account.connected ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {account.connected ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
