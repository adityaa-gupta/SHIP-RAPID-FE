'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertCircle, Truck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { adminDispatchOrder, adminGetDispatchOptions } from '@/services/orderService';
import { extractApiError } from '@/utils/apiError';

interface Props {
  orderId:     string;
  orderNumber: string;
  onClose:     () => void;
}

export function SendToPartnerModal({ orderId, orderNumber, onClose }: Props) {
  const queryClient = useQueryClient();
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [courierId, setCourierId] = useState<number | null>(null); // null = partner picks

  const { data: partners, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dispatch-options', orderId],
    queryFn:  () => adminGetDispatchOptions(orderId),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const mutation = useMutation({
    mutationFn: () => adminDispatchOrder(orderId, { partnerId: partnerId!, courierId }),
    onSuccess: (order) => {
      toast.success(`Sent to ${order.partnerCourierName ?? 'partner'}. AWB ${order.awb}`);
      onClose();
    },
    onError: (err) => toast.error(extractApiError(err)),
    // Also on failure: the order now carries the partner's error message.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    },
  });

  const selected = partners?.find((p) => p.partnerId === partnerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-to-partner-title"
        className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-lg max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 id="send-to-partner-title" className="text-base font-semibold text-gray-900">
            Send {orderNumber} to a delivery partner
          </h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={mutation.isPending}
            className="p-1 rounded hover:bg-gray-100 text-gray-400 disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto">
          {isLoading && (
            <>
              <p className="text-xs text-gray-500">Checking partners for this route…</p>
              {[0, 1].map((i) => <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />)}
            </>
          )}

          {isError && (
            <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-center">
              <AlertCircle className="mx-auto text-red-400 mb-2" size={18} />
              <p className="text-sm text-red-700 mb-3">{extractApiError(error)}</p>
              <Button variant="outline" type="button" onClick={() => refetch()}>Retry</Button>
            </div>
          )}

          {partners?.length === 0 && (
            <div className="py-8 text-center">
              <Truck className="mx-auto text-gray-300 mb-2" size={22} />
              <p className="text-sm text-gray-600">No active partner handles this delivery type.</p>
            </div>
          )}

          {partners?.map((p) => {
            const checked  = p.partnerId === partnerId;
            const cheapest = p.couriers[0];
            return (
              <div
                key={p.partnerId}
                className={`border rounded-lg ${checked ? 'border-brand ring-1 ring-brand' : 'border-gray-200'} ${p.available ? '' : 'bg-gray-50'}`}
              >
                <label className={`flex items-center gap-3 p-4 ${p.available ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                  <input
                    type="radio"
                    name="partner"
                    className="accent-brand"
                    checked={checked}
                    disabled={!p.available || mutation.isPending}
                    onChange={() => { setPartnerId(p.partnerId); setCourierId(null); }}
                  />
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm font-medium ${p.available ? 'text-gray-900' : 'text-gray-500'}`}>{p.name}</span>
                    {!p.available && <span className="block text-xs text-red-600 mt-0.5 break-words">{p.reason}</span>}
                    {p.available && !cheapest && <span className="block text-xs text-gray-500 mt-0.5">Rate not provided by partner</span>}
                  </span>
                  {p.available && cheapest && (
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      from <span className="text-sm font-medium text-gray-900">₹{cheapest.totalCharges.toFixed(2)}</span>
                    </span>
                  )}
                </label>

                {checked && p.couriers.length > 0 && (
                  <div className="px-4 pb-4">
                    <label htmlFor="courier" className="block text-xs font-medium text-gray-600 mb-1">Courier</label>
                    <select
                      id="courier"
                      value={courierId ?? ''}
                      disabled={mutation.isPending}
                      onChange={(e) => setCourierId(e.target.value ? Number(e.target.value) : null)}
                      className="w-full h-10 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand bg-white"
                    >
                      <option value="">Automatic (first courier that accepts)</option>
                      {p.couriers.map((c) => (
                        <option key={c.courierId} value={c.courierId}>
                          {c.courierName} · ₹{c.totalCharges.toFixed(2)}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-400">
                      Some listed couriers may reject the order. Automatic moves on to the next one.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 border-t border-gray-100 bg-gray-50/50">
          <p className="flex-1 text-xs text-gray-500">
            {mutation.isPending ? 'Booking, this can take up to a minute…' : 'This books a real shipment.'}
          </p>
          <Button variant="outline" onClick={onClose} type="button" disabled={mutation.isPending}>Cancel</Button>
          <Button type="button" onClick={() => mutation.mutate()} disabled={!selected?.available} loading={mutation.isPending}>
            Send order
          </Button>
        </div>
      </div>
    </div>
  );
}
