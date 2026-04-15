'use client';

import { useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { BusinessProfile, Platform, AIProvider } from '@/lib/types';
import { doc, setDoc } from 'firebase/firestore';
import {
  Building2,
  Users,
  Share2,
  Bot,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2
} from 'lucide-react';

interface OnboardingWizardProps {
  onComplete?: () => void;
}

interface FormData {
  businessName: string;
  industry: string;
  website: string;
  description: string;
  targetAudience: string;
  tone: string;
  goals: string[];
  platforms: Platform[];
  aiProvider: AIProvider;
  apiKeys: {
    gemini?: string;
    openai?: string;
    deepseek?: string;
    kimi?: string;
    openrouter?: string;
  };
}

const GOALS = [
  'Increase brand awareness',
  'Drive website traffic',
  'Generate leads',
  'Boost engagement',
  'Build community',
  ' Promote content',
  'Support sales'
];

const TONES = [
  { value: 'professional', label: 'Professional', description: 'Formal and business-focused' },
  { value: 'friendly', label: 'Friendly', description: 'Approachable and conversational' },
  { value: 'humorous', label: 'Humorous', description: 'Light-hearted and entertaining' },
  { value: 'inspirational', label: 'Inspirational', description: 'Motivating and uplifting' },
  { value: 'authoritative', label: 'Authoritative', description: 'Expert and knowledgeable' }
];

const PLATFORMS: { platform: Platform; icon: string }[] = [
  { platform: Platform.Twitter, icon: 'Twitter' },
  { platform: Platform.Instagram, icon: 'Instagram' },
  { platform: Platform.LinkedIn, icon: 'LinkedIn' },
  { platform: Platform.Facebook, icon: 'Facebook' },
  { platform: Platform.GoogleBusiness, icon: 'Google Business' },
  { platform: Platform.TikTok, icon: 'TikTok' },
  { platform: Platform.Email, icon: 'Email' }
];

const STEPS = [
  { id: 1, title: 'Business Profile', icon: Building2 },
  { id: 2, title: 'Target Audience & Goals', icon: Users },
  { id: 3, title: 'Platform Selection', icon: Share2 },
  { id: 4, title: 'AI Provider Setup', icon: Bot }
];

const initialFormData: FormData = {
  businessName: '',
  industry: '',
  website: '',
  description: '',
  targetAudience: '',
  tone: 'professional',
  goals: [],
  platforms: [],
  aiProvider: AIProvider.Gemini,
  apiKeys: {}
};

export default function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleGoal = (goal: string) => {
    const goals = formData.goals.includes(goal)
      ? formData.goals.filter(g => g !== goal)
      : [...formData.goals, goal];
    updateField('goals', goals);
  };

  const togglePlatform = (platform: Platform) => {
    const platforms = formData.platforms.includes(platform)
      ? formData.platforms.filter(p => p !== platform)
      : [...formData.platforms, platform];
    updateField('platforms', platforms);
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.businessName.trim() !== '' && formData.industry.trim() !== '';
      case 2:
        return formData.targetAudience.trim() !== '' && formData.goals.length > 0;
      case 3:
        return formData.platforms.length > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const saveToFirebase = async () => {
    if (!auth.currentUser) {
      setError('User not authenticated');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const integrations = {
        autoPilotMode: false,
        geminiApiKey: formData.apiKeys.gemini,
        openAiApiKey: formData.apiKeys.openai,
        deepSeekApiKey: formData.apiKeys.deepseek,
        kimiApiKey: formData.apiKeys.kimi,
        openRouterApiKey: formData.apiKeys.openrouter
      };

      const profile: Omit<BusinessProfile, 'id'> = {
        name: formData.businessName,
        website: formData.website,
        industry: formData.industry,
        description: formData.description,
        goals: formData.goals,
        targetAudience: formData.targetAudience,
        tone: formData.tone,
        keywords: [],
        platforms: formData.platforms,
        postingFrequency: 'daily',
        theme: 'violet',
        activeModelProvider: formData.aiProvider,
        notifications: {
          highPriority: true,
          rejectedPosts: true,
          campaignLaunch: true
        },
        integrations,
        maddoxPlaybook: {
          volumeModeActive: false,
          crossPostPlatforms: [],
          competitorUrls: []
        }
      };

      await setDoc(doc(db, 'profiles', auth.currentUser.uid), profile);
      onComplete?.();
    } catch (err) {
      console.error('Error saving profile:', err);
      setError('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (currentStep < 4) {
      setCurrentStep(prev => prev + 1);
    } else {
      await saveToFirebase();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white text-center mb-2">
            Welcome to Unified
          </h1>
          <p className="text-slate-400 text-center">
            Let&apos;s set up your account in a few quick steps
          </p>
        </div>

        <div className="bg-slate-800/50 rounded-2xl border border-white/10 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-8">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isCompleted
                          ? 'bg-gradient-to-br from-violet-500 to-purple-600'
                          : isActive
                          ? 'bg-gradient-to-br from-violet-500 to-purple-600 ring-4 ring-violet-500/30'
                          : 'bg-slate-700'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-5 h-5 text-white" />
                      ) : (
                        <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      )}
                    </div>
                    <span className={`text-xs mt-2 hidden sm:block ${isActive ? 'text-white' : 'text-slate-500'}`}>
                      {step.title}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`w-12 sm:w-20 h-0.5 mx-2 transition-all duration-300 ${
                        currentStep > step.id ? 'bg-gradient-to-r from-violet-500 to-purple-600' : 'bg-slate-700'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="min-h-[320px]">
            {currentStep === 1 && (
              <StepBusinessProfile
                formData={formData}
                updateField={updateField}
              />
            )}
            {currentStep === 2 && (
              <StepTargetAudience
                formData={formData}
                toggleGoal={toggleGoal}
                updateField={updateField}
              />
            )}
            {currentStep === 3 && (
              <StepPlatforms
                formData={formData}
                togglePlatform={togglePlatform}
              />
            )}
            {currentStep === 4 && (
              <StepAIProvider
                formData={formData}
                updateField={updateField}
              />
            )}
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
            <button
              onClick={handleBack}
              disabled={currentStep === 1}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                currentStep === 1
                  ? 'text-slate-600 cursor-not-allowed'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>

            <button
              onClick={handleNext}
              disabled={!canProceed() || loading}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-all duration-200 ${
                !canProceed() || loading
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:from-violet-600 hover:to-purple-700 shadow-lg shadow-violet-500/25'
              }`}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : currentStep === 4 ? (
                'Complete Setup'
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepBusinessProfile({
  formData,
  updateField
}: {
  formData: FormData;
  updateField: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1.5">
          Business Name *
        </label>
        <input
          type="text"
          value={formData.businessName}
          onChange={e => updateField('businessName', e.target.value)}
          placeholder="Acme Corporation"
          className="w-full px-4 py-2.5 rounded-lg bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1.5">
          Industry *
        </label>
        <input
          type="text"
          value={formData.industry}
          onChange={e => updateField('industry', e.target.value)}
          placeholder="Technology, Healthcare, Finance..."
          className="w-full px-4 py-2.5 rounded-lg bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1.5">
          Website
        </label>
        <input
          type="url"
          value={formData.website}
          onChange={e => updateField('website', e.target.value)}
          placeholder="https://example.com"
          className="w-full px-4 py-2.5 rounded-lg bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1.5">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={e => updateField('description', e.target.value)}
          placeholder="Tell us about your business..."
          rows={3}
          className="w-full px-4 py-2.5 rounded-lg bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all resize-none"
        />
      </div>
    </div>
  );
}

function StepTargetAudience({
  formData,
  toggleGoal,
  updateField
}: {
  formData: FormData;
  toggleGoal: (goal: string) => void;
  updateField: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1.5">
          Target Audience Description
        </label>
        <textarea
          value={formData.targetAudience}
          onChange={e => updateField('targetAudience', e.target.value)}
          placeholder="Describe your ideal customer or audience..."
          rows={3}
          className="w-full px-4 py-2.5 rounded-lg bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Communication Tone
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {TONES.map(tone => (
            <button
              key={tone.value}
              onClick={() => updateField('tone', tone.value)}
              className={`p-3 rounded-lg border text-left transition-all duration-200 ${
                formData.tone === tone.value
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-white/10 bg-slate-900/50 hover:border-white/20'
              }`}
            >
              <span className="text-sm font-medium text-white">{tone.label}</span>
              <p className="text-xs text-slate-400 mt-0.5">{tone.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Goals (select all that apply)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {GOALS.map(goal => (
            <button
              key={goal}
              onClick={() => toggleGoal(goal)}
              className={`p-3 rounded-lg border text-left transition-all duration-200 ${
                formData.goals.includes(goal)
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-white/10 bg-slate-900/50 hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                    formData.goals.includes(goal)
                      ? 'border-violet-500 bg-violet-500'
                      : 'border-slate-500'
                  }`}
                >
                  {formData.goals.includes(goal) && (
                    <Check className="w-3 h-3 text-white" />
                  )}
                </div>
                <span className="text-sm text-white">{goal}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepPlatforms({
  formData,
  togglePlatform
}: {
  formData: FormData;
  togglePlatform: (platform: Platform) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-2">
        Select platforms to connect
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PLATFORMS.map(({ platform }) => (
          <button
            key={platform}
            onClick={() => togglePlatform(platform)}
            className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all duration-200 ${
              formData.platforms.includes(platform)
                ? 'border-violet-500 bg-gradient-to-br from-violet-500/20 to-purple-500/20'
                : 'border-white/10 bg-slate-900/50 hover:border-white/20'
            }`}
          >
            <span className="text-sm font-medium text-white">{platform}</span>
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                formData.platforms.includes(platform)
                  ? 'border-violet-500 bg-violet-500'
                  : 'border-slate-500'
              }`}
            >
              {formData.platforms.includes(platform) && (
                <Check className="w-3 h-3 text-white" />
              )}
            </div>
          </button>
        ))}
      </div>
      {formData.platforms.length === 0 && (
        <p className="text-sm text-slate-500 mt-3 text-center">
          Select at least one platform to continue
        </p>
      )}
    </div>
  );
}

function StepAIProvider({
  formData,
  updateField
}: {
  formData: FormData;
  updateField: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
}) {
  const aiProviders = [
    { value: AIProvider.Gemini, label: 'Google Gemini', defaultKey: 'gemini' },
    { value: AIProvider.OpenAI, label: 'OpenAI', defaultKey: 'openai' },
    { value: AIProvider.DeepSeek, label: 'DeepSeek', defaultKey: 'deepseek' },
    { value: AIProvider.Kimi, label: 'Kimi', defaultKey: 'kimi' },
    { value: AIProvider.OpenRouter, label: 'OpenRouter', defaultKey: 'openrouter' }
  ];

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Primary AI Provider
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {aiProviders.map(provider => (
            <button
              key={provider.value}
              onClick={() => updateField('aiProvider', provider.value)}
              className={`p-3 rounded-lg border text-left transition-all duration-200 ${
                formData.aiProvider === provider.value
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-white/10 bg-slate-900/50 hover:border-white/20'
              }`}
            >
              <span className="text-sm font-medium text-white">{provider.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          API Keys (optional - leave blank to use defaults)
        </label>
        <div className="space-y-3">
          {aiProviders.map(provider => (
            <div key={provider.value}>
              <label className="block text-xs text-slate-400 mb-1">
                {provider.label} API Key
              </label>
              <input
                type="password"
                value={formData.apiKeys[provider.defaultKey as keyof typeof formData.apiKeys] || ''}
                onChange={e => updateField('apiKeys', {
                  ...formData.apiKeys,
                  [provider.defaultKey]: e.target.value
                })}
                placeholder="Enter API key..."
                className="w-full px-4 py-2.5 rounded-lg bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
