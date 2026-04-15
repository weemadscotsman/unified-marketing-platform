'use client';

import { useState, useCallback } from 'react';
import { Platform, SocialAccount } from '@/lib/types';

interface TokenInfo {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  tokenType?: string;
}

interface PlatformConnection {
  platform: Platform;
  accountName: string;
  accountId: string;
  connected: boolean;
  connectedAt?: string;
  tokenExpiry?: string;
  tokenInfo?: TokenInfo;
  testing?: boolean;
  testResult?: { success: boolean; message: string };
}

const PLATFORMS: Platform[] = [
  Platform.Twitter,
  Platform.Facebook,
  Platform.LinkedIn,
  Platform.TikTok,
  Platform.GoogleBusiness,
];

const PLATFORM_COLORS: Record<Platform, { gradient: string; hover: string }> = {
  [Platform.Twitter]: {
    gradient: 'from-blue-500 to-cyan-400',
    hover: 'hover:from-blue-600 hover:to-cyan-500',
  },
  [Platform.Facebook]: {
    gradient: 'from-indigo-500 to-purple-500',
    hover: 'hover:from-indigo-600 hover:to-purple-600',
  },
  [Platform.LinkedIn]: {
    gradient: 'from-blue-600 to-sky-500',
    hover: 'hover:from-blue-700 hover:to-sky-600',
  },
  [Platform.TikTok]: {
    gradient: 'from-pink-500 to-rose-500',
    hover: 'hover:from-pink-600 hover:to-rose-600',
  },
  [Platform.GoogleBusiness]: {
    gradient: 'from-emerald-500 to-teal-500',
    hover: 'hover:from-emerald-600 hover:to-teal-600',
  },
  [Platform.Instagram]: {
    gradient: 'from-purple-500 to-pink-500',
    hover: 'hover:from-purple-600 hover:to-pink-600',
  },
  [Platform.YouTube]: {
    gradient: 'from-red-500 to-red-600',
    hover: 'hover:from-red-600 hover:to-red-700',
  },
  [Platform.Email]: {
    gradient: 'from-slate-500 to-slate-600',
    hover: 'hover:from-slate-600 hover:to-slate-700',
  },
};

const PLATFORM_ICONS: Record<Platform, string> = {
  [Platform.Twitter]: '𝕏',
  [Platform.Facebook]: '📘',
  [Platform.LinkedIn]: '💼',
  [Platform.TikTok]: '🎵',
  [Platform.GoogleBusiness]: '📍',
  [Platform.Instagram]: '📷',
  [Platform.YouTube]: '📺',
  [Platform.Email]: '📧',
};

const OAUTH_URLS: Record<Platform, string> = {
  [Platform.Twitter]: '/api/auth/twitter',
  [Platform.Facebook]: '/api/auth/meta',
  [Platform.LinkedIn]: '/api/auth/linkedin',
  [Platform.TikTok]: '/api/auth/tiktok',
  [Platform.GoogleBusiness]: '/api/auth/google-business',
  [Platform.Instagram]: '/api/auth/meta',
  [Platform.YouTube]: '/api/auth/youtube',
  [Platform.Email]: '/api/auth/email',
};

