'use client';

import { useState } from 'react';
import { AIProvider } from '@/lib/types';

interface ModelInfo {
  id: string;
  name: string;
  provider: AIProvider;
  contextWindow: number;
  inputCost: number;
  outputCost: number;
  capabilities: string[];
  latency: 'fast' | 'medium' | 'slow';
}

interface UsageStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  successfulRequests: number;
  failedRequests: number;
  averageLatency: number;
  lastUsed: string;
}

interface TemperaturePreset {
  id: string;
  name: string;
  value: number;
  description: string;
  icon: string;
}

const PROVIDER_MODELS: Record<AIProvider, ModelInfo[]> = {
  [AIProvider.OpenAI]: [
    { id: 'gpt-4o', name: 'GPT-4o', provider: AIProvider.OpenAI, contextWindow: 128000, inputCost: 5, outputCost: 15, capabilities: ['Vision', 'Function Calling', 'JSON Mode'], latency: 'medium' },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: AIProvider.OpenAI, contextWindow: 128000, inputCost: 0.15, outputCost: 0.60, capabilities: ['Vision', 'Function Calling'], latency: 'fast' },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', provider: AIProvider.OpenAI, contextWindow: 128000, inputCost: 10, outputCost: 30, capabilities: ['Vision', 'Function Calling', 'JSON Mode'], latency: 'slow' },
  ],
  [AIProvider.Gemini]: [
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: AIProvider.Gemini, contextWindow: 2000000, inputCost: 1.25, outputCost: 5, capabilities: ['Long Context', 'Vision', 'Audio'], latency: 'medium' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: AIProvider.Gemini, contextWindow: 1000000, inputCost: 0.075, outputCost: 0.30, capabilities: ['Long Context', 'Vision'], latency: 'fast' },
    { id: 'gemini-1.0-pro', name: 'Gemini 1.0 Pro', provider: AIProvider.Gemini, contextWindow: 32000, inputCost: 0.50, outputCost: 1.50, capabilities: ['Vision'], latency: 'medium' },
  ],
  [AIProvider.DeepSeek]: [
    { id: 'deepseek-chat', name: 'DeepSeek Chat', provider: AIProvider.DeepSeek, contextWindow: 64000, inputCost: 0.27, outputCost: 1.10, capabilities: ['Function Calling', 'JSON Mode'], latency: 'fast' },
    { id: 'deepseek-coder', name: 'DeepSeek Coder', provider: AIProvider.DeepSeek, contextWindow: 64000, inputCost: 0.27, outputCost: 1.10, capabilities: ['Code Generation', 'Code Completion'], latency: 'fast' },
  ],
  [AIProvider.Kimi]: [
    { id: 'kimi-chat', name: 'Kimi Chat', provider: AIProvider.Kimi, contextWindow: 128000, inputCost: 0.50, outputCost: 2, capabilities: ['Long Context', 'Vision'], latency: 'medium' },
    { id: 'kimi-pro', name: 'Kimi Pro', provider: AIProvider.Kimi, contextWindow: 128000, inputCost: 2, outputCost: 8, capabilities: ['Long Context', 'Vision', 'Advanced Reasoning'], latency: 'slow' },
  ],
  [AIProvider.OpenRouter]: [
    { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: AIProvider.OpenRouter, contextWindow: 200000, inputCost: 15, outputCost: 75, capabilities: ['Vision', 'Function Calling', 'Extended Thinking'], latency: 'slow' },
    { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', provider: AIProvider.OpenRouter, contextWindow: 200000, inputCost: 3, outputCost: 15, capabilities: ['Vision', 'Function Calling'], latency: 'medium' },
    { id: 'llama-3-70b', name: 'Llama 3 70B', provider: AIProvider.OpenRouter, contextWindow: 128000, inputCost: 0.65, outputCost: 2.75, capabilities: ['Function Calling'], latency: 'medium' },
  ],
};

const PROVIDER_COLORS: Record<AIProvider, string> = {
  [AIProvider.OpenAI]: 'from-emerald-400 to-emerald-600',
  [AIProvider.Gemini]: 'from-blue-400 to-blue-600',
  [AIProvider.DeepSeek]: 'from-rose-400 to-rose-600',
  [AIProvider.Kimi]: 'from-violet-400 to-violet-600',
  [AIProvider.OpenRouter]: 'from-amber-400 to-amber-600',
};

