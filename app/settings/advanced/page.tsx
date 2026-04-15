'use client';

import { useState } from 'react';
import { Platform } from '@/lib/types';

interface RateLimitConfig {
  platform: Platform;
  requestsPerMinute: number;
  burstLimit: number;
  concurrentConnections: number;
}

interface RetryPolicy {
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  backoffType: 'exponential' | 'linear' | 'fixed';
}

interface ProxyConfig {
  enabled: boolean;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: number;
  username: string;
  password: string;
}

interface CacheSettings {
  enabled: boolean;
  ttl: number;
  maxEntries: number;
  evictionPolicy: 'lru' | 'fifo' | 'lfu';
}

interface WebhookSettings {
  verifySignatures: boolean;
  signatureHeader: string;
  toleranceSeconds: number;
  secretKey: string;
}

interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'experimental' | 'beta' | 'stable';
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

const PLATFORM_LABELS: Record<Platform, string> = {
  [Platform.Twitter]: 'X (Twitter)',
  [Platform.Facebook]: 'Meta (Facebook)',
  [Platform.Instagram]: 'Instagram',
  [Platform.LinkedIn]: 'LinkedIn',
  [Platform.TikTok]: 'TikTok',
  [Platform.YouTube]: 'YouTube',
  [Platform.GoogleBusiness]: 'Google Business',
  [Platform.Email]: 'Email',
};

const BACKOFF_TYPES = ['exponential', 'linear', 'fixed'] as const;
const EVICTION_POLICIES = ['lru', 'fifo', 'lfu'] as const;

