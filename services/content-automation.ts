import { db } from '../lib/firebase';
import { collection, addDoc, updateDoc, doc, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { SocialPost, PostStatus, Campaign, BusinessProfile, ContentQueueItem } from '../lib/types';
import { UniversalAIService } from '../lib/ai/universal';
import { AutopostService } from './autopost-service';

const CONTENT_QUEUE_COLLECTION = 'contentQueue';
const POSTS_COLLECTION = 'posts';

export const ContentAutomationService = {
  async generateAndQueuePosts(
    campaign: Campaign,
    profile: BusinessProfile,
    count: number = 3
  ): Promise<SocialPost[]> {
    const posts = await UniversalAIService.generatePosts(campaign, profile, count);

    const savedPosts: SocialPost[] = [];
    for (const post of posts) {
      const docRef = await addDoc(collection(db, POSTS_COLLECTION), {
        ...post,
        createdAt: Timestamp.now()
      });
      savedPosts.push({ ...post, id: docRef.id });
    }

    return savedPosts;
  },

  async schedulePost(post: SocialPost, scheduledTime: Date): Promise<void> {
    await addDoc(collection(db, CONTENT_QUEUE_COLLECTION), {
      postId: post.id,
      post,
      scheduledTime: Timestamp.fromDate(scheduledTime),
      status: 'pending',
      retryCount: 0,
      createdAt: Timestamp.now()
    });

    await updateDoc(doc(db, POSTS_COLLECTION, post.id), {
      status: PostStatus.Scheduled,
      scheduledTime: Timestamp.fromDate(scheduledTime)
    });
  },

  async getQueuedContent(uid: string): Promise<ContentQueueItem[]> {
    const q = query(
      collection(db, CONTENT_QUEUE_COLLECTION),
      where('status', 'in', ['pending', 'processing']),
      orderBy('scheduledTime', 'asc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      post: doc.data().post as SocialPost,
      scheduledTime: (doc.data().scheduledTime as Timestamp).toDate().toISOString(),
      status: doc.data().status,
      retryCount: doc.data().retryCount
    }));
  },

  async processQueue(uid: string, profile: BusinessProfile): Promise<void> {
    const queuedItems = await this.getQueuedContent(uid);
    const now = new Date();

    for (const item of queuedItems) {
      const scheduledTime = new Date(item.scheduledTime);
      if (scheduledTime <= now && item.status === 'pending') {
        try {
          const result = await AutopostService.triggerRealPost(item.post, profile);

          await updateDoc(doc(db, CONTENT_QUEUE_COLLECTION, item.id), {
            status: result.success ? 'completed' : 'failed'
          });

          if (result.success) {
            await updateDoc(doc(db, POSTS_COLLECTION, item.post.id), {
              status: PostStatus.Posted,
              postedAt: Timestamp.now()
            });
          }
        } catch (error) {
          console.error(`Failed to process queue item ${item.id}:`, error);
          await updateDoc(doc(db, CONTENT_QUEUE_COLLECTION, item.id), {
            status: 'failed',
            retryCount: item.retryCount + 1
          });
        }
      }
    }
  },

  async getCampaignPosts(campaignId: string): Promise<SocialPost[]> {
    const q = query(
      collection(db, POSTS_COLLECTION),
      where('campaignId', '==', campaignId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as SocialPost));
  }
};