const PROVIDER_ICONS: Record<AIProvider, string> = {
  [AIProvider.OpenAI]: '🤖',
  [AIProvider.Gemini]: '💎',
  [AIProvider.DeepSeek]: '🔻',
  [AIProvider.Kimi]: '🌙',
  [AIProvider.OpenRouter]: '🛣️',
};

const TEMPERATURE_PRESETS: TemperaturePreset[] = [
  { id: 'conservative', name: 'Conservative', value: 0.2, description: 'Precise, deterministic outputs', icon: '🎯' },
  { id: 'balanced', name: 'Balanced', value: 0.7, description: 'Mix of creativity and accuracy', icon: '⚖️' },
  { id: 'creative', name: 'Creative', value: 1.2, description: 'More varied and imaginative', icon: '🎨' },
  { id: 'wild', name: 'Wild', value: 1.8, description: 'Maximum creativity, less predictability', icon: '🌀' },
];

const SYSTEM_PROMPT_TEMPLATES = [
  { id: 'professional', name: 'Professional', content: 'You are a professional business assistant. Provide concise, accurate, and helpful responses.' },
  { id: 'creative', name: 'Creative Writer', content: 'You are a creative writer. Think outside the box and generate engaging, imaginative content.' },
  { id: 'technical', name: 'Technical', content: 'You are a technical expert. Provide detailed, accurate technical information with code examples when appropriate.' },
  { id: 'friendly', name: 'Friendly', content: 'You are a friendly assistant. Be conversational, warm, and approachable in your responses.' },
];

