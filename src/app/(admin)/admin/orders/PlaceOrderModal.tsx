'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminCreateOrder } from '@/services/orderService';
import { listClients } from '@/services/clientService';
import type { AdminCreateOrderFormValues } from '@/types/order';
import { OrderWizard } from '@/components/orders/OrderWizard';
import { extractApiError } from '@/utils/apiError';

interface Props {
  preselectedClientId?: string;
  preselectedClientName?: string;
  preselectedClientStatus?: string;
  onClose: () => void;
}

export function PlaceOrderModal({ preselectedClientId, preselectedClientName, preselectedClientStatus, onClose }: Props) {
  const queryClient  = useQueryClient();
  const [clientSearch, setClientSearch]   = useState('');
  const [selectedClientId, setSelectedClientId] = useState(preselectedClientId ?? '');

  const { data: clientsData } = useQuery({
    queryKey: ['clients-for-order'],
    queryFn:  () => listClients({ limit: 100 }),
    enabled:  !preselectedClientId,
  });

  const filteredClients = clientsData?.data.filter((c) =>
    clientSearch === '' ||
    c.name?.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.email.toLowerCase().includes(clientSearch.toLowerCase()),
  ) ?? [];

  const selectedClientStatus = preselectedClientId
    ? preselectedClientStatus
    : clientsData?.data.find((c) => c.id === selectedClientId)?.status;

  const kycBlocked = selectedClientId !== '' && selectedClientStatus !== undefined && selectedClientStatus !== 'approved';

  const mutation = useMutation({
    mutationFn: (data: AdminCreateOrderFormValues) => adminCreateOrder(data),
    onSuccess: (order) => {
      toast.success(`Order ${order.orderNumber} placed!`);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      onClose();
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const showWizard = selectedClientId !== '' && !kycBlocked;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute right-0 inset-y-0 w-full max-w-lg bg-white shadow-xl flex flex-col h-full">

        {/* When no client selected yet (non-preselected) or KYC blocked — show picker */}
        {(!showWizard) && (
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Place Order for Client</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>

            <div className="flex-1 px-6 py-5 space-y-5 overflow-y-auto">
              {/* Client selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
                {preselectedClientId ? (
                  <div className="px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                    {preselectedClientName}
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="Search by name or email..."
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand mb-2"
                    />
                    <select
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
                      value={selectedClientId}
                      onChange={(e) => setSelectedClientId(e.target.value)}
                    >
                      <option value="">— Select a client —</option>
                      {filteredClients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name ?? c.email} ({c.email})
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>

              {/* KYC warning */}
              {kycBlocked && (
                <div className="flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-700">KYC not approved</p>
                    <p className="text-xs text-red-600 mt-0.5">
                      This client&apos;s KYC status is{' '}
                      <span className="font-medium capitalize">{selectedClientStatus?.replace('_', ' ')}</span>.
                      Orders can only be placed for approved clients.
                    </p>
                  </div>
                </div>
              )}

              {!selectedClientId && (
                <p className="text-sm text-gray-400 text-center py-6">Select a client above to continue.</p>
              )}
            </div>
          </div>
        )}

        {/* Wizard — shown once client is selected and KYC is OK */}
        {showWizard && (
          <OrderWizard
            mode="admin"
            endClientId={selectedClientId}
            onSubmit={(data) => mutation.mutate(data)}
            onCancel={onClose}
            isSubmitting={mutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
