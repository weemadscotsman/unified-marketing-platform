'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { Campaign, Platform } from '@/lib/types';
import {
  X, ChevronRight, ChevronLeft, Check, Sparkles, Users, Globe, Calendar, DollarSign,
  Twitter, Instagram, Linkedin, Facebook, Star, Clock, Zap, Target, TrendingUp,
  MessageSquare, BarChart3, Layers, GripVertical, Plus, Trash2, Copy
} from 'lucide-react';

interface CampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (campaign: Campaign) => void;
}

const GOAL_TYPES = ['Sales', 'Awareness', 'Engagement', 'Lead Gen', 'Brand Launch'] as const;
type GoalType = typeof GOAL_TYPES[number];

const TEMPLATES = ['Blank', 'Product Launch', 'Holiday Sale', 'Event Promo', 'Contest'] as const;
type Template = typeof TEMPLATES[number];

const TONE_OPTIONS = ['Professional', 'Casual', 'Humorous', 'Urgent', 'Inspirational', 'Provocative', 'Educational'] as const;
type ToneOption = typeof TONE_OPTIONS[number];

const INTERESTS = [
  'Technology', 'Fashion', 'Food & Dining', 'Travel', 'Fitness', 'Business',
  'Entertainment', 'Sports', 'Health', 'Lifestyle', 'Finance', 'Education',
  'Gaming', 'Music', 'Art', 'Photography', 'Pets', 'Parenting', 'Home & Garden', 'Beauty'
];

const ATTRIBUTION_MODELS = ['First Touch', 'Last Touch', 'Linear', 'Time Decay'] as const;
type AttributionModel = typeof ATTRIBUTION_MODELS[number];

const PLATFORM_ICONS: Record<Platform, React.ReactNode> = {
  [Platform.Twitter]: <Twitter className="w-8 h-8" />,
  [Platform.Instagram]: <Instagram className="w-8 h-8" />,
  [Platform.LinkedIn]: <Linkedin className="w-8 h-8" />,
  [Platform.Facebook]: <Facebook className="w-8 h-8" />,
  [Platform.GoogleBusiness]: <Globe className="w-8 h-8" />,
  [Platform.TikTok]: <Star className="w-8 h-8" />,
  [Platform.YouTube]: <Star className="w-8 h-8" />,
  [Platform.Email]: <MessageSquare className="w-8 h-8" />,
};

const PLATFORM_COLORS: Record<Platform, string> = {
  [Platform.Twitter]: 'hover:from-blue-400 hover:to-blue-600',
  [Platform.Instagram]: 'hover:from-pink-400 hover:to-purple-600',
  [Platform.LinkedIn]: 'hover:from-blue-500 hover:to-blue-700',
  [Platform.Facebook]: 'hover:from-indigo-400 hover:to-indigo-600',
  [Platform.GoogleBusiness]: 'hover:from-red-400 hover:to-red-600',
  [Platform.TikTok]: 'hover:from-cyan-400 hover:to-pink-500',
  [Platform.YouTube]: 'hover:from-red-400 hover:to-red-600',
  [Platform.Email]: 'hover:from-emerald-400 hover:to-emerald-600',
};

const STEP_ICONS = [Target, Users, Globe, Calendar, DollarSign];
const STEPS = ['Basics', 'Audience & Tone', 'Platforms', 'Volume & Schedule', 'Budget & Attribution'];

interface PlatformSettings {
  enabled: boolean;
  priority: number;
  postsPerDay: number;
  optimalTimes: string[];
  crossPost: boolean;
}

