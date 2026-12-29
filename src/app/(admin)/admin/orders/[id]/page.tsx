'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronLeft, MapPin, Package as PackageIcon, AlertCircle, Pencil, Truck, AlertTriangle, Send, RefreshCw } from 'lucide-react';
import { adminGetOrderById, adminRefreshTracking } from '@/services/orderService';
import { extractApiError } from '@/utils/apiError';
import { OrderStatusTimeline } from '@/components/orders/OrderStatusTimeline';
import { OrderDetailInternational } from '@/components/orders/OrderDetailInternational';
import { StatusUpdateModal } from '@/components/orders/StatusUpdateModal';
import { SendToPartnerModal } from '@/components/orders/SendToPartnerModal';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';
import type { OrderStatus } from '@/types/order';
import { STATUS_COLORS, formatStatus } from '@/constants/orderStatus';
import { useCan } from '@/hooks/useCan';

// Finished orders can't be sent to a partner or tracked any further.
const CLOSED_STATUSES: OrderStatus[] = ['CANCELLED', 'DELIVERED', 'RETURNED_TO_ORIGIN'];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const can = useCan();
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-order', id],
    queryFn:  () => adminGetOrderById(id),
  });

  const queryClient = useQueryClient();
  const refreshTracking = useMutation({
    mutationFn: () => adminRefreshTracking(id),
    onSuccess: ({ newEvents }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', id] });
      toast.success(newEvents === 0 ? 'No new updates from the courier' : `${newEvents} new update${newEvents === 1 ? '' : 's'} from the courier`);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 bg-gray-100 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-32 bg-gray-100 rounded-xl animate-pulse" />
            <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
          </div>
          <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50/40 p-6 text-center">
        <AlertCircle className="mx-auto text-red-400 mb-2" size={20} />
        <p className="text-sm text-red-700">Could not load this order.</p>
      </div>
    );
  }

  const { order, tracking } = data;
  const clientInfo = (order as unknown as { client?: { name?: string | null; email?: string } }).client;

  return (
    <div className="space-y-5">
      {showStatusModal && (
        <StatusUpdateModal
          orderId={id}
          currentStatus={order.status as OrderStatus}
          awb={order.awb}
          onClose={() => setShowStatusModal(false)}
        />
      )}
      {showSendModal && (
        <SendToPartnerModal
          orderId={id}
          orderNumber={order.orderNumber}
          onClose={() => setShowSendModal(false)}
        />
      )}

      <button
        type="button"
        onClick={() => router.push(ROUTES.ADMIN_ORDERS)}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ChevronLeft size={14} /> Back to orders
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{order.orderNumber}</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Created {formatDate(order.createdAt)}
            {clientInfo?.email && <> · Client: {clientInfo.name ?? clientInfo.email}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
            {formatStatus(order.status)}
          </span>
          {can('orders.dispatch') && order.orderType !== 'international' && !order.awb && !CLOSED_STATUSES.includes(order.status as OrderStatus) && (
            <Button
              onClick={() => setShowSendModal(true)}
              className="flex items-center gap-1.5"
            >
              <Send size={13} /> Send to Partner
            </Button>
          )}
          {(can('orders.update_status') || can('orders.cancel')) && (<Button
            variant="outline"
            onClick={() => setShowStatusModal(true)}
            className="flex items-center gap-1.5"
          >
            <Pencil size={13} /> Update Status
          </Button>)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column — order details */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                <MapPin size={12} /> Pickup
              </p>
              <p className="text-sm text-gray-800 font-medium">{order.pickup.city}, {order.pickup.state}</p>
              <p className="text-xs text-gray-500 mt-0.5">{order.pickup.pincode}</p>
              <p className="text-xs text-gray-500 mt-1">{order.pickup.line1}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                <MapPin size={12} /> Delivery
              </p>
              <p className="text-sm text-gray-800 font-medium">{order.recipient.address.city}, {order.recipient.address.state}</p>
              <p className="text-xs text-gray-500 mt-0.5">{order.recipient.address.pincode}</p>
              <p className="text-xs text-gray-500 mt-1">{order.recipient.name} · {order.recipient.phone}</p>
            </div>
          </div>

          {/* AWB / Dispatch card — shown when dispatched or failed */}
          {(order.awb || order.dispatchError) && (
            <div className={`border rounded-xl p-4 ${order.awb ? 'bg-white border-gray-200' : 'bg-red-50 border-red-100'}`}>
              <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-3">
                <Truck size={12} /> Courier Dispatch
              </p>
              {order.awb ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-400">AWB</p>
                    <p className="text-gray-800 font-mono font-medium break-all">{order.awb}</p>
                  </div>
                  {order.partnerCourierName && (
                    <div>
                      <p className="text-xs text-gray-400">Courier</p>
                      <p className="text-gray-800 font-medium">{order.partnerCourierName}</p>
                    </div>
                  )}
                  {order.partnerCharges && (
                    <div>
                      <p className="text-xs text-gray-400">Courier Charges</p>
                      <p className="text-gray-800 font-medium">₹{order.partnerCharges.total.toFixed(2)}</p>
                    </div>
                  )}
                  {order.routeCode && (
                    <div>
                      <p className="text-xs text-gray-400">Route Code</p>
                      <p className="text-gray-800 font-medium">{order.routeCode}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <AlertTriangle size={14} className="text-red-500 mt-0.5 shrink-0" />
                  <p className="text-sm text-red-700">{order.dispatchError}</p>
                </div>
              )}
            </div>
          )}

          {order.leftoverBoxdOrderId && (
            <div className="flex items-start gap-2 border border-amber-200 bg-amber-50 rounded-xl p-4">
              <AlertTriangle size={14} className="text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800">
                An unshipped copy of this order may still be on Boxd (order ID {order.leftoverBoxdOrderId}). Cancel it in the Boxd dashboard so it isn&apos;t shipped by mistake.
              </p>
            </div>
          )}

          {order.orderType === 'international' ? (
            <OrderDetailInternational order={order} />
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-3">
                <PackageIcon size={12} /> Package
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-400">Weight</p>
                  <p className="text-gray-800 font-medium">{order.package.weightGrams} g</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Boxes</p>
                  <p className="text-gray-800 font-medium">{order.noOfBoxes ?? 1}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Order value</p>
                  <p className="text-gray-800 font-medium">₹{order.orderAmount}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Estimated freight</p>
                  <p className="text-gray-800 font-medium">{order.estimatedFreight != null ? `₹${order.estimatedFreight}` : '—'}</p>
                </div>
                {order.codAmount > 0 && (
                  <div>
                    <p className="text-xs text-gray-400">COD</p>
                    <p className="text-gray-800 font-medium">₹{order.codAmount}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-gray-400">Payment</p>
                  <p className="text-gray-800 font-medium capitalize">{order.paymentMode}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Shipment</p>
                  <p className="text-gray-800 font-medium capitalize">{order.shipmentType ?? 'forward'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Type</p>
                  <p className="text-gray-800 font-medium uppercase">{order.orderType}</p>
                </div>
              </div>
              {order.package.description && (
                <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-100">{order.package.description}</p>
              )}
            </div>
          )}
        </div>

        {/* Right column — timeline */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2 mb-4">
            <p className="text-xs font-medium text-gray-500">Order Timeline</p>
            {order.awb && !CLOSED_STATUSES.includes(order.status as OrderStatus) && (
              <button
                type="button"
                onClick={() => refreshTracking.mutate()}
                disabled={refreshTracking.isPending}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline disabled:opacity-50"
              >
                <RefreshCw size={12} className={refreshTracking.isPending ? 'animate-spin' : ''} />
                {refreshTracking.isPending ? 'Refreshing…' : 'Refresh tracking'}
              </button>
            )}
          </div>
          <OrderStatusTimeline events={tracking} isAdmin />
        </div>
      </div>
    </div>
  );
}
