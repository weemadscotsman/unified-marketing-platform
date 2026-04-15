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

export interface TikTokPostResult {
  success: boolean;
  postId?: string;
  error?: string;
}

export async function postToTikTok(
  videoUrl: string,
  caption: string,
  accessToken: string
): Promise<TikTokPostResult> {
  console.log('[TikTok API] Preparing video post');

  try {
    const response = await fetchWithRetry('https://open.tiktokapis.com/v2/post/publish/', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        post_info: {
          title: caption,
          privacy_level: 'SELF_ONLY',
          disable_comment: false,
          disable_share: false
        },
        source_info: {
          source: 'API_PUBLISHER',
          video_url: videoUrl
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      return { success: true, postId: data.post_id };
    }

    const errorText = await response.text();
    return { success: false, error: errorText };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function postTikTokWithImage(
  images: string[],
  caption: string,
  accessToken: string
): Promise<TikTokPostResult> {
  console.log('[TikTok API] Preparing image post');

  try {
    const response = await fetchWithRetry('https://open.tiktokapis.com/v2/post/publish/image_list/', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        post_info: {
          title: caption,
          image_list: images.map((url, index) => ({ url, cover_image_index: index === 0 ? 0 : undefined }))
        },
        source_info: {
          source: 'API_PUBLISHER'
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      return { success: true, postId: data.post_id };
    }

    return { success: false, error: 'Failed to post to TikTok' };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}