'use client';

import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, CheckCircle, XCircle, Lock } from 'lucide-react';
import { rateCardService } from '@/services/rateCardService';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';

export default function RateCardsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: cards = [], isLoading } = useQuery({
    queryKey: ['rate-cards'],
    queryFn: rateCardService.list,
  });

  const deleteMutation = useMutation({
    mutationFn: rateCardService.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rate-cards'] });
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
          <h1 className="text-2xl font-semibold text-gray-900">Rate Cards</h1>
          <p className="mt-1 text-sm text-gray-500">Manage B2B pricing — zone matrix and surcharges.</p>
        </div>
        <Button onClick={() => router.push(ROUTES.ADMIN_RATE_CARDS_NEW)} className="flex items-center gap-2">
          <Plus size={16} />
          Create Rate Card
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-full bg-brand-light flex items-center justify-center mb-4">
            <Plus size={24} className="text-brand" />
          </div>
          <p className="text-gray-700 font-medium">No rate cards yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">Create one to start calculating shipping costs.</p>
          <Button onClick={() => router.push(ROUTES.ADMIN_RATE_CARDS_NEW)}>Create Rate Card</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div key={card.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{card.name}</p>
                  {card.description && (
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{card.description}</p>
                  )}
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  card.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {card.isActive ? <><CheckCircle size={11} />Active</> : <><XCircle size={11} />Inactive</>}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: 'COD Charge', value: `${card.codChargeValue}${card.codChargeType === 'percent' ? '%' : '₹'}${card.codChargeMin ? ` (min ₹${card.codChargeMin})` : ''}` },
                  { label: 'Fuel Surcharge', value: card.fuelSurchargePercent != null ? `${card.fuelSurchargePercent}%` : '—' },
                  { label: 'RTO', value: `${card.rtoPercent}% of fwd` },
                  { label: 'Min Freight', value: card.minFreightPerDocket != null ? `₹${card.minFreightPerDocket}` : '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-lg px-3 py-2">
                    <p className="text-gray-400">{label}</p>
                    <p className="font-medium text-gray-700 mt-0.5">{value}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-gray-400">
                Created {new Date(card.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>

              <div className="flex gap-2 pt-1 border-t border-gray-100">
                {!card.courierId && !card.endClientId ? (
                  <div className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-gray-400">
                    <Lock size={13} /> Default — read only
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => router.push(ROUTES.ADMIN_RATE_CARD_EDIT(card.id))}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-brand hover:bg-brand-light rounded-lg transition-colors"
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(card.id, card.name)}
                      disabled={deleteMutation.isPending}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
