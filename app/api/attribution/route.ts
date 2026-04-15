import { NextResponse } from 'next/server';
import { AttributionService, ROIMetrics } from '@/services/attribution';
import { Platform } from '@/lib/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid');
    const platformParam = searchParams.get('platform');

    if (!uid) {
      return NextResponse.json(
        { error: 'Missing required query parameter: uid' },
        { status: 400 }
      );
    }

    let platform: Platform | undefined;
    if (platformParam) {
      if (!Object.values(Platform).includes(platformParam as Platform)) {
        return NextResponse.json(
          { error: `Invalid platform. Must be one of: ${Object.values(Platform).join(', ')}` },
          { status: 400 }
        );
      }
      platform = platformParam as Platform;
    }

    const roiMetrics: ROIMetrics = await AttributionService.getPlatformAnalytics(uid, platform);
    const revenueByPlatform = await AttributionService.getRevenueByPlatform(uid);

    return NextResponse.json({
      metrics: roiMetrics,
      revenueByPlatform
    });
  } catch (error) {
    console.error('Error fetching attribution analytics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
