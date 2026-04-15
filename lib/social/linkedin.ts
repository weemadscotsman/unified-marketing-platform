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

export interface LinkedInPostResult {
  success: boolean;
  postUrn?: string;
  error?: string;
}

export async function postToLinkedIn(post: SocialPost, accessToken: string, authorUrn: string): Promise<LinkedInPostResult> {
  console.log('[LinkedIn API] Posting to professional feed');

  try {
    const response = await fetchWithRetry('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        author: authorUrn,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text: post.content },
            shareMediaCategory: post.imageUrl ? 'IMAGE' : 'NONE',
            media: post.imageUrl ? [{ status: 'READY', originalUrl: post.imageUrl }] : []
          }
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' }
      })
    });

    if (response.ok) {
      const data = await response.json();
      return { success: true, postUrn: data.id };
    }

    const errorText = await response.text();
    return { success: false, error: errorText };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function getLinkedInProfile(accessToken: string): Promise<unknown> {
  try {
    const response = await fetchWithRetry(
      'https://api.linkedin.com/v2/me',
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-Restli-Protocol-Version': '2.0.0'
        }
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