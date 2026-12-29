'use client';

import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, CheckCircle, XCircle, Globe, MapPin, Eye } from 'lucide-react';
import { internationalRateCardService } from '@/services/internationalRateCardService';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import { useCan } from '@/hooks/useCan';

const PARTNER_COLORS: Record<string, string> = {
  UPS: 'bg-amber-50 text-amber-700',
  FEDEX: 'bg-purple-50 text-purple-700',
  DHL: 'bg-yellow-50 text-yellow-700',
  ARAMEX: 'bg-red-50 text-red-700',
  GPX: 'bg-blue-50 text-blue-700',
};

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function IntlRateCardsPage() {
  const router = useRouter();
  const can = useCan();
  const queryClient = useQueryClient();

  const { data: cards = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['intl-rate-cards'],
    queryFn: internationalRateCardService.list,
  });

  const setActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      internationalRateCardService.setActive(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intl-rate-cards'] });
      toast.success('Rate card updated');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: internationalRateCardService.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intl-rate-cards'] });
      toast.success('Rate card deleted');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    deleteMutation.mutate(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">International Rate Cards</h1>
          <p className="mt-1 text-sm text-gray-500">
            Partner tariffs (UPS, FedEx, DHL, GPX…) — zones, weight slabs and surcharges.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {can('oda.view') && (<Button variant="outline" onClick={() => router.push(ROUTES.ADMIN_INTL_ODA)} className="flex items-center gap-2">
            <MapPin size={16} /> ODA Master
          </Button>)}
          {can('intl_rate_cards.create') && (<Button onClick={() => router.push(ROUTES.ADMIN_INTL_RATE_CARDS_NEW)} className="flex items-center gap-2">
            <Plus size={16} /> Create Rate Card
          </Button>)}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-gray-700 font-medium">Couldn&apos;t load rate cards</p>
          <Button variant="outline" onClick={() => refetch()} className="mt-4">Retry</Button>
        </div>
      ) : cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-full bg-brand-light flex items-center justify-center mb-4">
            <Globe size={24} className="text-brand" />
          </div>
          <p className="text-gray-700 font-medium">No international rate cards yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">
            Import a partner sheet via the seed scripts, or create one manually.
          </p>
          {can('intl_rate_cards.create') && (<Button onClick={() => router.push(ROUTES.ADMIN_INTL_RATE_CARDS_NEW)}>Create Rate Card</Button>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div key={card.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold mb-1 ${PARTNER_COLORS[card.partner] ?? 'bg-gray-100 text-gray-600'}`}>
                    {card.partner}
                  </span>
                  <p className="font-semibold text-gray-900 truncate">{card.name}</p>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  card.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {card.isActive ? <><CheckCircle size={11} />Active</> : <><XCircle size={11} />Inactive</>}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-gray-400">Zones</p>
                  <p className="font-medium text-gray-700 mt-0.5">{card.zoneCount}</p>
                </div>
                <div className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-gray-400">Products</p>
                  <p className="font-medium text-gray-700 mt-0.5 truncate" title={card.products.join(', ')}>{card.products.join(', ') || '—'}</p>
                </div>
                <div className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-gray-400">Effective</p>
                  <p className="font-medium text-gray-700 mt-0.5">{fmtDate(card.effectiveFrom)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-gray-400">Expires</p>
                  <p className="font-medium text-gray-700 mt-0.5">{fmtDate(card.effectiveTo)}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                {can('intl_rate_cards.update') && (<button
                  onClick={() => setActiveMutation.mutate({ id: card.id, isActive: !card.isActive })}
                  disabled={setActiveMutation.isPending}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 ${
                    card.isActive ? 'text-gray-500 hover:bg-gray-100' : 'text-green-600 hover:bg-green-50'
                  }`}
                >
                  {card.isActive ? 'Deactivate' : 'Activate'}
                </button>)}
                <button
                  onClick={() => router.push(ROUTES.ADMIN_INTL_RATE_CARD_EDIT(card.id))}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-brand hover:bg-brand-light rounded-lg transition-colors"
                >
                  {can('intl_rate_cards.update') ? <><Edit2 size={13} /> Edit</> : <><Eye size={13} /> View</>}
                </button>
                {can('intl_rate_cards.delete') && (<button
                  onClick={() => handleDelete(card.id, card.name)}
                  disabled={deleteMutation.isPending}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                >
                  <Trash2 size={13} />
                </button>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