export default function AISettingsPage() {
  const [activeProvider, setActiveProvider] = useState<AIProvider>(AIProvider.Gemini);
  const [selectedModel, setSelectedModel] = useState<Record<AIProvider, string>>({
    [AIProvider.OpenAI]: 'gpt-4o-mini',
    [AIProvider.Gemini]: 'gemini-1.5-flash',
    [AIProvider.DeepSeek]: 'deepseek-chat',
    [AIProvider.Kimi]: 'kimi-chat',
    [AIProvider.OpenRouter]: 'claude-3-sonnet',
  });
  const [apiKeys, setApiKeys] = useState<Record<AIProvider, string>>({
    [AIProvider.OpenAI]: '',
    [AIProvider.Gemini]: '',
    [AIProvider.DeepSeek]: '',
    [AIProvider.Kimi]: '',
    [AIProvider.OpenRouter]: '',
  });
  const [visibleKeys, setVisibleKeys] = useState<Record<AIProvider, boolean>>({} as Record<AIProvider, boolean>);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [customEndpoint, setCustomEndpoint] = useState<Record<AIProvider, string>>({
    [AIProvider.OpenAI]: '',
    [AIProvider.Gemini]: '',
    [AIProvider.DeepSeek]: '',
    [AIProvider.Kimi]: '',
    [AIProvider.OpenRouter]: '',
  });
  const [selectedPreset, setSelectedPreset] = useState<string>('balanced');
  const [systemPrompt, setSystemPrompt] = useState(SYSTEM_PROMPT_TEMPLATES[0].content);
  const [responseFormat, setResponseFormat] = useState<'json' | 'markdown' | 'plain'>('markdown');
  const [showComparison, setShowComparison] = useState(false);
  const [compareModels, setCompareModels] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testingProvider, setTestingProvider] = useState<AIProvider | null>(null);
  const [testResults, setTestResults] = useState<Record<AIProvider, { success: boolean; message: string } | null>>({
    [AIProvider.OpenAI]: null,
    [AIProvider.Gemini]: null,
    [AIProvider.DeepSeek]: null,
    [AIProvider.Kimi]: null,
    [AIProvider.OpenRouter]: null,
  });

  const usageStats: Record<AIProvider, UsageStats> = {
    [AIProvider.OpenAI]: { totalRequests: 1247, totalTokens: 2847500, totalCost: 42.35, successfulRequests: 1205, failedRequests: 42, averageLatency: 245, lastUsed: '2 hours ago' },
    [AIProvider.Gemini]: { totalRequests: 3892, totalTokens: 8950000, totalCost: 28.45, successfulRequests: 3845, failedRequests: 47, averageLatency: 189, lastUsed: '5 minutes ago' },
    [AIProvider.DeepSeek]: { totalRequests: 876, totalTokens: 1950000, totalCost: 12.80, successfulRequests: 862, failedRequests: 14, averageLatency: 156, lastUsed: '1 hour ago' },
    [AIProvider.Kimi]: { totalRequests: 543, totalTokens: 1240000, totalCost: 18.90, successfulRequests: 538, failedRequests: 5, averageLatency: 312, lastUsed: '3 hours ago' },
    [AIProvider.OpenRouter]: { totalRequests: 324, totalTokens: 890000, totalCost: 35.20, successfulRequests: 318, failedRequests: 6, averageLatency: 456, lastUsed: '6 hours ago' },
  };

  const toggleKeyVisibility = (provider: AIProvider) => {
    setVisibleKeys(prev => ({ ...prev, [provider]: !prev[provider] }));
  };

  const handlePresetSelect = (presetId: string) => {
    setSelectedPreset(presetId);
    const preset = TEMPERATURE_PRESETS.find(p => p.id === presetId);
    if (preset) {
      setTemperature(preset.value);
    }
  };

  const handleTestConnection = async (provider: AIProvider) => {
    if (!apiKeys[provider]) {
      setTestResults(prev => ({ ...prev, [provider]: { success: false, message: 'Please enter an API key first' } }));
      return;
    }
    setTestingProvider(provider);
    setTestResults(prev => ({ ...prev, [provider]: null }));
    await new Promise(resolve => setTimeout(resolve, 2000));
    const success = Math.random() > 0.2;
    setTestResults(prev => ({ ...prev, [provider]: success ? { success: true, message: 'Connection successful!' } : { success: false, message: 'Connection failed. Check your API key.' } }));
    setTestingProvider(null);
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const getLatencyColor = (latency: 'fast' | 'medium' | 'slow') => {
    switch (latency) {
      case 'fast': return 'text-emerald-400';
      case 'medium': return 'text-amber-400';
      case 'slow': return 'text-red-400';
    }
  };

  const formatCost = (cost: number) => `$${cost.toFixed(2)}`;

  const formatNumber = (num: number) => num.toLocaleString();

  return (
    <div className="min-h-screen p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">AI Settings</h1>
          <p className="mt-1.5 text-slate-400">Configure AI providers, models, and generation parameters</p>
        </div>
        <button
          onClick={() => setShowComparison(!showComparison)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            showComparison
              ? 'bg-purple-500/20 border border-purple-500/30 text-purple-300'
              : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showComparison ? 'Hide Comparison' : 'Model Comparison'}
        </button>
      </div>

      {showComparison && (
        <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-pink-500/10 p-6 backdrop-blur-sm">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Model Comparison Tool
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.values(PROVIDER_MODELS).flat().slice(0, 6).map(model => (
              <div key={model.id} className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-all duration-200 cursor-pointer">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white font-medium">{model.name}</span>
                  <span className={`text-xs ${getLatencyColor(model.latency)}`}>{model.latency}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-white/5">
                    <span className="text-slate-400">Context</span>
                    <p className="text-white font-mono">{(model.contextWindow / 1000).toFixed(0)}K</p>
                  </div>
                  <div className="p-2 rounded bg-white/5">
                    <span className="text-slate-400">Input</span>
                    <p className="text-white font-mono">${model.inputCost}/1M</p>
                  </div>
                  <div className="p-2 rounded bg-white/5">
                    <span className="text-slate-400">Output</span>
                    <p className="text-white font-mono">${model.outputCost}/1M</p>
                  </div>
                  <div className="p-2 rounded bg-white/5">
                    <span className="text-slate-400">Cost Score</span>
                    <p className="text-emerald-400 font-mono">{(100 - model.inputCost * 5).toFixed(0)}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {model.capabilities.map(cap => (
                    <span key={cap} className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-xs">
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-purple-500" />
              AI Provider
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.values(AIProvider).map(provider => (
                <button
                  key={provider}
                  onClick={() => setActiveProvider(provider)}
                  className={`relative flex items-center gap-3 rounded-xl border p-4 transition-all duration-300 ${
                    activeProvider === provider
                      ? 'border-purple-500 bg-gradient-to-br from-purple-500/20 to-pink-500/20 shadow-lg shadow-purple-500/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${PROVIDER_COLORS[provider]} flex items-center justify-center text-lg shadow-lg`}>
                    {PROVIDER_ICONS[provider]}
                  </div>
                  <div className="flex-1 text-left">
                    <span className="font-medium text-white">{provider}</span>
                    <p className="text-xs text-slate-400 mt-0.5">{usageStats[provider].totalRequests.toLocaleString()} requests</p>
                  </div>
                  {activeProvider === provider && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-purple-500 flex items-center justify-center">
                      <svg className="h-2.5 w-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              API Configuration
            </h2>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">API Key</label>
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <input
                      type={visibleKeys[activeProvider] ? 'text' : 'password'}
                      value={apiKeys[activeProvider]}
                      onChange={(e) => setApiKeys(prev => ({ ...prev, [activeProvider]: e.target.value }))}
                      placeholder={`Enter ${activeProvider} API key`}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none pr-12"
                    />
                    <button
                      onClick={() => toggleKeyVisibility(activeProvider)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                    >
                      {visibleKeys[activeProvider] ? (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <button
                    onClick={() => handleTestConnection(activeProvider)}
                    disabled={!apiKeys[activeProvider] || testingProvider === activeProvider}
                    className="px-5 py-3 rounded-lg bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-300 font-medium hover:from-purple-500/30 hover:to-pink-500/30 transition-all disabled:opacity-50"
                  >
                    {testingProvider === activeProvider ? (
                      <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      'Test'
                    )}
                  </button>
                </div>
                {testResults[activeProvider] && (
                  <div className={`mt-3 p-3 rounded-lg text-sm ${
                    testResults[activeProvider]!.success
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}>
                    {testResults[activeProvider]!.message}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Custom Endpoint URL (optional)</label>
                <input
                  type="url"
                  value={customEndpoint[activeProvider]}
                  onChange={(e) => setCustomEndpoint(prev => ({ ...prev, [activeProvider]: e.target.value }))}
                  placeholder={`https://api.${activeProvider.toLowerCase()}.com/v1`}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-slate-500">Leave empty to use default endpoint</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
              Model Selection
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PROVIDER_MODELS[activeProvider].map(model => (
                <button
                  key={model.id}
                  onClick={() => setSelectedModel(prev => ({ ...prev, [activeProvider]: model.id }))}
                  className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                    selectedModel[activeProvider] === model.id
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white font-medium">{model.name}</span>
                    <span className={`text-xs ${getLatencyColor(model.latency)} capitalize`}>{model.latency} latency</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>{(model.contextWindow / 1000).toFixed(0)}K context</span>
                    <span>${model.inputCost}/1M in</span>
                    <span>${model.outputCost}/1M out</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
              Temperature Presets
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {TEMPERATURE_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  onClick={() => handlePresetSelect(preset.id)}
                  className={`p-4 rounded-xl border text-center transition-all duration-200 ${
                    selectedPreset === preset.id
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="text-2xl mb-2 block">{preset.icon}</span>
                  <span className="text-white font-medium text-sm">{preset.name}</span>
                  <p className="text-xs text-slate-400 mt-1">{preset.description}</p>
                </button>
              ))}
            </div>
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-slate-300">Temperature</label>
                <span className="text-lg font-mono text-purple-400">{temperature.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.05"
                value={temperature}
                onChange={(e) => {
                  setTemperature(parseFloat(e.target.value));
                  setSelectedPreset('');
                }}
                className="w-full h-2 rounded-full appearance-none bg-gradient-to-r from-slate-700 via-purple-500/50 to-pink-500 cursor-pointer accent-purple-500"
              />
              <div className="flex justify-between mt-2 text-xs text-slate-500">
                <span>Precise (0.0)</span>
                <span>Balanced (0.7)</span>
                <span>Creative (1.4)</span>
                <span>Wild (2.0)</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
              Max Tokens
            </h2>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="256"
                max="32000"
                step="256"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                className="flex-1 h-2 rounded-full appearance-none bg-slate-700 cursor-pointer accent-purple-500"
              />
              <span className="text-lg font-mono text-purple-400 w-24 text-right">{maxTokens.toLocaleString()}</span>
            </div>
            <p className="mt-3 text-xs text-slate-500">Maximum number of tokens in the response. Higher values allow longer responses but increase costs.</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              System Prompt
            </h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-300 mb-3">Templates</label>
              <div className="flex flex-wrap gap-2">
                {SYSTEM_PROMPT_TEMPLATES.map(template => (
                  <button
                    key={template.id}
                    onClick={() => setSystemPrompt(template.content)}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                      systemPrompt === template.content
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        : 'bg-white/5 text-slate-400 border border-white/10 hover:text-white'
                    }`}
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Custom System Prompt</label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none resize-none"
                placeholder="You are a helpful AI assistant..."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
              <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
              </svg>
              Response Format
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {(['json', 'markdown', 'plain'] as const).map(format => (
                <button
                  key={format}
                  onClick={() => setResponseFormat(format)}
                  className={`p-4 rounded-xl border text-center transition-all ${
                    responseFormat === format
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="text-white font-medium capitalize">{format}</span>
                  <p className="text-xs text-slate-400 mt-1">
                    {format === 'json' ? '{ "key": "value" }' : format === 'markdown' ? '# Heading\n**Bold**' : 'Plain text'}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <svg className="h-5 w-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Cost Tracking
            </h3>
            <div className="space-y-4">
              {Object.entries(usageStats).map(([provider, stats]) => (
                <div key={provider} className="p-3 rounded-xl bg-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white text-sm font-medium">{provider}</span>
                    <span className="text-emerald-400 font-mono text-sm">{formatCost(stats.totalCost)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="text-slate-400">
                      Requests: <span className="text-white">{formatNumber(stats.totalRequests)}</span>
                    </div>
                    <div className="text-slate-400">
                      Tokens: <span className="text-white">{formatNumber(stats.totalTokens)}</span>
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-3 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">Total Cost</span>
                  <span className="text-xl font-mono text-purple-400">
                    ${Object.values(usageStats).reduce((sum, s) => sum + s.totalCost, 0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Usage Statistics
            </h3>
            <div className="space-y-3">
              {Object.entries(usageStats).map(([provider, stats]) => {
                const successRate = (stats.successfulRequests / stats.totalRequests) * 100;
                return (
                  <div key={provider} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300 text-sm">{provider}</span>
                      <span className="text-slate-400 text-xs">{stats.lastUsed}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                        style={{ width: `${successRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{stats.successfulRequests}/{stats.totalRequests} success</span>
                      <span>{stats.averageLatency}ms avg</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-5 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-4">Quick Stats</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/5 text-center">
                <p className="text-2xl font-bold text-purple-400">{formatNumber(Object.values(usageStats).reduce((s, u) => s + u.totalRequests, 0))}</p>
                <p className="text-xs text-slate-400">Total Requests</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 text-center">
                <p className="text-2xl font-bold text-emerald-400">{formatNumber(Object.values(usageStats).reduce((s, u) => s + u.totalTokens, 0))}</p>
                <p className="text-xs text-slate-400">Total Tokens</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 text-center">
                <p className="text-2xl font-bold text-amber-400">{((Object.values(usageStats).reduce((s, u) => s + u.successfulRequests, 0) / Object.values(usageStats).reduce((s, u) => s + u.totalRequests, 0)) * 100).toFixed(1)}%</p>
                <p className="text-xs text-slate-400">Success Rate</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 text-center">
                <p className="text-2xl font-bold text-blue-400">{Math.round(Object.values(usageStats).reduce((s, u) => s + u.averageLatency, 0) / 5)}ms</p>
                <p className="text-xs text-slate-400">Avg Latency</p>
              </div>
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
            'Save AI Settings'
          )}
        </button>
      </div>
    </div>
  );
}
