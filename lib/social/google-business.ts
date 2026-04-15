import { SocialPost } from '../types';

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

export interface GoogleBusinessPostResult {
  success: boolean;
  postId?: string;
  error?: string;
}

export interface GoogleBusinessLocation {
  locationId: string;
  name: string;
  address: string;
}

export async function postToGoogleBusiness(
  post: SocialPost,
  accessToken: string,
  locationId: string
): Promise<GoogleBusinessPostResult> {
  console.log('[Google Business API] Creating post');

  try {
    const response = await fetchWithRetry(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${locationId}/posts`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          post: {
            content: post.content,
            callToAction: {
              actionType: 'LEARN_MORE',
              url: post.imageUrl || 'https://example.com'
            },
            media: post.imageUrl ? [{ mediaFormat: 'PHOTO', sourceUrl: post.imageUrl }] : []
          },
          languageCode: 'en-US'
        })
      }
    );

    if (response.ok) {
      const data = await response.json();
      return { success: true, postId: data.name };
    }

    const errorText = await response.text();
    return { success: false, error: errorText };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function getGoogleBusinessLocations(accessToken: string, accountId: string): Promise<GoogleBusinessLocation[]> {
  try {
    const response = await fetchWithRetry(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${accountId}/locations`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.ok) {
      const data = await response.json();
      return data.locations || [];
    }
    return [];
  } catch {
    return [];
  }
}