interface ScheduleSlot {
  day: number;
  hour: number;
  enabled: boolean;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function CampaignModal({ isOpen, onClose, onCreated }: CampaignModalProps) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [saving, setSaving] = useState(false);
  const [existingCampaigns, setExistingCampaigns] = useState<Campaign[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [name, setName] = useState('');
  const [goalType, setGoalType] = useState<GoalType>('Sales');
  const [goalDescription, setGoalDescription] = useState('');
  const [template, setTemplate] = useState<Template>('Blank');
  const [duplicateFrom, setDuplicateFrom] = useState('');

  const [targetAudience, setTargetAudience] = useState('');
  const [ageRange, setAgeRange] = useState<[number, number]>([18, 65]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [tone, setTone] = useState<ToneOption>('Professional');
  const [customToneInstructions, setCustomToneInstructions] = useState('');

  const [platformSettings, setPlatformSettings] = useState<Record<Platform, PlatformSettings>>(() => {
    const defaults: Record<Platform, PlatformSettings> = {} as Record<Platform, PlatformSettings>;
    Object.values(Platform).forEach((p, i) => {
      defaults[p] = { enabled: false, priority: i, postsPerDay: 3, optimalTimes: [], crossPost: false };
    });
    return defaults;
  });
  const [crossPostEnabled, setCrossPostEnabled] = useState(false);

  const [volumeMode, setVolumeMode] = useState(false);
  const [schedule, setSchedule] = useState<ScheduleSlot[]>(() => {
    const slots: ScheduleSlot[] = [];
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        slots.push({ day, hour, enabled: hour >= 9 && hour <= 17 });
      }
    }
    return slots;
  });
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  const [budget, setBudget] = useState<Record<Platform, number>>(() => {
    const b: Record<Platform, number> = {} as Record<Platform, number>;
    Object.values(Platform).forEach(p => { b[p] = 0; });
    return b;
  });
  const [attributionModel, setAttributionModel] = useState<AttributionModel>('Last Touch');
  const [conversionPixels, setConversionPixels] = useState<{ platform: Platform; pixel: string }[]>([]);

  useEffect(() => {
    if (isOpen && auth.currentUser) {
      getDocs(query(collection(db, 'campaigns'), where('uid', '==', auth.currentUser.uid)))
        .then(snap => setExistingCampaigns(snap.docs.map(d => ({ id: d.id, ...d.data() } as Campaign))));
    }
  }, [isOpen]);

