'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useNotifications, NotificationType, NOTIFICATION_GROUPS } from '@/context/NotificationContext';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

function timeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

function getNotificationIcon(type: NotificationType): string {
  return NOTIFICATION_GROUPS[type]?.icon || '🔔';
}

function getNotificationColor(type: NotificationType): string {
  return NOTIFICATION_GROUPS[type]?.color || 'text-slate-400';
}

function getNotificationLink(notification: { type: NotificationType; link?: string; metadata?: Record<string, unknown> }): string {
  if (notification.link) return notification.link;

  const baseLinks: Record<NotificationType, string> = {
    new_lead: '/leads',
    post_sent: '/content',
    campaign_alert: '/campaigns',
    ai_insight: '/insights',
    autopilot_reply: '/autopilot',
  };

  return baseLinks[notification.type];
}

export default function NotificationCenter({ isOpen, onClose }: NotificationCenterProps) {
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification, 
    clearAll,
    soundEnabled,
    setSoundEnabled,
    browserNotificationsEnabled,
    requestBrowserPermission
  } = useNotifications();
  
  const [activeTab, setActiveTab] = useState<'all' | NotificationType>('all');
  const [showSettings, setShowSettings] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && !browserNotificationsEnabled) {
      requestBrowserPermission();
    }
  }, [isOpen, browserNotificationsEnabled, requestBrowserPermission]);

  const filteredNotifications = activeTab === 'all' 
    ? notifications 
    : notifications.filter(n => n.type === activeTab);

  const groupedNotifications = notifications.reduce((acc, notification) => {
    const type = notification.type;
    if (!acc[type]) {
      acc[type] = [];
    }
    acc[type].push(notification);
    return acc;
  }, {} as Record<NotificationType, typeof notifications>);

  const handleNotificationClick = async (notification: typeof notifications[0]) => {
    if (!notification.read) {
      await markAsRead(notification.id);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      ref={dropdownRef}
      className="absolute right-0 top-full mt-2 w-96 max-h-[calc(100vh-8rem)] rounded-xl border border-white/10 bg-slate-800/95 backdrop-blur-xl shadow-2xl overflow-hidden z-50"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-white">Notifications</h3>
          {unreadCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-purple-500 px-1.5 text-[10px] font-medium text-white">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            title="Settings"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="border-b border-white/10 px-4 py-3 bg-slate-900/50">
          <div className="space-y-3">
            <label className="flex items-center justify-between">
              <span className="text-sm text-slate-300">Sound effects</span>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`relative h-5 w-9 rounded-full transition-colors ${soundEnabled ? 'bg-purple-500' : 'bg-slate-600'}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${soundEnabled ? 'left-4.5' : 'left-0.5'}`} />
              </button>
            </label>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300">Browser notifications</span>
              {browserNotificationsEnabled ? (
                <span className="text-xs text-green-400">Enabled</span>
              ) : (
                <button
                  onClick={requestBrowserPermission}
                  className="text-xs text-purple-400 hover:text-purple-300"
                >
                  Request permission
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex border-b border-white/10 px-2 py-1.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'all' 
              ? 'bg-white/10 text-white' 
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          All
        </button>
        {(Object.keys(NOTIFICATION_GROUPS) as NotificationType[]).map((type) => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-1 ${
              activeTab === type 
                ? 'bg-white/10 text-white' 
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>{NOTIFICATION_GROUPS[type].icon}</span>
            <span className="hidden sm:inline">{NOTIFICATION_GROUPS[type].label.split(' ')[0]}</span>
            {groupedNotifications[type]?.length > 0 && (
              <span className={`text-[10px] ${activeTab === type ? 'text-white/70' : 'text-slate-500'}`}>
                ({groupedNotifications[type].length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="max-h-80 overflow-y-auto">
        {filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-slate-700/50 p-4 mb-3">
              <svg className="h-8 w-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <p className="text-sm text-slate-400">No notifications yet</p>
            <p className="text-xs text-slate-500 mt-1">You&apos;ll see updates here</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`relative group transition-colors ${
                  notification.read 
                    ? 'bg-transparent hover:bg-slate-700/30' 
                    : 'bg-purple-500/5 hover:bg-purple-500/10'
                }`}
              >
                <Link
                  href={getNotificationLink(notification)}
                  onClick={() => {
                    handleNotificationClick(notification);
                    onClose();
                  }}
                  className="block px-4 py-3"
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 text-lg ${getNotificationColor(notification.type)}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${notification.read ? 'text-slate-400' : 'text-white font-medium'}`}>
                          {notification.title}
                        </p>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="mt-1.5 h-2 w-2 rounded-full bg-purple-500 flex-shrink-0" />
                    )}
                  </div>
                </Link>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!notification.read && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        markAsRead(notification.id);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                      title="Mark as read"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      deleteNotification(notification.id);
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-red-400"
                    title="Delete"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {notifications.length > 0 && (
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 bg-slate-900/30">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-xs text-purple-400 hover:text-purple-300 transition-colors"
            >
              Mark all as read
            </button>
          )}
          <button
            onClick={clearAll}
            className="text-xs text-slate-500 hover:text-red-400 transition-colors ml-auto"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
