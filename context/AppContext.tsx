'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { BusinessProfile, Campaign, ThemeColor } from '@/lib/types';

interface BusinessProfileContextType {
  profile: BusinessProfile | null;
  setProfile: (profile: BusinessProfile | null) => void;
  updateProfile: (updates: Partial<BusinessProfile>) => void;
}

const BusinessProfileContext = createContext<BusinessProfileContextType | undefined>(undefined);

interface CampaignsContextType {
  campaigns: Campaign[];
  setCampaigns: (campaigns: Campaign[]) => void;
  addCampaign: (campaign: Campaign) => void;
  updateCampaign: (id: string, updates: Partial<Campaign>) => void;
  deleteCampaign: (id: string) => void;
}

const CampaignsContext = createContext<CampaignsContextType | undefined>(undefined);

interface AuthUserContextType {
  user: User | null;
  loading: boolean;
}

const AuthUserContext = createContext<AuthUserContextType | undefined>(undefined);

interface ThemeContextType {
  theme: ThemeColor;
  setTheme: (theme: ThemeColor) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function BusinessProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<BusinessProfile | null>(null);

  const updateProfile = useCallback((updates: Partial<BusinessProfile>) => {
    setProfile(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  return (
    <BusinessProfileContext.Provider value={{ profile, setProfile, updateProfile }}>
      {children}
    </BusinessProfileContext.Provider>
  );
}

export function CampaignsProvider({ children }: { children: ReactNode }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const addCampaign = useCallback((campaign: Campaign) => {
    setCampaigns(prev => [...prev, campaign]);
  }, []);

  const updateCampaign = useCallback((id: string, updates: Partial<Campaign>) => {
    setCampaigns(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  }, []);

  const deleteCampaign = useCallback((id: string) => {
    setCampaigns(prev => prev.filter(c => c.id !== id));
  }, []);

  return (
    <CampaignsContext.Provider value={{ campaigns, setCampaigns, addCampaign, updateCampaign, deleteCampaign }}>
      {children}
    </CampaignsContext.Provider>
  );
}

export function AuthUserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <AuthUserContext.Provider value={{ user, loading }}>
      {children}
    </AuthUserContext.Provider>
  );
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeColor>('indigo');

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useBusinessProfile() {
  const context = useContext(BusinessProfileContext);
  if (!context) throw new Error('useBusinessProfile must be used within BusinessProfileProvider');
  return context;
}

export function useCampaigns() {
  const context = useContext(CampaignsContext);
  if (!context) throw new Error('useCampaigns must be used within CampaignsProvider');
  return context;
}

export function useAuthUser() {
  const context = useContext(AuthUserContext);
  if (!context) throw new Error('useAuthUser must be used within AuthUserProvider');
  return context;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <BusinessProfileProvider>
      <CampaignsProvider>
        <AuthUserProvider>
          <ThemeProvider>
            {children}
          </ThemeProvider>
        </AuthUserProvider>
      </CampaignsProvider>
    </BusinessProfileProvider>
  );
}
