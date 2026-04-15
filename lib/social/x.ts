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
    console.log(`[X API] Request failed. Retrying in ${delay}ms... (${retries} attempts left)`);
    await new Promise(res => setTimeout(res, delay));
    return fetchWithRetry(url, options, retries - 1, delay * 2);
  }
};

export interface XPostResult {
  success: boolean;
  postId?: string;
  error?: string;
}

export async function postToX(post: SocialPost, apiKey: string): Promise<XPostResult> {
  console.log(`[X API] Posting to Twitter: "${post.content.substring(0, 50)}..."`);

  try {
    const response = await fetchWithRetry('https://api.twitter.com/2/tweets', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: post.content })
    });

    if (response.ok) {
      const data = await response.json();
      return { success: true, postId: data.data?.id };
    }

    const errorText = await response.text();
    console.error('[X API] Error:', errorText);
    return { success: false, error: errorText };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error('[X API] Exception:', error);
    return { success: false, error };
  }
}

export async function deleteTweet(tweetId: string, apiKey: string): Promise<boolean> {
  try {
    const response = await fetchWithRetry(`https://api.twitter.com/2/tweets/${tweetId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function getXTimeline(apiKey: string, maxResults: number = 10): Promise<unknown[]> {
  try {
    const response = await fetchWithRetry(
      `https://api.twitter.com/2/users/me/tweets?max_results=${maxResults}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.ok) {
      const data = await response.json();
      return data.data || [];
    }
    return [];
  } catch {
    return [];
  }
}