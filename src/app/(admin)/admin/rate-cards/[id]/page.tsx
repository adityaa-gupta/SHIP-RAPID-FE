'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { rateCardService } from '@/services/rateCardService';
import { RateCardForm } from '@/components/rateCards/RateCardForm';

export default function EditRateCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const { data: card, isLoading } = useQuery({
    queryKey: ['rate-card', id],
    queryFn:  () => rateCardService.getById(id),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  if (!card) return null;

  return <RateCardForm key={card.id + '-' + card.updatedAt} existing={card} />;
}
