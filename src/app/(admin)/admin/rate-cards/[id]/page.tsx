'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { rateCardService } from '@/services/rateCardService';
import { RateCardForm } from '@/components/rateCards/RateCardForm';
import { useCan } from '@/hooks/useCan';
import { ReadOnly } from '@/components/shared/ReadOnly';
import { ROUTES } from '@/constants/routes';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function EditRateCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const canUpdate = useCan()('rate_cards.update');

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

  return (
    <>
      {!canUpdate && (
        <Link href={ROUTES.ADMIN_RATE_CARDS} className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={15} /> Back to Rate Cards
        </Link>
      )}
      <ReadOnly when={!canUpdate}>
        <RateCardForm key={card.id + '-' + card.updatedAt} existing={card} readOnly={!canUpdate} />
      </ReadOnly>
    </>
  );
}
