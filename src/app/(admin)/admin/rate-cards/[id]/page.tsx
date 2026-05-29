'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { rateCardService } from '@/services/rateCardService';
import { RateCardForm } from '@/components/rateCards/RateCardForm';
import { ROUTES } from '@/constants/routes';

export default function EditRateCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const { data: card, isLoading } = useQuery({
    queryKey: ['rate-card', id],
    queryFn:  () => rateCardService.getById(id),
  });

  useEffect(() => {
    if (card && !card.courierId && !card.endClientId) {
      router.replace(ROUTES.ADMIN_RATE_CARDS);
    }
  }, [card, router]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  if (!card || (!card.courierId && !card.endClientId)) return null;

  return <RateCardForm key={card.id + '-' + card.updatedAt} existing={card} />;
}