  const toggleInterest = (interest: string) => {
    setSelectedInterests(prev => prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]);
  };

  const togglePlatform = (platform: Platform) => {
    setPlatformSettings(prev => ({
      ...prev,
      [platform]: { ...prev[platform], enabled: !prev[platform].enabled }
    }));
  };

  const movePlatform = (platform: Platform, dir: -1 | 1) => {
    const sorted = Object.entries(platformSettings)
      .filter(([_, s]) => s.enabled)
      .sort((a, b) => a[1].priority - b[1].priority);
    const idx = sorted.findIndex(([p]) => p === platform);
    if (idx === 0 && dir === -1) return;
    if (idx === sorted.length - 1 && dir === 1) return;
    const newIdx = idx + dir;
    const other = sorted[newIdx][0];
    setPlatformSettings(prev => ({
      ...prev,
      [platform]: { ...prev[platform], priority: newIdx },
      [other]: { ...prev[other as Platform], priority: idx }
    }));
  };

  const toggleScheduleSlot = (day: number, hour: number) => {
    setSchedule(prev => prev.map(s => s.day === day && s.hour === hour ? { ...s, enabled: !s.enabled } : s));
  };

  const validateStep = (s: number): boolean => {
    const newErrors: Record<string, string> = {};
    if (s === 1) {
      if (!name.trim()) newErrors.name = 'Campaign name is required';
    }
    if (s === 2) {
      if (!targetAudience.trim()) newErrors.targetAudience = 'Target audience is required';
    }
    if (s === 3) {
      if (!Object.values(platformSettings).some(p => p.enabled)) {
        newErrors.platforms = 'Select at least one platform';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setDirection(1);
      setStep(prev => Math.min(prev + 1, 5));
    }
  };

  const prevStep = () => {
    setDirection(-1);
    setStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      const enabledPlatforms = Object.entries(platformSettings)
        .filter(([_, s]) => s.enabled)
        .sort((a, b) => a[1].priority - b[1].priority)
        .map(([p]) => p as Platform);

      const docRef = await addDoc(collection(db, 'campaigns'), {
        name: name.trim(),
        goal: goalDescription.trim(),
        goalType,
        template,
        targetAudience: targetAudience.trim(),
        ageRange,
        interests: selectedInterests,
        tone,
        customToneInstructions: customToneInstructions.trim(),
        platforms: enabledPlatforms,
        platformSettings,
        crossPostEnabled,
        volumeModeActive: volumeMode,
        schedule: schedule.filter(s => s.enabled),
        startDate,
        endDate,
        timezone,
        budget,
        attributionModel,
        conversionPixels,
        active: true,
        createdAt: new Date().toISOString(),
        uid: auth.currentUser.uid
      });

      const newCampaign: Campaign = {
        id: docRef.id,
        name: name.trim(),
        goal: goalDescription.trim(),
        tone,
        platforms: enabledPlatforms,
        active: true,
        createdAt: new Date().toISOString(),
        uid: auth.currentUser.uid,
        volumeModeActive: volumeMode
      };

      onCreated(newCampaign);
      handleClose();
    } catch (error) {
      console.error('Failed to create campaign:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setName('');
    setGoalType('Sales');
    setGoalDescription('');
    setTemplate('Blank');
    setDuplicateFrom('');
    setTargetAudience('');
    setAgeRange([18, 65]);
    setSelectedInterests([]);
    setTone('Professional');
    setCustomToneInstructions('');
    const defaults: Record<Platform, PlatformSettings> = {} as Record<Platform, PlatformSettings>;
    Object.values(Platform).forEach((p, i) => {
      defaults[p] = { enabled: false, priority: i, postsPerDay: 3, optimalTimes: [], crossPost: false };
    });
    setPlatformSettings(defaults);
    setCrossPostEnabled(false);
    setVolumeMode(false);
    setStartDate('');
    setEndDate('');
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -300 : 300, opacity: 0 })
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-2xl"
      >
        <div className="relative p-6 border-b border-white/10">
          <button onClick={handleClose} className="absolute right-4 top-4 p-2 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-amber-400 bg-clip-text text-transparent">
            Create Campaign
          </h2>
          <div className="flex items-center gap-2 mt-4">
            {STEPS.map((s, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <div key={s} className="flex items-center">
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all ${
                      step === i + 1
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                        : step > i + 1
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-700/50 text-slate-400'
                    }`}
                  >
                    {step > i + 1 ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    <span className="text-sm font-medium hidden sm:inline">{s}</span>
                  </motion.div>
                  {i < STEPS.length - 1 && (
                    <div className={`w-8 h-0.5 mx-1 ${step > i + 1 ? 'bg-emerald-500' : 'bg-slate-700'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              {step === 1 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Campaign Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
                        placeholder="Summer Sale 2024"
                      />
                      {errors.name && <p className="mt-1 text-sm text-red-400">{errors.name}</p>}
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Goal Type</label>
                      <select
                        value={goalType}
                        onChange={e => setGoalType(e.target.value as GoalType)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
                      >
                        {GOAL_TYPES.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Goal Description</label>
                    <textarea
                      value={goalDescription}
                      onChange={e => setGoalDescription(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all resize-none"
                      placeholder="Describe the primary objectives of this campaign..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Campaign Template</label>
                      <select
                        value={template}
                        onChange={e => setTemplate(e.target.value as Template)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
                      >
                        {TEMPLATES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Duplicate from Existing</label>
                      <select
                        value={duplicateFrom}
                        onChange={e => setDuplicateFrom(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
                      >
                        <option value="">None</option>
                        {existingCampaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    {TEMPLATES.map(t => (
                      <motion.button
                        key={t}
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setTemplate(t)}
                        className={`p-4 rounded-xl border transition-all ${
                          template === t
                            ? 'border-purple-500 bg-purple-500/20 shadow-lg shadow-purple-500/20'
                            : 'border-white/10 bg-white/5 hover:border-purple-500/30'
                        }`}
                      >
                        <div className="text-2xl mb-2">
                          {t === 'Blank' && '📄'}
                          {t === 'Product Launch' && '🚀'}
                          {t === 'Holiday Sale' && '🎄'}
                          {t === 'Event Promo' && '📣'}
                          {t === 'Contest' && '🏆'}
                        </div>
                        <div className="text-sm font-medium text-white">{t}</div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Target Audience <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      value={targetAudience}
                      onChange={e => setTargetAudience(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all resize-none"
                      placeholder="Describe your ideal customer..."
                    />
                    {errors.targetAudience && <p className="mt-1 text-sm text-red-400">{errors.targetAudience}</p>}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Age Range: {ageRange[0]} - {ageRange[1]} years
                    </label>
                    <div className="flex gap-4 items-center">
                      <input
                        type="range"
                        min={13}
                        max={100}
                        value={ageRange[0]}
                        onChange={e => setAgeRange([parseInt(e.target.value), ageRange[1]])}
                        className="flex-1 accent-purple-500"
                      />
                      <input
                        type="range"
                        min={13}
                        max={100}
                        value={ageRange[1]}
                        onChange={e => setAgeRange([ageRange[0], parseInt(e.target.value)])}
                        className="flex-1 accent-pink-500"
                      />
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-slate-400">
                      {[13, 18, 25, 35, 45, 55, 65, 75, 100].map(a => <span key={a}>{a}</span>)}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Interests</label>
                    <div className="flex flex-wrap gap-2">
                      {INTERESTS.map(interest => (
                        <motion.button
                          key={interest}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => toggleInterest(interest)}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                            selectedInterests.includes(interest)
                              ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {interest}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Tone Presets</label>
                    <div className="grid grid-cols-4 gap-3">
                      {TONE_OPTIONS.map(t => (
                        <motion.button
                          key={t}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setTone(t)}
                          className={`p-3 rounded-lg border text-center transition-all ${
                            tone === t
                              ? 'border-amber-500 bg-amber-500/20 shadow-lg shadow-amber-500/20'
                              : 'border-white/10 bg-white/5 hover:border-amber-500/30'
                          }`}
                        >
                          <div className="text-lg mb-1">
                            {t === 'Professional' && '💼'}
                            {t === 'Casual' && '👋'}
                            {t === 'Humorous' && '😄'}
                            {t === 'Urgent' && '⚡'}
                            {t === 'Inspirational' && '✨'}
                            {t === 'Provocative' && '🔥'}
                            {t === 'Educational' && '📚'}
                          </div>
                          <div className="text-xs font-medium text-slate-300">{t}</div>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Custom Tone Instructions</label>
                    <textarea
                      value={customToneInstructions}
                      onChange={e => setCustomToneInstructions(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-slate-500 focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all resize-none"
                      placeholder="Add specific tone instructions..."
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-white">Select Platforms</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-400">Cross-posting</span>
                        <button
                          onClick={() => setCrossPostEnabled(!crossPostEnabled)}
                          className={`relative h-6 w-11 rounded-full transition-colors ${
                            crossPostEnabled ? 'bg-purple-500' : 'bg-slate-600'
                          }`}
                        >
                          <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                            crossPostEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`} />
                        </button>
                      </div>
                    </div>
                    {errors.platforms && <p className="mt-1 text-sm text-red-400 mb-4">{errors.platforms}</p>}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.values(Platform).map(platform => (
                        <motion.div
                          key={platform}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => togglePlatform(platform)}
                          className={`relative p-4 rounded-xl border cursor-pointer transition-all ${
                            platformSettings[platform].enabled
                              ? `border-transparent bg-gradient-to-br ${PLATFORM_COLORS[platform]} shadow-lg`
                              : 'border-white/10 bg-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className={`mb-2 ${platformSettings[platform].enabled ? 'text-white' : 'text-slate-400'}`}>
                            {PLATFORM_ICONS[platform]}
                          </div>
                          <div className={`text-sm font-medium ${platformSettings[platform].enabled ? 'text-white' : 'text-slate-300'}`}>
                            {platform}
                          </div>
                          {platformSettings[platform].enabled && (
                            <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                              <Check className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <AnimatePresence>
                    {Object.entries(platformSettings).filter(([_, s]) => s.enabled).length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-4"
                      >
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Layers className="w-5 h-5" />
                          Priority & Settings
                        </h3>
                        <div className="space-y-3">
                          {Object.entries(platformSettings)
                            .filter(([_, s]) => s.enabled)
                            .sort((a, b) => a[1].priority - b[1].priority)
                            .map(([platform, settings]) => (
                              <motion.div
                                key={platform}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10"
                              >
                                <div className="flex flex-col gap-1">
                                  <button
                                    onClick={() => movePlatform(platform as Platform, -1)}
                                    className="p-1 rounded hover:bg-white/10"
                                  >
                                    <ChevronLeft className="w-4 h-4 text-slate-400" />
                                  </button>
                                  <GripVertical className="w-5 h-5 text-slate-500" />
                                  <button
                                    onClick={() => movePlatform(platform as Platform, 1)}
                                    className="p-1 rounded hover:bg-white/10"
                                  >
                                    <ChevronRight className="w-4 h-4 text-slate-400" />
                                  </button>
                                </div>
                                <div className="w-10 text-slate-400 font-mono text-sm">#{settings.priority + 1}</div>
                                <div className="flex-1 text-white font-medium">{platform as string}</div>
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-2">
                                    <label className="text-xs text-slate-400">Posts/day</label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={12}
                                      value={settings.postsPerDay}
                                      onChange={e => setPlatformSettings(prev => ({
                                        ...prev,
                                        [platform]: { ...prev[platform as Platform], postsPerDay: parseInt(e.target.value) || 1 }
                                      }))}
                                      className="w-16 rounded border border-white/10 bg-white/5 px-2 py-1 text-white text-center"
                                    />
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label className="text-xs text-slate-400">Cross-post</label>
                                    <button
                                      onClick={() => setPlatformSettings(prev => ({
                                        ...prev,
                                        [platform]: { ...prev[platform as Platform], crossPost: !prev[platform as Platform].crossPost }
                                      }))}
                                      className={`relative h-5 w-9 rounded-full transition-colors ${
                                        settings.crossPost ? 'bg-purple-500' : 'bg-slate-600'
                                      }`}
                                    >
                                      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                                        settings.crossPost ? 'translate-x-4' : 'translate-x-0.5'
                                      }`} />
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10">
                    <div>
                      <p className="text-white font-medium flex items-center gap-2">
                        <Zap className="w-5 h-5 text-amber-400" />
                        Volume Mode
                      </p>
                      <p className="text-sm text-slate-400">
                        {volumeMode ? '12 posts/day - High volume campaign' : '3 posts/day - Normal campaign'}
                      </p>
                    </div>
                    <button
                      onClick={() => setVolumeMode(!volumeMode)}
                      className={`relative h-8 w-14 rounded-full transition-colors ${
                        volumeMode ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-slate-600'
                      }`}
                    >
                      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-transform ${
                        volumeMode ? 'translate-x-7' : 'translate-x-1'
                      }`} />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Calendar className="w-5 h-5" />
                      Weekly Schedule
                    </h3>
                    <div className="overflow-x-auto">
                      <div className="grid grid-cols-[60px_repeat(24,1fr)] gap-1 min-w-[800px]">
                        <div />
                        {HOURS.map(h => (
                          <div key={h} className="text-xs text-slate-400 text-center py-1">{h}</div>
                        ))}
                        {DAYS.map((day, di) => (
                          <>
                            <div key={`label-${di}`} className="text-sm text-slate-300 py-2 flex items-center">
                              {day}
                            </div>
                            {HOURS.map(h => (
                              <button
                                key={`${di}-${h}`}
                                onClick={() => toggleScheduleSlot(di, h)}
                                className={`h-8 rounded transition-all ${
                                  schedule.find(s => s.day === di && s.hour === h)?.enabled
                                    ? 'bg-gradient-to-r from-purple-500 to-pink-500'
                                    : 'bg-white/5 hover:bg-white/10 border border-white/5'
                                }`}
                              />
                            ))}
                          </>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-4 mt-4">
                      <button
                        onClick={() => setSchedule(prev => prev.map(s => ({ ...s, enabled: true })))}
                        className="text-xs text-purple-400 hover:text-purple-300"
                      >
                        Select All
                      </button>
                      <button
                        onClick={() => setSchedule(prev => prev.map(s => ({ ...s, enabled: false })))}
                        className="text-xs text-slate-400 hover:text-slate-300"
                      >
                        Clear All
                      </button>
                      <button
                        onClick={() => setSchedule(prev => prev.map(s => ({ ...s, enabled: s.hour >= 9 && s.hour <= 17 })))}
                        className="text-xs text-emerald-400 hover:text-emerald-300"
                      >
                        Business Hours (9-5)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={e => setStartDate(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={e => setEndDate(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">Timezone</label>
                      <select
                        value={timezone}
                        onChange={e => setTimezone(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                      >
                        <option value="America/New_York">Eastern Time</option>
                        <option value="America/Chicago">Central Time</option>
                        <option value="America/Denver">Mountain Time</option>
                        <option value="America/Los_Angeles">Pacific Time</option>
                        <option value="Europe/London">London</option>
                        <option value="Europe/Paris">Paris</option>
                        <option value="Asia/Tokyo">Tokyo</option>
                        <option value="Australia/Sydney">Sydney</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <DollarSign className="w-5 h-5" />
                      Budget Allocation
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.values(Platform).filter(p => platformSettings[p]?.enabled).map(platform => (
                        <div key={platform} className="p-4 rounded-xl bg-white/5 border border-white/10">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="text-slate-400">{PLATFORM_ICONS[platform]}</div>
                            <span className="text-white font-medium text-sm">{platform}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              min={0}
                              value={budget[platform]}
                              onChange={e => setBudget(prev => ({ ...prev, [platform]: parseInt(e.target.value) || 0 }))}
                              className="w-full rounded border border-white/10 bg-white/5 px-3 py-2 text-white"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    {Object.values(platformSettings).every(p => !p.enabled) && (
                      <p className="text-slate-400 text-sm">Enable platforms in Step 3 to allocate budget</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">Attribution Model</label>
                    <select
                      value={attributionModel}
                      onChange={e => setAttributionModel(e.target.value as AttributionModel)}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-purple-500/50 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    >
                      {ATTRIBUTION_MODELS.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <div className="mt-2 text-xs text-slate-400">
                      {attributionModel === 'First Touch' && 'Credit goes to the first touchpoint in the customer journey.'}
                      {attributionModel === 'Last Touch' && 'Credit goes to the last touchpoint before conversion.'}
                      {attributionModel === 'Linear' && 'Credit is distributed equally across all touchpoints.'}
                      {attributionModel === 'Time Decay' && 'More credit to touchpoints closer to conversion.'}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-medium text-slate-300">Conversion Tracking Pixels</label>
                      <button
                        onClick={() => setConversionPixels(prev => [...prev, { platform: Platform.Facebook, pixel: '' }])}
                        className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300"
                      >
                        <Plus className="w-4 h-4" /> Add Pixel
                      </button>
                    </div>
                    <div className="space-y-2">
                      {conversionPixels.map((p, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <select
                            value={p.platform}
                            onChange={e => setConversionPixels(prev => prev.map((px, j) => j === i ? { ...px, platform: e.target.value as Platform } : px))}
                            className="rounded border border-white/10 bg-white/5 px-3 py-2 text-white text-sm"
                          >
                            {Object.values(Platform).map(pl => <option key={pl} value={pl}>{pl}</option>)}
                          </select>
                          <input
                            type="text"
                            value={p.pixel}
                            onChange={e => setConversionPixels(prev => prev.map((px, j) => j === i ? { ...px, pixel: e.target.value } : px))}
                            className="flex-1 rounded border border-white/10 bg-white/5 px-3 py-2 text-white text-sm"
                            placeholder="Pixel ID or URL"
                          />
                          <button onClick={() => setConversionPixels(prev => prev.filter((_, j) => j !== i))} className="p-2 text-red-400 hover:text-red-300">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="p-6 border-t border-white/10 flex justify-between">
          <button
            onClick={prevStep}
            disabled={step === 1}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-6 py-3 font-medium text-slate-300 hover:bg-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
            Back
          </button>
          {step < 5 ? (
            <button
              onClick={nextStep}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-8 py-3 font-semibold text-white hover:opacity-90 transition-opacity"
            >
              Next
              <ChevronRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-8 py-3 font-semibold text-white disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {saving ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                  />
                  Creating...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Create Campaign
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}