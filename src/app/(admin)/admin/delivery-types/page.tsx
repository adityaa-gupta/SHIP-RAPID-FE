'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { deliveryTypeService } from '@/services/deliveryTypeService';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import type { DeliveryTypeRecord } from '@/types/deliveryType';
import { useCan } from '@/hooks/useCan';

const KEY_COLORS: Record<string, string> = {
  b2b:           'bg-blue-100 text-blue-700',
  b2c:           'bg-orange-100 text-orange-700',
  sdd:           'bg-purple-100 text-purple-700',
  ndd:           'bg-green-100 text-green-700',
  hyperlocal:    'bg-pink-100 text-pink-700',
  international: 'bg-indigo-100 text-indigo-700',
};

function DeliveryTypeCard({ dt }: { dt: DeliveryTypeRecord }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const canUpdate = useCan()('delivery_types.update');

  const toggleMutation = useMutation({
    mutationFn: () => deliveryTypeService.toggleActive(dt.key, !dt.isActive),
    onSuccess:  (updated) => {
      queryClient.setQueryData<DeliveryTypeRecord[]>(['delivery-types'], (prev) =>
        prev?.map(d => d.key === dt.key ? updated : d),
      );
      toast.success(`${dt.name} ${updated.isActive ? 'activated' : 'deactivated'}`);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const badgeClass = KEY_COLORS[dt.key] ?? 'bg-gray-100 text-gray-700';

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className={`shrink-0 text-xs font-bold uppercase px-2.5 py-1 rounded-full ${badgeClass}`}>
              {dt.key}
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 text-sm">{dt.name}</p>
              <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{dt.description}</p>
            </div>
          </div>

          {/* Active toggle */}
          <button
            onClick={(e) => { e.stopPropagation(); toggleMutation.mutate(); }}
            disabled={toggleMutation.isPending || !canUpdate}
            className="shrink-0 mt-0.5"
            title={!canUpdate ? undefined : dt.isActive ? 'Click to deactivate' : 'Click to activate'}
          >
            {dt.isActive
              ? <CheckCircle2 size={22} className="text-green-500 hover:text-green-600 transition-colors" />
              : <XCircle size={22} className="text-gray-300 hover:text-gray-400 transition-colors" />
            }
          </button>
        </div>

        {/* Config summary */}
        <div className="mt-4 flex gap-4 text-xs text-gray-500">
          <span>Min: <span className="font-medium text-gray-700">{dt.config.minWeightKg ?? '—'} kg</span></span>
          <span>Max: <span className="font-medium text-gray-700">{dt.config.maxWeightKg ?? '—'} kg</span></span>
          <span className={`ml-auto font-medium ${dt.isActive ? 'text-green-600' : 'text-gray-400'}`}>
            {dt.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Configure CTA */}
      <button
        onClick={() => router.push(ROUTES.ADMIN_DELIVERY_TYPE_DETAIL(dt.key))}
        className="w-full flex items-center justify-between px-5 py-3 text-xs font-medium text-brand border-t border-gray-100 hover:bg-orange-50 transition-colors rounded-b-xl"
      >
        {canUpdate ? 'Configure' : 'View'}
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

export default function DeliveryTypesPage() {
  const { data: types, isLoading } = useQuery({
    queryKey: ['delivery-types'],
    queryFn:  deliveryTypeService.list,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Delivery Types</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage delivery type availability, weight limits, and serviceable pincodes.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(types ?? []).map(dt => <DeliveryTypeCard key={dt.key} dt={dt} />)}
        </div>
      )}
    </div>
  );
}
