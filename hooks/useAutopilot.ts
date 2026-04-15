'use client';

import { useState, useEffect, useCallback } from 'react';
import { AutopilotService, AutopilotConfig } from '@/services/autopilot-mode';
import { Message, BusinessProfile } from '@/lib/types';
import { auth } from '@/lib/firebase';

const DEFAULT_CONFIG: AutopilotConfig = {
  enabled: true,
  autoReplyDelay: 5000,
  sentimentThreshold: 'neutral',
  maxRepliesPerDay: 50
};

export function useAutopilot(profile: BusinessProfile, config: AutopilotConfig = DEFAULT_CONFIG) {
  const [isEnabled, setIsEnabled] = useState(profile.integrations.autoPilotMode);
  const [stats, setStats] = useState({ repliesToday: 0, leadsEngaged: 0 });

  const refreshStats = useCallback(async () => {
    if (!auth.currentUser) return;
    const newStats = await AutopilotService.getAutopilotStats(auth.currentUser.uid);
    setStats(newStats);
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const processMessage = useCallback(async (message: Message) => {
    if (!isEnabled) return false;
    return await AutopilotService.processMessage(message, profile, config);
  }, [isEnabled, profile, config]);

  return {
    isEnabled,
    setIsEnabled,
    stats,
    processMessage,
    refreshStats
  };
}