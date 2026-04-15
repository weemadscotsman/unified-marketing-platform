import { SocialPost, Platform } from '../types';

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
    await new Promise(res => setTimeout(res, delay));
    return fetchWithRetry(url, options, retries - 1, delay * 2);
  }
};

export interface MetaPostResult {
  success: boolean;
  postId?: string;
  error?: string;
}

export async function postToMeta(post: SocialPost, accessToken: string): Promise<MetaPostResult> {
  console.log(`[Meta API] Posting to ${post.platform}`);

  try {
    const endpoint = post.platform === Platform.Instagram ? 'me/media' : 'me/feed';

    const body: Record<string, unknown> = {
      message: post.content,
      access_token: accessToken
    };

    if (post.imageUrl) {
      body.url = post.imageUrl;
    }

    const response = await fetchWithRetry(
      `https://graph.facebook.com/v22.0/${endpoint}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }
    );

    if (response.ok) {
      const data = await response.json();
      return { success: true, postId: data.id };
    }

    const errorText = await response.text();
    return { success: false, error: errorText };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function postToInstagram(
  imageUrl: string,
  caption: string,
  accessToken: string
): Promise<MetaPostResult> {
  try {
    const containerResponse = await fetchWithRetry(
      'https://graph.facebook.com/v22.0/me/media',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: imageUrl,
          caption,
          access_token: accessToken
        })
      }
    );

    if (!containerResponse.ok) {
      const error = await containerResponse.text();
      return { success: false, error };
    }

    const container = await containerResponse.json();

    const publishResponse = await fetchWithRetry(
      `https://graph.facebook.com/v22.0/${container.id}/publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: accessToken })
      }
    );

    if (publishResponse.ok) {
      const data = await publishResponse.json();
      return { success: true, postId: data.id };
    }

    return { success: false, error: 'Failed to publish Instagram post' };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function getMetaInsights(accessToken: string): Promise<unknown> {
  try {
    const response = await fetchWithRetry(
      'https://graph.facebook.com/v22.0/me/insights?metric=page_post_engagements,page_impressions',
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: accessToken })
      }
    );

    if (response.ok) {
      return await response.json();
    }
    return {};
  } catch {
    return {};
  }
}