export default function AdvancedSettingsPage() {
  const [debugMode, setDebugMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [rateLimits, setRateLimits] = useState<Record<Platform, RateLimitConfig>>(
    PLATFORMS.reduce((acc, platform) => ({
      ...acc,
      [platform]: {
        platform,
        requestsPerMinute: 60,
        burstLimit: 10,
        concurrentConnections: 5,
      }
    }), {} as Record<Platform, RateLimitConfig>)
  );

  const [retryPolicy, setRetryPolicy] = useState<RetryPolicy>({
    maxRetries: 3,
    initialDelay: 1000,
    maxDelay: 30000,
    backoffMultiplier: 2,
    backoffType: 'exponential',
  });

  const [proxyConfig, setProxyConfig] = useState<ProxyConfig>({
    enabled: false,
    protocol: 'http',
    host: '',
    port: 8080,
    username: '',
    password: '',
  });

  const [cacheSettings, setCacheSettings] = useState<CacheSettings>({
    enabled: true,
    ttl: 3600,
    maxEntries: 1000,
    evictionPolicy: 'lru',
  });

  const [webhookSettings, setWebhookSettings] = useState<WebhookSettings>({
    verifySignatures: true,
    signatureHeader: 'X-Webhook-Signature',
    toleranceSeconds: 300,
    secretKey: '',
  });

  const [customHeaders, setCustomHeaders] = useState<Array<{ key: string; value: string; enabled: boolean }>>([
    { key: 'X-App-Version', value: '1.0.0', enabled: true },
    { key: 'X-Request-ID', value: '{{request_id}}', enabled: true },
    { key: 'X-Custom-Header', value: '', enabled: false },
  ]);

  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([
    { id: 'auto_hashtag', name: 'Auto Hashtag Generation', description: 'Automatically suggest hashtags based on content', enabled: false, category: 'experimental' },
    { id: 'sentiment_analysis', name: 'Sentiment Analysis', description: 'Analyze post sentiment before publishing', enabled: true, category: 'stable' },
    { id: 'cross_post', name: 'Smart Cross-Posting', description: 'Intelligently adapt content for different platforms', enabled: true, category: 'beta' },
    { id: 'image_ocr', name: 'Image OCR', description: 'Extract text from images for alt-text generation', enabled: false, category: 'experimental' },
    { id: 'video_clips', name: 'Auto Video Clips', description: 'Automatically create short clips from long videos', enabled: false, category: 'experimental' },
    { id: 'ai_calendar', name: 'AI Content Calendar', description: 'AI-powered content scheduling suggestions', enabled: false, category: 'beta' },
  ]);

  const [expandedSection, setExpandedSection] = useState<string | null>('rate-limits');

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const updateRateLimit = (platform: Platform, updates: Partial<RateLimitConfig>) => {
    setRateLimits(prev => ({
      ...prev,
      [platform]: { ...prev[platform], ...updates }
    }));
  };

  const toggleHeader = (index: number) => {
    setCustomHeaders(prev => prev.map((h, i) => i === index ? { ...h, enabled: !h.enabled } : h));
  };

  const updateHeader = (index: number, field: 'key' | 'value', value: string) => {
    setCustomHeaders(prev => prev.map((h, i) => i === index ? { ...h, [field]: value } : h));
  };

  const addHeader = () => {
    setCustomHeaders(prev => [...prev, { key: '', value: '', enabled: true }]);
  };

  const removeHeader = (index: number) => {
    setCustomHeaders(prev => prev.filter((_, i) => i !== index));
  };

  const toggleFeatureFlag = (id: string) => {
    setFeatureFlags(prev => prev.map(f => f.id === id ? { ...f, enabled: !f.enabled } : f));
  };

  const renderSection = (
    id: string,
    title: string,
    icon: React.ReactNode,
    children: React.ReactNode
  ) => {
    const isExpanded = expandedSection === id;
    return (
      <div className={`rounded-2xl border border-white/10 bg-slate-800/60 backdrop-blur-sm overflow-hidden transition-all duration-300 ${isExpanded ? 'shadow-lg shadow-purple-500/5' : ''}`}>
        <button
          onClick={() => toggleSection(id)}
          className="w-full p-5 flex items-center justify-between hover:bg-white/5 transition-colors duration-200"
        >
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              {icon}
            </div>
            <h3 className="text-white font-semibold">{title}</h3>
          </div>
          <svg
            className={`h-5 w-5 text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div className={`transition-all duration-300 ease-out ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
          <div className="p-5 pt-0 space-y-6">
            <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            {children}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Advanced Settings</h1>
          <p className="mt-1.5 text-slate-400">Deep configuration options and system settings</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-800/60 border border-white/10">
            <span className="text-sm text-slate-400">Debug Mode</span>
            <button
              onClick={() => setDebugMode(!debugMode)}
              className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                debugMode ? 'bg-purple-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  debugMode ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {debugMode && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3">
          <svg className="h-5 w-5 text-amber-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-amber-300 text-sm">Debug mode is enabled. Sensitive information may be visible in logs.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {renderSection(
            'rate-limits',
            'Rate Limiting',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>,
            <>
              <p className="text-sm text-slate-400">Configure rate limits per platform to avoid API throttling.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PLATFORMS.map(platform => (
                  <div key={platform} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-medium text-sm">{PLATFORM_LABELS[platform]}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        rateLimits[platform].requestsPerMinute > 50 ? 'bg-emerald-500/20 text-emerald-400' :
                        rateLimits[platform].requestsPerMinute > 20 ? 'bg-amber-500/20 text-amber-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {rateLimits[platform].requestsPerMinute} req/min
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-400 w-20">Requests</label>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={rateLimits[platform].requestsPerMinute}
                          onChange={(e) => updateRateLimit(platform, { requestsPerMinute: parseInt(e.target.value) })}
                          className="flex-1 h-1.5 rounded-full appearance-none bg-slate-700 cursor-pointer accent-purple-500"
                        />
                        <span className="text-xs text-slate-400 w-8">{rateLimits[platform].requestsPerMinute}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-400 w-20">Burst</label>
                        <input
                          type="range"
                          min="1"
                          max="20"
                          value={rateLimits[platform].burstLimit}
                          onChange={(e) => updateRateLimit(platform, { burstLimit: parseInt(e.target.value) })}
                          className="flex-1 h-1.5 rounded-full appearance-none bg-slate-700 cursor-pointer accent-purple-500"
                        />
                        <span className="text-xs text-slate-400 w-8">{rateLimits[platform].burstLimit}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-400 w-20">Concurrent</label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={rateLimits[platform].concurrentConnections}
                          onChange={(e) => updateRateLimit(platform, { concurrentConnections: parseInt(e.target.value) })}
                          className="flex-1 h-1.5 rounded-full appearance-none bg-slate-700 cursor-pointer accent-purple-500"
                        />
                        <span className="text-xs text-slate-400 w-8">{rateLimits[platform].concurrentConnections}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {renderSection(
            'retry-policies',
            'Retry Policies',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>,
            <>
              <p className="text-sm text-slate-400">Configure how failed requests are retried with backoff strategies.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Maximum Retries</label>
                    <input
                      type="number"
                      value={retryPolicy.maxRetries}
                      onChange={(e) => setRetryPolicy(prev => ({ ...prev, maxRetries: parseInt(e.target.value) || 3 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Initial Delay (ms)</label>
                    <input
                      type="number"
                      value={retryPolicy.initialDelay}
                      onChange={(e) => setRetryPolicy(prev => ({ ...prev, initialDelay: parseInt(e.target.value) || 1000 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Maximum Delay (ms)</label>
                    <input
                      type="number"
                      value={retryPolicy.maxDelay}
                      onChange={(e) => setRetryPolicy(prev => ({ ...prev, maxDelay: parseInt(e.target.value) || 30000 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Backoff Type</label>
                    <div className="grid grid-cols-3 gap-2">
                      {BACKOFF_TYPES.map(type => (
                        <button
                          key={type}
                          onClick={() => setRetryPolicy(prev => ({ ...prev, backoffType: type }))}
                          className={`px-3 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                            retryPolicy.backoffType === type
                              ? 'bg-purple-500/20 border border-purple-500/30 text-purple-300'
                              : 'bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Backoff Multiplier</label>
                    <input
                      type="number"
                      step="0.1"
                      value={retryPolicy.backoffMultiplier}
                      onChange={(e) => setRetryPolicy(prev => ({ ...prev, backoffMultiplier: parseFloat(e.target.value) || 2 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-slate-400 mb-2">Delay Sequence</p>
                    <div className="flex flex-wrap gap-2">
                      {[0, 1, 2].map(i => {
                        const delay = Math.min(
                          retryPolicy.initialDelay * Math.pow(retryPolicy.backoffMultiplier, i),
                          retryPolicy.maxDelay
                        );
                        return (
                          <span key={i} className="px-2 py-1 rounded bg-purple-500/20 text-purple-300 text-xs font-mono">
                            {delay}ms
                          </span>
                        );
                      })}
                      <span className="px-2 py-1 rounded bg-slate-500/20 text-slate-400 text-xs">...</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {renderSection(
            'proxy',
            'Proxy Configuration',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
            </svg>,
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Route API requests through a proxy server.</p>
                <button
                  onClick={() => setProxyConfig(prev => ({ ...prev, enabled: !prev.enabled }))}
                  className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                    proxyConfig.enabled ? 'bg-purple-500' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      proxyConfig.enabled ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              {proxyConfig.enabled && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Protocol</label>
                    <select
                      value={proxyConfig.protocol}
                      onChange={(e) => setProxyConfig(prev => ({ ...prev, protocol: e.target.value as ProxyConfig['protocol'] }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    >
                      <option value="http">HTTP</option>
                      <option value="https">HTTPS</option>
                      <option value="socks5">SOCKS5</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Host</label>
                    <input
                      type="text"
                      value={proxyConfig.host}
                      onChange={(e) => setProxyConfig(prev => ({ ...prev, host: e.target.value }))}
                      placeholder="proxy.example.com"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Port</label>
                    <input
                      type="number"
                      value={proxyConfig.port}
                      onChange={(e) => setProxyConfig(prev => ({ ...prev, port: parseInt(e.target.value) || 8080 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Username (optional)</label>
                    <input
                      type="text"
                      value={proxyConfig.username}
                      onChange={(e) => setProxyConfig(prev => ({ ...prev, username: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Password (optional)</label>
                    <input
                      type="password"
                      value={proxyConfig.password}
                      onChange={(e) => setProxyConfig(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {renderSection(
            'custom-headers',
            'Custom Headers',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>,
            <>
              <p className="text-sm text-slate-400">Add custom headers to all API requests.</p>
              <div className="space-y-2">
                {customHeaders.map((header, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                    <button
                      onClick={() => toggleHeader(index)}
                      className={`h-5 w-5 rounded border flex items-center justify-center transition-colors ${
                        header.enabled ? 'bg-purple-500 border-purple-500' : 'border-slate-500'
                      }`}
                    >
                      {header.enabled && (
                        <svg className="h-3 w-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                    <input
                      type="text"
                      value={header.key}
                      onChange={(e) => updateHeader(index, 'key', e.target.value)}
                      placeholder="Header-Name"
                      className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={header.value}
                      onChange={(e) => updateHeader(index, 'value', e.target.value)}
                      placeholder="Value or {{variable}}"
                      className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      onClick={() => removeHeader(index)}
                      className="p-2 text-slate-400 hover:text-red-400 transition-colors"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={addHeader}
                className="w-full py-3 rounded-lg border border-dashed border-white/20 text-slate-400 text-sm hover:text-white hover:border-white/40 transition-all"
              >
                + Add Header
              </button>
            </>
          )}

          {renderSection(
            'webhook-verification',
            'Webhook Signature Verification',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>,
            <>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-300">Verify webhook signatures</p>
                  <p className="text-xs text-slate-500 mt-1">Ensure webhooks originate from trusted sources</p>
                </div>
                <button
                  onClick={() => setWebhookSettings(prev => ({ ...prev, verifySignatures: !prev.verifySignatures }))}
                  className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                    webhookSettings.verifySignatures ? 'bg-purple-500' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      webhookSettings.verifySignatures ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              {webhookSettings.verifySignatures && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Signature Header</label>
                    <input
                      type="text"
                      value={webhookSettings.signatureHeader}
                      onChange={(e) => setWebhookSettings(prev => ({ ...prev, signatureHeader: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Tolerance (seconds)</label>
                    <input
                      type="number"
                      value={webhookSettings.toleranceSeconds}
                      onChange={(e) => setWebhookSettings(prev => ({ ...prev, toleranceSeconds: parseInt(e.target.value) || 300 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Secret Key</label>
                    <input
                      type="password"
                      value={webhookSettings.secretKey}
                      onChange={(e) => setWebhookSettings(prev => ({ ...prev, secretKey: e.target.value }))}
                      placeholder="Enter webhook secret key..."
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {renderSection(
            'cache',
            'Cache Settings',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>,
            <>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-300">Enable caching</p>
                  <p className="text-xs text-slate-500 mt-1">Reduce API calls with intelligent caching</p>
                </div>
                <button
                  onClick={() => setCacheSettings(prev => ({ ...prev, enabled: !prev.enabled }))}
                  className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                    cacheSettings.enabled ? 'bg-purple-500' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      cacheSettings.enabled ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              {cacheSettings.enabled && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">TTL (seconds)</label>
                    <input
                      type="number"
                      value={cacheSettings.ttl}
                      onChange={(e) => setCacheSettings(prev => ({ ...prev, ttl: parseInt(e.target.value) || 3600 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Max Entries</label>
                    <input
                      type="number"
                      value={cacheSettings.maxEntries}
                      onChange={(e) => setCacheSettings(prev => ({ ...prev, maxEntries: parseInt(e.target.value) || 1000 }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Eviction Policy</label>
                    <select
                      value={cacheSettings.evictionPolicy}
                      onChange={(e) => setCacheSettings(prev => ({ ...prev, evictionPolicy: e.target.value as CacheSettings['evictionPolicy'] }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-purple-500 focus:outline-none"
                    >
                      {EVICTION_POLICIES.map(policy => (
                        <option key={policy} value={policy}>{policy.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          {renderSection(
            'feature-flags',
            'Feature Flags',
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>,
            <>
              <div className="space-y-3">
                {featureFlags.map(flag => (
                  <div key={flag.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium">{flag.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            flag.category === 'experimental' ? 'bg-amber-500/20 text-amber-400' :
                            flag.category === 'beta' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {flag.category}
                          </span>
                        </div>
                        <p className="text-slate-400 text-sm mt-1">{flag.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleFeatureFlag(flag.id)}
                      className={`relative h-6 w-11 rounded-full transition-colors duration-200 flex-shrink-0 ${
                        flag.enabled ? 'bg-purple-500' : 'bg-slate-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                          flag.enabled ? 'left-[22px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm sticky top-6">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              System Status
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">Active Connections</span>
                <span className="text-white font-medium">7</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">Cache Hit Rate</span>
                <span className="text-emerald-400 font-medium">94.2%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">Avg Response Time</span>
                <span className="text-white font-medium">124ms</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">Retry Success Rate</span>
                <span className="text-white font-medium">87.3%</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <button className="w-full px-4 py-3 rounded-lg bg-white/5 text-slate-300 text-sm hover:bg-white/10 transition-colors text-left flex items-center gap-3">
                <svg className="h-4 w-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Clear Cache
              </button>
              <button className="w-full px-4 py-3 rounded-lg bg-white/5 text-slate-300 text-sm hover:bg-white/10 transition-colors text-left flex items-center gap-3">
                <svg className="h-4 w-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export Configuration
              </button>
              <button className="w-full px-4 py-3 rounded-lg bg-white/5 text-slate-300 text-sm hover:bg-white/10 transition-colors text-left flex items-center gap-3">
                <svg className="h-4 w-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Import Configuration
              </button>
              <button className="w-full px-4 py-3 rounded-lg bg-white/5 text-slate-300 text-sm hover:bg-white/10 transition-colors text-left flex items-center gap-3">
                <svg className="h-4 w-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky bottom-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 font-semibold text-white hover:from-purple-600 hover:to-pink-600 transition-all duration-200 shadow-lg shadow-purple-500/30 disabled:opacity-50"
        >
          {saving ? (
            <>
              <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving...
            </>
          ) : saved ? (
            <>
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Settings Saved!
            </>
          ) : (
            'Save All Settings'
          )}
        </button>
      </div>
    </div>
  );
}
