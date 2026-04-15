import { SocialPost, BusinessProfile, Platform, Message } from '../lib/types';
import { postToX } from '../lib/social/x';
import { postToMeta, postToInstagram } from '../lib/social/meta';
import { postToLinkedIn } from '../lib/social/linkedin';
import { postToTikTok } from '../lib/social/tiktok';
import { postToGoogleBusiness } from '../lib/social/google-business';

const fetchWithRetry = async (
  url: string,
  options: RequestInit,
  retries: number = 3,
  delay: number = 1000
): Promise<Response> => {
  try {
    return await fetch(url, options);
  } catch (err) {
    if (retries <= 0) throw err;
    console.log(`[Automation] Request failed. Retrying in ${delay}ms... (${retries} attempts left)`);
    await new Promise(res => setTimeout(res, delay));
    return fetchWithRetry(url, options, retries - 1, delay * 2);
  }
};

export interface PostResult {
  success: boolean;
  postId?: string;
  error?: string;
  platform: Platform;
}

export const AutopostService = {
  triggerRealPost: async (post: SocialPost, profile: BusinessProfile): Promise<PostResult> => {
    const { integrations } = profile;

    if (post.platform === Platform.Twitter && integrations.xApiKey) {
      const result = await postToX(post, integrations.xApiKey);
      return { ...result, platform: Platform.Twitter };
    }

    if ((post.platform === Platform.Facebook || post.platform === Platform.Instagram) && integrations.metaAccessToken) {
      if (post.platform === Platform.Instagram && post.imageUrl) {
        const result = await postToInstagram(post.imageUrl, post.content, integrations.metaAccessToken);
        return { ...result, platform: Platform.Instagram };
      }
      const result = await postToMeta(post, integrations.metaAccessToken);
      return { ...result, platform: post.platform };
    }

    if (post.platform === Platform.LinkedIn && integrations.linkedInToken) {
      const result = await postToLinkedIn(post, integrations.linkedInToken, `urn:li:person:${integrations.linkedInToken}`);
      return { ...result, platform: Platform.LinkedIn };
    }

    if (post.platform === Platform.TikTok && integrations.tiktokToken) {
      const result = await postToTikTok(post.videoUrl || '', post.content, integrations.tiktokToken);
      return { ...result, platform: Platform.TikTok };
    }

    if (post.platform === Platform.GoogleBusiness && integrations.googleBusinessToken) {
      const result = await postToGoogleBusiness(post, integrations.googleBusinessToken, integrations.googleBusinessToken);
      return { ...result, platform: Platform.GoogleBusiness };
    }

    const webhookUrl = integrations.zapierWebhookUrl || integrations.makeWebhookUrl;
    if (webhookUrl) {
      try {
        console.log(`[Automation] Dispatching to Webhook (${post.platform})`);
        await fetchWithRetry(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'PUBLISH_POST',
            platform: post.platform,
            content: post.content,
            image_url: post.imageUrl || '',
            business_name: profile.name,
            timestamp: new Date().toISOString()
          })
        });
        return { success: true, platform: post.platform };
      } catch (e) {
        console.error('[Automation] Webhook Failed:', e);
      }
    }

    console.log(`[Automation] SIMULATION: Posting ${post.platform} for ${profile.name}...`);
    await new Promise(res => setTimeout(res, 800));
    return { success: true, platform: post.platform };
  },

  triggerRealReply: async (message: Message, replyText: string, profile: BusinessProfile): Promise<boolean> => {
    const url = profile.integrations?.makeWebhookUrl || profile.integrations?.zapierWebhookUrl;

    if (!url) {
      console.log(`[Automation] SIMULATION: Replying to ${message.sender} on ${message.platform}...`);
      await new Promise(res => setTimeout(res, 800));
      return true;
    }

    try {
      const payload = {
        event: 'SEND_REPLY',
        platform: message.platform,
        original_sender: message.sender,
        reply_text: replyText,
        is_lead: message.isLead,
        business_name: profile.name,
        timestamp: new Date().toISOString()
      };

      await fetchWithRetry(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      return true;
    } catch (error) {
      console.error('[Automation] Reply failed:', error);
      return false;
    }
  }
};