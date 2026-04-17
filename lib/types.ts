export enum Platform {
  Twitter = 'Twitter',
  Instagram = 'Instagram',
  LinkedIn = 'LinkedIn',
  Facebook = 'Facebook',
  GoogleBusiness = 'Google Business',
  TikTok = 'TikTok',
  YouTube = 'YouTube',
  Email = 'Email'
}

export enum PostStatus {
  Draft = 'Draft',
  Scheduled = 'Scheduled',
  Posted = 'Posted',
  Rejected = 'Rejected',
  Flagged = 'Flagged'
}

export enum AIProvider {
  Gemini = 'Gemini',
  OpenAI = 'OpenAI',
  DeepSeek = 'DeepSeek',
  Kimi = 'Kimi',
  OpenRouter = 'OpenRouter',
  MiniMax = 'MiniMax'
}

export enum LeadStage {
  New = 'New',
  Contacted = 'Contacted',
  Booked = 'Booked',
  Closed = 'Closed',
  Lost = 'Lost'
}

export type ThemeColor = 'indigo' | 'emerald' | 'rose' | 'amber' | 'violet' | 'blue';

export interface SafetyRating {
  safe: boolean;
  score: number;
  reason?: string;
}

export interface Attribution {
  clicks: number;
  revenue: number;
  postId?: string;
  campaignId?: string;
}

export interface BusinessProfile {
  id: string;
  name: string;
  website: string;
  industry: string;
  description: string;
  goals: string[];
  targetAudience: string;
  tone: string;
  keywords: string[];
  platforms: Platform[];
  postingFrequency: string;
  theme: ThemeColor;
  activeModelProvider: AIProvider;
  notifications: {
    highPriority: boolean;
    rejectedPosts: boolean;
    campaignLaunch: boolean;
  };
  integrations: {
    zapierWebhookUrl?: string;
    makeWebhookUrl?: string;
    xApiKey?: string;
    metaAccessToken?: string;
    linkedInToken?: string;
    tiktokToken?: string;
    googleBusinessToken?: string;
    emailSmtpUrl?: string;
    autoPilotMode: boolean;
    geminiApiKey?: string;
    openAiApiKey?: string;
    deepSeekApiKey?: string;
    kimiApiKey?: string;
    openRouterApiKey?: string;
    miniMaxApiKey?: string;
  };
  maddoxPlaybook: {
    volumeModeActive: boolean;
    crossPostPlatforms: Platform[];
    competitorUrls: string[];
    postFrequency?: {
      postsPerDay: number;
      minHoursBetween: number;
    };
  };
}

export interface Campaign {
  id: string;
  name: string;
  goal: string;
  tone: string;
  platforms: Platform[];
  active: boolean;
  createdAt: string;
  uid: string;
  notes?: string;
  autopostEnabled?: boolean;
  volumeModeActive?: boolean;
  postFrequency?: {
    postsPerDay: number;
    hoursBetween: number;
    preferredTimes: string[];
  };
}

export interface StrategicPlan {
  id?: string;
  campaignName: string;
  goal: string;
  tone: string;
  platforms: Platform[];
  strategySummary: string;
}

export interface SocialPost {
  id: string;
  uid?: string;
  campaignId: string;
  content: string;
  platform: Platform;
  status: PostStatus;
  scheduledTime?: string;
  imageUrl?: string;
  videoUrl?: string;
  engagementPrediction?: number;
  safetyRating?: SafetyRating;
  attribution?: Attribution;
  createdAt: string;
  postedAt?: string;
}

export interface Message {
  id: string;
  platform: Platform;
  sender: string;
  content: string;
  timestamp: string;
  read: boolean;
  replied: boolean;
  sentiment: 'positive' | 'neutral' | 'negative';
  isLead?: boolean;
}

export interface Lead {
  id: string;
  name: string;
  platform: Platform;
  stage: LeadStage;
  value: number;
  source: string;
  attributionSourceId?: string;
  lastContact: string;
  notes: string;
  createdAt: string;
  uid: string;
  email?: string;
  phone?: string;
}

export interface SocialAccount {
  id: string;
  platform: Platform;
  accountName: string;
  accountId: string;
  connected: boolean;
  connectedAt?: string;
  tokenExpiry?: string;
}

export interface ContentQueueItem {
  id: string;
  post: SocialPost;
  scheduledTime: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  retryCount: number;
}

export interface AnalyticsData {
  name: string;
  value: number;
  revenue?: number;
  platform?: Platform;
  date?: string;
}