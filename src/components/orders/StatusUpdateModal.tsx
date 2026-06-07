'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { adminUpdateOrderStatus } from '@/services/orderService';
import { extractApiError } from '@/utils/apiError';
import type { OrderStatus } from '@/types/order';

const STATUS_OPTIONS: OrderStatus[] = [
  'created', 'manifested', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered',
  'rto_initiated', 'rto_in_transit', 'rto_delivered',
  'cancelled', 'lost', 'exception',
];

function formatStatus(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

interface Props {
  orderId:       string;
  currentStatus: OrderStatus;
  onClose:       () => void;
}

export function StatusUpdateModal({ orderId, currentStatus, onClose }: Props) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<OrderStatus>(currentStatus);
  const [note, setNote]     = useState('');

  const mutation = useMutation({
    mutationFn: () => adminUpdateOrderStatus(orderId, { status, note: note.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      toast.success('Order status updated');
      onClose();
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const sameAsCurrent = status === currentStatus;
  const noteOk        = note.trim().length > 0 && note.trim().length <= 500;
  const canSubmit     = !sameAsCurrent && noteOk && !mutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-900">Update Order Status</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 text-gray-400"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">New status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full h-10 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand bg-white"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {formatStatus(s)}{s === currentStatus ? ' (current)' : ''}
                </option>
              ))}
            </select>
            {sameAsCurrent && (
              <p className="mt-1 text-xs text-amber-600">Order is already in this status.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Reason / note <span className="text-red-500">*</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Why are you updating this status? Visible to admins in the order history."
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand resize-none"
            />
            <p className="mt-1 text-xs text-gray-400 text-right">{note.length} / 500</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-gray-100 bg-gray-50/50">
          <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
          <Button onClick={() => mutation.mutate()} disabled={!canSubmit} loading={mutation.isPending}>
            Update Status
          </Button>
        </div>
      </div>
    </div>
  );
}