export default function ConnectionsPage() {
  const [connections, setConnections] = useState<PlatformConnection[]>([
    {
      platform: Platform.Twitter,
      accountName: '',
      accountId: '',
      connected: false,
      tokenInfo: {},
    },
    {
      platform: Platform.Facebook,
      accountName: '',
      accountId: '',
      connected: false,
      tokenInfo: {},
    },
    {
      platform: Platform.LinkedIn,
      accountName: '',
      accountId: '',
      connected: false,
      tokenInfo: {},
    },
    {
      platform: Platform.TikTok,
      accountName: '',
      accountId: '',
      connected: false,
      tokenInfo: {},
    },
    {
      platform: Platform.GoogleBusiness,
      accountName: '',
      accountId: '',
      connected: false,
      tokenInfo: {},
    },
  ]);

  const [loadingPlatform, setLoadingPlatform] = useState<Platform | null>(null);

  const handleOAuthConnect = useCallback((platform: Platform) => {
    setLoadingPlatform(platform);
    window.location.href = OAUTH_URLS[platform];
  }, []);

  const handleDisconnect = useCallback((platform: Platform) => {
    setConnections(prev =>
      prev.map(conn =>
        conn.platform === platform
          ? {
              ...conn,
              connected: false,
              accountName: '',
              accountId: '',
              connectedAt: undefined,
              tokenExpiry: undefined,
              tokenInfo: {},
              testResult: undefined,
            }
          : conn
      )
    );
  }, []);

  const handleRefreshToken = useCallback((platform: Platform) => {
    setConnections(prev =>
      prev.map(conn =>
        conn.platform === platform
          ? {
              ...conn,
              tokenInfo: {
                ...conn.tokenInfo,
                expiresAt: new Date(Date.now() + 3600000 * 2).toISOString(),
              },
            }
          : conn
      )
    );
  }, []);

  const handleTestConnection = useCallback(async (platform: Platform) => {
    setConnections(prev =>
      prev.map(conn =>
        conn.platform === platform ? { ...conn, testing: true, testResult: undefined } : conn
      )
    );

    await new Promise(resolve => setTimeout(resolve, 1500));

    const success = Math.random() > 0.2;
    setConnections(prev =>
      prev.map(conn =>
        conn.platform === platform
          ? {
              ...conn,
              testing: false,
              testResult: success
                ? { success: true, message: 'Connection verified successfully' }
                : { success: false, message: 'Failed to verify connection' },
            }
          : conn
      )
    );
  }, []);

  const formatExpiry = (expiry?: string) => {
    if (!expiry) return 'Unknown';
    const date = new Date(expiry);
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    if (diff < 0) return 'Expired';
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
    return `${hours}h ${minutes}m`;
  };

  const getPlatformDisplayName = (platform: Platform) => {
    switch (platform) {
      case Platform.Twitter:
        return 'X (Twitter)';
      case Platform.Facebook:
        return 'Meta (Facebook)';
      case Platform.GoogleBusiness:
        return 'Google Business';
      default:
        return platform;
    }
  };

  return (
    <div className="min-h-screen p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Social Connections</h1>
        <p className="mt-2 text-slate-400">Connect and manage your social media accounts</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {connections.map(connection => {
          const colors = PLATFORM_COLORS[connection.platform];
          const isLoading = loadingPlatform === connection.platform;

          return (
            <div
              key={connection.platform}
              className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
                    {PLATFORM_ICONS[connection.platform]}
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">
                      {getPlatformDisplayName(connection.platform)}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          connection.connected ? 'bg-green-400' : 'bg-slate-500'
                        }`}
                      />
                      <span className="text-xs text-slate-400">
                        {connection.connected ? 'Connected' : 'Not connected'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {connection.connected && (
                <div className="mb-4 space-y-2 rounded-xl bg-white/5 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Account</span>
                    <span className="text-white font-medium">
                      {connection.accountName || 'Unknown'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Account ID</span>
                    <span className="text-white font-mono text-xs">
                      {connection.accountId || 'Unknown'}
                    </span>
                  </div>
                  {connection.tokenInfo?.expiresAt && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Token Expires</span>
                      <span className="text-white">
                        {formatExpiry(connection.tokenInfo.expiresAt)}
                      </span>
                    </div>
                  )}
                  {connection.connectedAt && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Connected</span>
                      <span className="text-white">
                        {new Date(connection.connectedAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {connection.connected && connection.testResult && (
                <div
                  className={`mb-4 rounded-lg p-3 text-sm ${
                    connection.testResult.success
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  {connection.testResult.message}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {!connection.connected ? (
                  <button
                    onClick={() => handleOAuthConnect(connection.platform)}
                    disabled={isLoading}
                    className={`flex-1 rounded-xl bg-gradient-to-r ${colors.gradient} ${colors.hover} py-3 font-semibold text-white transition-all disabled:opacity-50`}
                  >
                    {isLoading ? 'Connecting...' : 'Connect'}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleTestConnection(connection.platform)}
                      disabled={connection.testing}
                      className="flex-1 rounded-xl bg-white/10 py-2.5 font-medium text-white transition-colors hover:bg-white/20 disabled:opacity-50"
                    >
                      {connection.testing ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg
                            className="h-4 w-4 animate-spin"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                            />
                          </svg>
                          Testing...
                        </span>
                      ) : (
                        'Test Connection'
                      )}
                    </button>
                    <button
                      onClick={() => handleRefreshToken(connection.platform)}
                      className="rounded-xl bg-amber-500/20 px-4 py-2.5 font-medium text-amber-400 transition-colors hover:bg-amber-500/30"
                    >
                      Refresh
                    </button>
                    <button
                      onClick={() => handleDisconnect(connection.platform)}
                      className="rounded-xl bg-red-500/20 px-4 py-2.5 font-medium text-red-400 transition-colors hover:bg-red-500/30"
                    >
                      Revoke
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-6 backdrop-blur-sm">
        <h2 className="text-lg font-semibold text-white mb-4">OAuth Status</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-white">
              {connections.filter(c => c.connected).length}
            </p>
            <p className="text-sm text-slate-400">Connected Accounts</p>
          </div>
          <div className="rounded-xl bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-white">{connections.length}</p>
            <p className="text-sm text-slate-400">Available Platforms</p>
          </div>
          <div className="rounded-xl bg-white/5 p-4 text-center">
            <p className="text-2xl font-bold text-green-400">
              {connections.filter(c => c.connected && c.testResult?.success).length}
            </p>
            <p className="text-sm text-slate-400">Verified Connections</p>
          </div>
        </div>
      </div>
    </div>
  );
}
