'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { internationalRateCardService } from '@/services/internationalRateCardService';
import { IntlRateCardForm } from '@/components/rateCards/international/IntlRateCardForm';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import type { IntlRateCard, IntlRateCardFormData } from '@/types/internationalRateCard';
import { useCan } from '@/hooks/useCan';
import { ReadOnly } from '@/components/shared/ReadOnly';

const toFormData = (c: IntlRateCard): IntlRateCardFormData => {
  const { id, courierId, createdAt, updatedAt, ...rest } = c;
  void id; void courierId; void createdAt; void updatedAt;
  return rest;
};

export default function EditIntlRateCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const canUpdate = useCan()('intl_rate_cards.update');

  const { data: card, isLoading, isError } = useQuery({
    queryKey: ['intl-rate-card', id],
    queryFn: () => internationalRateCardService.getById(id),
  });

  const mutation = useMutation({
    mutationFn: (data: IntlRateCardFormData) => internationalRateCardService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intl-rate-cards'] });
      queryClient.invalidateQueries({ queryKey: ['intl-rate-card', id] });
      toast.success('Rate card updated');
      router.push(ROUTES.ADMIN_INTL_RATE_CARDS);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div className="space-y-5 max-w-4xl">
      <Link href={ROUTES.ADMIN_INTL_RATE_CARDS} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft size={15} /> Back to International Rate Cards
      </Link>
      <h1 className="text-2xl font-semibold text-gray-900">{canUpdate ? 'Edit International Rate Card' : 'International Rate Card'}</h1>

      {isLoading ? (
        <div className="h-96 rounded-xl bg-gray-100 animate-pulse" />
      ) : isError || !card ? (
        <p className="text-sm text-red-500">Couldn&apos;t load this rate card.</p>
      ) : (
        <ReadOnly when={!canUpdate}>
          <IntlRateCardForm initial={toFormData(card)} submitting={mutation.isPending} submitLabel="Save Changes"
          onSubmit={(data) => mutation.mutate(data)} />
        </ReadOnly>
      )}
    </div>
  );
}
