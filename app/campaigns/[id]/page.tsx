'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function CampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;

  useEffect(() => {
    if (campaignId) {
      router.replace(`/campaign/${campaignId}/tabs/strategy`);
    }
  }, [campaignId, router]);

  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-slate-400">Redirecting to campaign...</div>
    </div>
  );
}
