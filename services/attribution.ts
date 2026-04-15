import { db } from '../lib/firebase';
import { collection, addDoc, updateDoc, doc, query, where, getDocs, Timestamp, orderBy } from 'firebase/firestore';
import { Lead, LeadStage, Platform, SocialPost, Campaign } from '../lib/types';

const LEADS_COLLECTION = 'leads';
const ATTRIBUTION_COLLECTION = 'attribution';

export interface AttributionRecord {
  id: string;
  postId?: string;
  campaignId?: string;
  leadId?: string;
  platform: Platform;
  clicks: number;
  leads: number;
  revenue: number;
  date: string;
}

export interface ROIMetrics {
  totalSpend: number;
  totalRevenue: number;
  totalLeads: number;
  totalClicks: number;
  roi: number;
  costPerLead: number;
  conversionRate: number;
}

export const AttributionService = {
  async trackClick(postId: string, platform: Platform): Promise<void> {
    const existingQuery = query(
      collection(db, ATTRIBUTION_COLLECTION),
      where('postId', '==', postId)
    );
    const existing = await getDocs(existingQuery);

    if (!existing.empty) {
      const docRef = existing.docs[0].ref;
      const current = existing.docs[0].data();
      await updateDoc(docRef, { clicks: (current.clicks || 0) + 1 });
    } else {
      await addDoc(collection(db, ATTRIBUTION_COLLECTION), {
        postId,
        platform,
        clicks: 1,
        leads: 0,
        revenue: 0,
        date: Timestamp.now()
      });
    }
  },

  async trackLeadFromPost(postId: string, leadId: string, value: number): Promise<void> {
    const existingQuery = query(
      collection(db, ATTRIBUTION_COLLECTION),
      where('postId', '==', postId)
    );
    const existing = await getDocs(existingQuery);

    if (!existing.empty) {
      const docRef = existing.docs[0].ref;
      const current = existing.docs[0].data();
      await updateDoc(docRef, {
        leads: (current.leads || 0) + 1,
        revenue: (current.revenue || 0) + value
      });
    }
  },

  async getPostAttribution(postId: string): Promise<AttributionRecord | null> {
    const q = query(
      collection(db, ATTRIBUTION_COLLECTION),
      where('postId', '==', postId)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;

    const data = snapshot.docs[0].data();
    return {
      id: snapshot.docs[0].id,
      postId: data.postId,
      campaignId: data.campaignId,
      platform: data.platform,
      clicks: data.clicks || 0,
      leads: data.leads || 0,
      revenue: data.revenue || 0,
      date: data.date?.toDate?.()?.toISOString() || new Date().toISOString()
    };
  },

  async getCampaignAttribution(campaignId: string): Promise<AttributionRecord[]> {
    const q = query(
      collection(db, ATTRIBUTION_COLLECTION),
      where('campaignId', '==', campaignId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as AttributionRecord));
  },

  async getPlatformAnalytics(uid: string, platform?: Platform): Promise<ROIMetrics> {
    let q = query(collection(db, ATTRIBUTION_COLLECTION));
    if (platform) {
      q = query(collection(db, ATTRIBUTION_COLLECTION), where('platform', '==', platform));
    }

    const snapshot = await getDocs(q);
    const records = snapshot.docs.map(doc => doc.data() as AttributionRecord);

    const totalClicks = records.reduce((sum, r) => sum + (r.clicks || 0), 0);
    const totalLeads = records.reduce((sum, r) => sum + (r.leads || 0), 0);
    const totalRevenue = records.reduce((sum, r) => sum + (r.revenue || 0), 0);
    const estimatedSpend = totalLeads * 10;

    return {
      totalSpend: estimatedSpend,
      totalRevenue,
      totalLeads,
      totalClicks,
      roi: estimatedSpend > 0 ? ((totalRevenue - estimatedSpend) / estimatedSpend) * 100 : 0,
      costPerLead: totalLeads > 0 ? estimatedSpend / totalLeads : 0,
      conversionRate: totalClicks > 0 ? (totalLeads / totalClicks) * 100 : 0
    };
  },

  async getRevenueByPlatform(uid: string): Promise<{ platform: Platform; revenue: number }[]> {
    const platforms = Object.values(Platform);
    const results: { platform: Platform; revenue: number }[] = [];

    for (const platform of platforms) {
      const q = query(
        collection(db, ATTRIBUTION_COLLECTION),
        where('platform', '==', platform)
      );
      const snapshot = await getDocs(q);
      const totalRevenue = snapshot.docs.reduce((sum, doc) => sum + (doc.data().revenue || 0), 0);
      if (totalRevenue > 0) {
        results.push({ platform, revenue: totalRevenue });
      }
    }

    return results.sort((a, b) => b.revenue - a.revenue);
  }
};