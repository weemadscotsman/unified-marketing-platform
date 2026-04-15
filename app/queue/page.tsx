'use client';

import { useState } from 'react';
import ContentQueueComponent from '@/components/ContentQueue';
import { BusinessProfile, AIProvider, Platform } from '@/lib/types';

const defaultProfile: BusinessProfile = {
  id: 'demo',
  name: 'Demo Business',
  website: 'https://example.com',
  industry: 'Marketing',
  description: 'Demo marketing platform',
  goals: ['Brand Awareness', 'Lead Generation'],
  targetAudience: 'Small business owners',
  tone: 'Professional',
  keywords: ['marketing', 'automation'],
  platforms: [Platform.Twitter, Platform.LinkedIn, Platform.Instagram],
  postingFrequency: 'daily',
  theme: 'indigo',
  activeModelProvider: AIProvider.Gemini,
  notifications: { highPriority: true, rejectedPosts: true, campaignLaunch: true },
  integrations: {
    autoPilotMode: true,
    geminiApiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || ''
  },
  maddoxPlaybook: {
    volumeModeActive: false,
    crossPostPlatforms: [],
    competitorUrls: []
  }
};

export default function QueuePage() {
  const [profile] = useState<BusinessProfile>(defaultProfile);

  return (
    <div className="min-h-screen p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Content Queue</h1>
        <p className="mt-2 text-slate-400">Generate and schedule AI-powered content</p>
      </div>

      <ContentQueueComponent profile={profile} />
    </div>
  );
}