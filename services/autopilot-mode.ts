import { db } from '../lib/firebase';
import { collection, addDoc, updateDoc, doc, query, where, getDocs, Timestamp, orderBy, onSnapshot } from 'firebase/firestore';
import { Message, BusinessProfile, Lead, LeadStage } from '../lib/types';
import { UniversalAIService } from '../lib/ai/universal';
import { AutopostService } from './autopost-service';

const MESSAGES_COLLECTION = 'messages';
const LEADS_COLLECTION = 'leads';

export interface AutopilotConfig {
  enabled: boolean;
  autoReplyDelay: number;
  sentimentThreshold: 'positive' | 'neutral' | 'all';
  maxRepliesPerDay: number;
}

const DEFAULT_CONFIG: AutopilotConfig = {
  enabled: true,
  autoReplyDelay: 5000,
  sentimentThreshold: 'neutral',
  maxRepliesPerDay: 50
};

export const AutopilotService = {
  async processMessage(
    message: Message,
    profile: BusinessProfile,
    config: AutopilotConfig = DEFAULT_CONFIG
  ): Promise<boolean> {
    if (!profile.integrations.autoPilotMode) {
      return false;
    }

    if (message.sentiment === 'negative') {
      console.log('[Autopilot] Skipping negative sentiment message');
      return false;
    }

    if (config.sentimentThreshold === 'positive' && message.sentiment !== 'positive') {
      return false;
    }

    try {
      const replyText = await UniversalAIService.generateReply(message, profile);
      const success = await AutopilotService.triggerAutoReply(message, replyText, profile);

      if (success && message.isLead) {
        await AutopilotService.updateLeadEngagement(message);
      }

      return success;
    } catch (error) {
      console.error('[Autopilot] Failed to process message:', error);
      return false;
    }
  },

  async triggerAutoReply(
    message: Message,
    replyText: string,
    profile: BusinessProfile
  ): Promise<boolean> {
    return await AutopostService.triggerRealReply(message, replyText, profile);
  },

  async updateLeadEngagement(message: Message): Promise<void> {
    if (!message.isLead) return;

    const q = query(
      collection(db, LEADS_COLLECTION),
      where('name', '==', message.sender)
    );
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const leadRef = snapshot.docs[0].ref;
      const lead = snapshot.docs[0].data() as Lead;

      await updateDoc(leadRef, {
        lastContact: Timestamp.now(),
        notes: `Auto-replied on ${new Date().toISOString()}: ${message.content.substring(0, 100)}`
      });
    }
  },

  async getUnreadMessages(uid: string): Promise<Message[]> {
    const q = query(
      collection(db, MESSAGES_COLLECTION),
      where('uid', '==', uid),
      where('read', '==', false),
      orderBy('timestamp', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Message));
  },

  async markMessageReplied(messageId: string): Promise<void> {
    await updateDoc(doc(db, MESSAGES_COLLECTION, messageId), {
      replied: true,
      read: true
    });
  },

  subscribeToNewMessages(
    uid: string,
    callback: (message: Message) => void
  ): () => void {
    const q = query(
      collection(db, MESSAGES_COLLECTION),
      where('uid', '==', uid),
      where('read', '==', false)
    );

    return onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          callback({
            id: change.doc.id,
            ...change.doc.data()
          } as Message);
        }
      });
    });
  },

  async getAutopilotStats(uid: string): Promise<{ repliesToday: number; leadsEngaged: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const q = query(
      collection(db, MESSAGES_COLLECTION),
      where('uid', '==', uid),
      where('replied', '==', true),
      where('timestamp', '>=', Timestamp.fromDate(today))
    );

    const snapshot = await getDocs(q);
    const leadsQuery = query(
      collection(db, LEADS_COLLECTION),
      where('uid', '==', uid)
    );
    const leadsSnapshot = await getDocs(leadsQuery);

    return {
      repliesToday: snapshot.size,
      leadsEngaged: leadsSnapshot.size
    };
  }
};