'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { auth } from '@/lib/firebase';

export type NotificationType = 'new_lead' | 'post_sent' | 'campaign_alert' | 'ai_insight' | 'autopilot_reply';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
  link?: string;
  metadata?: Record<string, unknown>;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  browserNotificationsEnabled: boolean;
  requestBrowserPermission: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] = useState(false);

  const addNotification = useCallback(async (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
      read: false,
    };
    setNotifications(prev => [newNotification, ...prev]);
  }, []);

  const markAsRead = useCallback(async (id: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAll = useCallback(async () => {
    setNotifications([]);
  }, []);

  const requestBrowserPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setBrowserNotificationsEnabled(permission === 'granted');
    }
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAll,
      notificationsEnabled,
      soundEnabled,
      setNotificationsEnabled,
      setSoundEnabled,
      browserNotificationsEnabled,
      requestBrowserPermission,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}

export const NOTIFICATION_GROUPS: Record<string, { type: string; label: string; icon: string; color: string }> = {
  all: { type: 'all', label: 'All Notifications', icon: '🔔', color: 'text-slate-400' },
  new_lead: { type: 'new_lead', label: 'New Leads', icon: '👥', color: 'text-blue-400' },
  post_sent: { type: 'post_sent', label: 'Posts Sent', icon: '📤', color: 'text-green-400' },
  campaign_alert: { type: 'campaign_alert', label: 'Campaign Alerts', icon: '🚨', color: 'text-red-400' },
  ai_insight: { type: 'ai_insight', label: 'AI Insights', icon: '🤖', color: 'text-purple-400' },
  autopilot_reply: { type: 'autopilot_reply', label: 'Auto-replies', icon: '⚡', color: 'text-yellow-400' },
};