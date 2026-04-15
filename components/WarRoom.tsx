'use client';

import { useState, useCallback } from 'react';
import { WarRoomSession } from '@/lib/voice/war-room';
import { BusinessProfile, StrategicPlan, Platform } from '@/lib/types';

interface WarRoomProps {
  profile: BusinessProfile;
  apiKey: string;
  onPlanGenerated?: (plan: StrategicPlan) => void;
}

export default function WarRoom({ profile, apiKey, onPlanGenerated }: WarRoomProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<WarRoomSession | null>(null);
  const [generatedPlan, setGeneratedPlan] = useState<StrategicPlan | null>(null);

  const handleConnect = useCallback(async () => {
    setIsConnecting(true);
    setError(null);

    try {
      const warRoomSession = new WarRoomSession(profile, apiKey, {
        onConnected: () => setIsConnected(true),
        onDisconnected: () => setIsConnected(false),
        onError: (err) => setError(err.message),
        onPlanGenerated: (plan) => {
          setGeneratedPlan(plan);
          onPlanGenerated?.(plan);
        }
      });

      await warRoomSession.connect();
      setSession(warRoomSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect');
      setIsConnecting(false);
    }
  }, [profile, apiKey, onPlanGenerated]);

  const handleDisconnect = useCallback(async () => {
    if (session) {
      await session.disconnect();
      setSession(null);
    }
    setIsConnected(false);
    setIsConnecting(false);
  }, [session]);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Voice War Room</h2>
        <p className="mt-2 text-slate-400">
          Create campaigns using voice commands. The AI commander will help you strategize.
        </p>
      </div>

      <div className="relative">
        <div
          className={`h-48 w-48 rounded-full ${
            isConnected
              ? 'animate-pulse bg-gradient-to-r from-purple-500 to-pink-500'
              : 'bg-slate-700'
          } flex items-center justify-center transition-all duration-500`}
        >
          <div className="text-6xl">{isConnected ? '🎙️' : '🔇'}</div>
        </div>

        {isConnected && (
          <div className="absolute inset-0 rounded-full border-4 border-purple-500/50 animate-ping pointer-events-none" />
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/20 border border-red-500/50 px-4 py-2 text-red-400">
          {error}
        </div>
      )}

      <button
        onClick={isConnected ? handleDisconnect : handleConnect}
        disabled={isConnecting}
        className={`rounded-full px-8 py-3 font-semibold transition-all ${
          isConnected
            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50'
            : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90'
        } disabled:opacity-50`}
      >
        {isConnecting ? 'Connecting...' : isConnected ? 'End Session' : 'Start War Room'}
      </button>

      {generatedPlan && (
        <div className="mt-6 w-full max-w-md rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
          <h3 className="text-lg font-semibold text-white">Battle Plan Generated!</h3>
          <div className="mt-4 space-y-2">
            <p className="text-sm">
              <span className="text-slate-400">Campaign:</span>{' '}
              <span className="text-white">{generatedPlan.campaignName}</span>
            </p>
            <p className="text-sm">
              <span className="text-slate-400">Goal:</span>{' '}
              <span className="text-white">{generatedPlan.goal}</span>
            </p>
            <p className="text-sm">
              <span className="text-slate-400">Tone:</span>{' '}
              <span className="text-white">{generatedPlan.tone}</span>
            </p>
            <p className="text-sm">
              <span className="text-slate-400">Platforms:</span>{' '}
              <span className="text-white">{generatedPlan.platforms.join(', ')}</span>
            </p>
            <p className="text-sm">
              <span className="text-slate-400">Strategy:</span>{' '}
              <span className="text-white">{generatedPlan.strategySummary}</span>
            </p>
          </div>
          <button
            onClick={() => setGeneratedPlan(null)}
            className="mt-4 rounded-lg bg-purple-500/20 px-4 py-2 text-sm text-purple-400 hover:bg-purple-500/30"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-3 gap-4 text-center">
        <InfoCard title="Voice AI" value="Gemini 2.5" />
        <InfoCard title="Response" value="Real-time" />
        <InfoCard title="Output" value="Battle Plans" />
      </div>
    </div>
  );
}

function InfoCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs text-slate-400">{title}</p>
      <p className="mt-1 font-semibold text-white">{value}</p>
    </div>
  );
}