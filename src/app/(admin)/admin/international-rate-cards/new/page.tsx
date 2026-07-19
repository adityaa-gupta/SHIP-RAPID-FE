'use client';

import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { internationalRateCardService } from '@/services/internationalRateCardService';
import { IntlRateCardForm, emptyIntlCard } from '@/components/rateCards/international/IntlRateCardForm';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import type { IntlRateCardFormData } from '@/types/internationalRateCard';

export default function NewIntlRateCardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: IntlRateCardFormData) => internationalRateCardService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intl-rate-cards'] });
      toast.success('Rate card created');
      router.push(ROUTES.ADMIN_INTL_RATE_CARDS);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div className="space-y-5 max-w-4xl">
      <Link href={ROUTES.ADMIN_INTL_RATE_CARDS} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft size={15} /> Back to International Rate Cards
      </Link>
      <h1 className="text-2xl font-semibold text-gray-900">Create International Rate Card</h1>
      <IntlRateCardForm initial={emptyIntlCard()} submitting={mutation.isPending} submitLabel="Create Rate Card"
        onSubmit={(data) => mutation.mutate(data)} />
    </div>
  );
}
