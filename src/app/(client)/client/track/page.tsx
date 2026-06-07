'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Search, Loader2, MapPin, Package as PackageIcon, ExternalLink } from 'lucide-react';
import { trackOrderByNumber, type OrderWithTracking } from '@/services/orderService';
import { OrderStatusTimeline } from '@/components/orders/OrderStatusTimeline';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';

const STATUS_COLORS: Record<string, string> = {
  created:          'bg-slate-100 text-slate-600',
  manifested:       'bg-slate-100 text-slate-600',
  picked_up:        'bg-sky-100 text-sky-700',
  in_transit:       'bg-sky-100 text-sky-700',
  out_for_delivery: 'bg-amber-100 text-amber-700',
  delivered:        'bg-green-100 text-green-700',
  rto_initiated:    'bg-orange-100 text-orange-700',
  rto_in_transit:   'bg-orange-100 text-orange-700',
  rto_delivered:    'bg-orange-100 text-orange-700',
  cancelled:        'bg-red-100 text-red-600',
  exception:        'bg-red-100 text-red-600',
};

function formatStatus(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const ORDER_NUMBER_PATTERN = /^SHL-\d{5}$/i;

export default function ClientTrackPage() {
  const router = useRouter();
  const [input, setInput]       = useState('');
  const [result, setResult]     = useState<OrderWithTracking | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (orderNumber: string) => trackOrderByNumber(orderNumber),
    onSuccess: (data) => {
      setResult(data);
      setErrorMsg(null);
    },
    onError: (err) => {
      setResult(null);
      setErrorMsg(extractApiError(err));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim().toUpperCase();
    if (!trimmed) return;
    if (!ORDER_NUMBER_PATTERN.test(trimmed)) {
      setResult(null);
      setErrorMsg('Order number must look like SHL-00025 (SHL- followed by 5 digits).');
      return;
    }
    mutation.mutate(trimmed);
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Track Shipment</h1>
        <p className="mt-1 text-sm text-gray-500">
          Enter your order number (e.g. <span className="font-mono text-gray-700">SHL-00025</span>) to see the current status and full timeline.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5"
      >
        <label htmlFor="orderNumber" className="block text-xs font-medium text-gray-600 mb-1.5">
          Order Number
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              id="orderNumber"
              type="text"
              value={input}
              onChange={(e) => { setInput(e.target.value); setErrorMsg(null); }}
              placeholder="SHL-00025"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand uppercase tracking-wider font-mono"
            />
          </div>
          <Button
            type="submit"
            loading={mutation.isPending}
            disabled={!input.trim()}
            className="sm:w-32 justify-center"
          >
            {mutation.isPending ? 'Tracking…' : 'Track'}
          </Button>
        </div>
        {errorMsg && (
          <p className="mt-2 text-xs text-red-600">{errorMsg}</p>
        )}
      </form>

      {mutation.isPending && (
        <div className="flex items-center justify-center py-10 text-gray-400 text-sm gap-2">
          <Loader2 size={14} className="animate-spin" /> Fetching your order…
        </div>
      )}

      {result && !mutation.isPending && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
            <div>
              <p className="text-base font-semibold text-gray-900">{result.order.orderNumber}</p>
              <p className="text-xs text-gray-400 mt-0.5">Created {formatDate(result.order.createdAt)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[result.order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                {formatStatus(result.order.status)}
              </span>
              <button
                type="button"
                onClick={() => router.push(ROUTES.CLIENT_ORDER_DETAIL(result.order.id))}
                className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
              >
                View full detail <ExternalLink size={11} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-5 bg-gray-50/40 border-b border-gray-100">
            <div className="rounded-lg bg-white border border-gray-100 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                <MapPin size={12} /> Pickup
              </p>
              <p className="text-sm text-gray-800 font-medium">{result.order.pickup.city}, {result.order.pickup.state}</p>
              <p className="text-xs text-gray-500 mt-0.5">{result.order.pickup.pincode}</p>
            </div>
            <div className="rounded-lg bg-white border border-gray-100 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                <MapPin size={12} /> Delivery
              </p>
              <p className="text-sm text-gray-800 font-medium">{result.order.recipient.address.city}, {result.order.recipient.address.state}</p>
              <p className="text-xs text-gray-500 mt-0.5">{result.order.recipient.address.pincode}</p>
              <p className="text-xs text-gray-500 mt-1">{result.order.recipient.name}</p>
            </div>
          </div>

          <div className="px-5 py-4 border-b border-gray-100">
            <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
              <PackageIcon size={12} /> Package
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600">
              <span>{result.order.package.weightGrams} g</span>
              <span>{result.order.noOfBoxes ?? 1} box</span>
              <span className="capitalize">{result.order.paymentMode}</span>
              <span className="uppercase">{result.order.orderType}</span>
              {result.order.codAmount > 0 && <span>COD ₹{result.order.codAmount}</span>}
            </div>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-gray-500 mb-4">Tracking Timeline</p>
            <OrderStatusTimeline events={result.tracking} />
          </div>
        </div>
      )}
    </div>
  );
}
