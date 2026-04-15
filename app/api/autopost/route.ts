import { NextResponse } from 'next/server';
import { AutopostService, PostResult } from '@/services/autopost-service';
import { SocialPost, BusinessProfile } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { post, profile } = body as {
      post: SocialPost;
      profile: BusinessProfile;
    };

    if (!post || !profile) {
      return NextResponse.json(
        { error: 'Missing required fields: post and profile' },
        { status: 400 }
      );
    }

    const result: PostResult = await AutopostService.triggerRealPost(post, profile);

    if (result.success) {
      return NextResponse.json({
        success: true,
        postId: post.id,
        platform: result.platform,
        message: `Post successfully published to ${result.platform}`
      });
    } else {
      return NextResponse.json({
        success: false,
        error: result.error || 'Failed to publish post',
        platform: result.platform
      }, { status: 400 });
    }
  } catch (error) {
    console.error('Error triggering real post:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
