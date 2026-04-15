'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CampaignModal from '@/components/CampaignModal';
import { Campaign } from '@/lib/types';

export default function NewCampaignPage() {
  const router = useRouter();
  const [showModal, setShowModal] = useState(true);

  const handleCreated = (campaign: Campaign) => {
    router.push(`/campaigns/${campaign.id}`);
  };

  const handleClose = () => {
    router.push('/campaigns');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <CampaignModal
        isOpen={showModal}
        onClose={handleClose}
        onCreated={handleCreated}
      />
    </div>
  );
}
