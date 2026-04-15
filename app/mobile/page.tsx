'use client';

import { useEffect, useState, useCallback } from 'react';

type TabId = 'dashboard' | 'campaigns' | 'queue' | 'leads' | 'inbox' | 'settings';

interface Tab {
  id: TabId;
  label: string;
  icon: string;
  href: string;
}

const tabs: Tab[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂', href: '/' },
  { id: 'campaigns', label: 'Campaigns', icon: '◈', href: '/campaigns' },
  { id: 'queue', label: 'Queue', icon: '⏳', href: '/queue' },
  { id: 'leads', label: 'Leads', icon: '◉', href: '/leads' },
  { id: 'inbox', label: 'Inbox', icon: '✉', href: '/inbox' },
  { id: 'settings', label: 'Settings', icon: '⚙', href: '/settings' },
];

interface MobileContentProps {
  activeTab: TabId;
}

function MobileContent({ activeTab }: MobileContentProps) {
  switch (activeTab) {
    case 'dashboard':
      return (
        <div className="space-y-4 p-4">
          <h2 className="text-xl font-bold text-gray-900">Dashboard</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <div className="text-2xl font-bold text-blue-600">1,247</div>
              <div className="text-sm text-gray-500">Total Leads</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <div className="text-2xl font-bold text-green-600">89%</div>
              <div className="text-sm text-gray-500">Open Rate</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <div className="text-2xl font-bold text-purple-600">24</div>
              <div className="text-sm text-gray-500">Active Campaigns</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <div className="text-2xl font-bold text-orange-600">156</div>
              <div className="text-sm text-gray-500">Queue Items</div>
            </div>
          </div>
          <button className="w-full bg-blue-600 text-white rounded-xl py-4 text-lg font-semibold shadow-sm active:bg-blue-700 transition-colors">
            Create Campaign
          </button>
        </div>
      );
    case 'campaigns':
      return (
        <div className="space-y-4 p-4">
          <h2 className="text-xl font-bold text-gray-900">Campaigns</h2>
          <div className="space-y-3">
            {['Spring Sale', 'Newsletter #24', 'Product Launch'].map((name, i) => (
              <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-semibold text-gray-900">{name}</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${i === 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {i === 0 ? 'Active' : 'Draft'}
                  </span>
                </div>
                <div className="text-sm text-gray-500">Sent: {Math.floor(Math.random() * 5000) + 1000}</div>
              </div>
            ))}
          </div>
          <button className="w-full bg-blue-600 text-white rounded-xl py-4 text-lg font-semibold shadow-sm active:bg-blue-700 transition-colors">
            New Campaign
          </button>
        </div>
      );
    case 'queue':
      return (
        <div className="space-y-4 p-4">
          <h2 className="text-xl font-bold text-gray-900">Queue</h2>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray-700">Pending Items</span>
              <span className="text-2xl font-bold text-orange-600">12</span>
            </div>
            <div className="space-y-2">
              {['Email: spring@sale.com', 'SMS: +1 555-0123', 'Email: newsletter@corp'].map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-lg">⏳</span>
                  <span className="text-sm text-gray-700 flex-1">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <button className="w-full bg-orange-600 text-white rounded-xl py-4 text-lg font-semibold shadow-sm active:bg-orange-700 transition-colors">
            Process Queue
          </button>
        </div>
      );
    case 'leads':
      return (
        <div className="space-y-4 p-4">
          <h2 className="text-xl font-bold text-gray-900">Leads</h2>
          <div className="space-y-3">
            {[
              { name: 'Sarah Johnson', email: 'sarah.j@company.io', status: 'Hot' },
              { name: 'Mike Chen', email: 'mchen@startup.co', status: 'Warm' },
              { name: 'Emma Wilson', email: 'emma@enterprise.com', status: 'Cold' },
            ].map((lead, i) => (
              <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    {lead.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{lead.name}</div>
                    <div className="text-sm text-gray-500">{lead.email}</div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    lead.status === 'Hot' ? 'bg-red-100 text-red-700' :
                    lead.status === 'Warm' ? 'bg-orange-100 text-orange-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {lead.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full bg-blue-600 text-white rounded-xl py-4 text-lg font-semibold shadow-sm active:bg-blue-700 transition-colors">
            Add Lead
          </button>
        </div>
      );
    case 'inbox':
      return (
        <div className="space-y-4 p-4">
          <h2 className="text-xl font-bold text-gray-900">Inbox</h2>
          <div className="space-y-2">
            {[
              { from: 'system@unified.com', subject: 'Campaign completed', time: '2m ago', unread: true },
              { from: 'lead@company.io', subject: 'Re: Quote Request', time: '15m ago', unread: true },
              { from: 'alert@service.com', subject: 'Queue threshold reached', time: '1h ago', unread: false },
            ].map((msg, i) => (
              <div key={i} className={`bg-white rounded-xl p-4 shadow-sm border ${msg.unread ? 'border-blue-200' : 'border-gray-100'}`}>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">
                    ✉
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <span className={`font-semibold ${msg.unread ? 'text-gray-900' : 'text-gray-600'}`}>
                        {msg.from}
                      </span>
                      <span className="text-xs text-gray-400">{msg.time}</span>
                    </div>
                    <div className={`text-sm truncate ${msg.unread ? 'text-gray-800' : 'text-gray-500'}`}>
                      {msg.subject}
                    </div>
                  </div>
                  {msg.unread && <div className="w-2 h-2 rounded-full bg-blue-600 mt-2" />}
                </div>
              </div>
            ))}
          </div>
          <button className="w-full bg-blue-600 text-white rounded-xl py-4 text-lg font-semibold shadow-sm active:bg-blue-700 transition-colors">
            Refresh Inbox
          </button>
        </div>
      );
    case 'settings':
      return (
        <div className="space-y-4 p-4">
          <h2 className="text-xl font-bold text-gray-900">Settings</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
            {[
              { icon: '👤', label: 'Account' },
              { icon: '🔔', label: 'Notifications' },
              { icon: '🔒', label: 'Privacy' },
              { icon: '🎨', label: 'Appearance' },
              { icon: '📱', label: 'App Settings' },
              { icon: '❓', label: 'Help & Support' },
            ].map((item, i) => (
              <button
                key={i}
                className="w-full flex items-center gap-4 p-4 text-left active:bg-gray-50 transition-colors"
              >
                <span className="text-xl">{item.icon}</span>
                <span className="flex-1 font-medium text-gray-700">{item.label}</span>
                <span className="text-gray-400">›</span>
              </button>
            ))}
          </div>
          <button className="w-full bg-red-600 text-white rounded-xl py-4 text-lg font-semibold shadow-sm active:bg-red-700 transition-colors">
            Sign Out
          </button>
        </div>
      );
    default:
      return null;
  }
}

export default function MobilePage() {
  const [isMobile, setIsMobile] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [showInstallBanner, setShowInstallBanner] = useState(true);

  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  }

  useEffect(() => {
    const checkMobile = () => {
      const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        window.innerWidth < 768;
      setIsMobile(mobile);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    if (typeof window !== 'undefined' && 'beforeinstallprompt' in window) {
      setCanInstall(true);
      const handler = (e: Event) => {
        e.preventDefault();
        setDeferredPrompt(e as BeforeInstallPromptEvent);
      };
      window.addEventListener('beforeinstallprompt', handler);
      return () => {
        window.removeEventListener('resize', checkMobile);
        window.removeEventListener('beforeinstallprompt', handler);
      };
    }

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setCanInstall(false);
      setShowInstallBanner(false);
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const handleDismissBanner = () => {
    setShowInstallBanner(false);
  };

  if (!isMobile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">📱</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Mobile App</h1>
          <p className="text-gray-600 mb-6">
            Please visit this page on a mobile device or resize your browser to mobile width to experience the app.
          </p>
          <button
            onClick={() => window.location.href = '/'}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold active:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col safe-area-inset">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <span className="text-xl">◈</span>
          <span className="font-bold text-gray-900">Unified</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 active:bg-gray-200 transition-colors">
            🔔
          </button>
          <button className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 active:bg-gray-200 transition-colors">
            👤
          </button>
        </div>
      </header>

      {canInstall && showInstallBanner && (
        <div className="bg-blue-600 text-white px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">📲</span>
              <span className="text-sm font-medium">Add to Home Screen</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleInstall}
                className="px-3 py-1.5 bg-white text-blue-600 rounded-lg text-sm font-semibold active:bg-blue-50 transition-colors"
              >
                Add
              </button>
              <button
                onClick={handleDismissBanner}
                className="px-3 py-1.5 bg-blue-700 text-white rounded-lg text-sm font-medium active:bg-blue-800 transition-colors"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto pb-20">
        <MobileContent activeTab={activeTab} />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-2 z-30">
        <div className="flex justify-around items-center">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center px-3 py-2 rounded-xl min-w-[64px] transition-colors ${
                activeTab === tab.id
                  ? 'text-blue-600 bg-blue-50'
                  : 'text-gray-500 active:bg-gray-100'
              }`}
            >
              <span className="text-xl mb-0.5">{tab.icon}</span>
              <span className="text-xs font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <style jsx global>{`
        .safe-area-inset {
          padding-top: env(safe-area-inset-top);
          padding-bottom: env(safe-area-inset-bottom);
        }
      `}</style>
    </div>
  );
}
