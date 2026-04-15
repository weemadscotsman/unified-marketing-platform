import { NextResponse } from 'next/server';
import { ContentAutomationService } from '@/services/content-automation';
import { Campaign, BusinessProfile } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { campaignId, count, profile, uid } = body as {
      campaignId: string;
      count?: number;
      profile: BusinessProfile;
      uid?: string;
    };

    if (!campaignId || !profile) {
      return NextResponse.json(
        { error: 'Missing required fields: campaignId and profile' },
        { status: 400 }
      );
    }

    const campaign: Campaign = {
      id: campaignId,
      name: '',
      goal: '',
      tone: profile.tone,
      platforms: profile.platforms,
      active: true,
      createdAt: new Date().toISOString(),
      uid: uid || ''
    };

    const posts = await ContentAutomationService.generateAndQueuePosts(
      campaign,
      profile,
      count || 3
    );

    return NextResponse.json({ posts }, { status: 201 });
  } catch (error) {
    console.error('Error creating posts:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
