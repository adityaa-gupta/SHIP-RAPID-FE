'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Truck, Package, Trash2, Power, PowerOff, KeyRound } from 'lucide-react';
import {
  listDeliveryPartners,
  toggleDeliveryPartner,
  deleteDeliveryPartner,
  type DeliveryPartner,
} from '@/services/deliveryPartnerService';
import { extractApiError } from '@/utils/apiError';
import { Button } from '@/components/ui/Button';
import { useCan } from '@/hooks/useCan';

const TYPE_LABELS: Record<string, string> = {
  b2b: 'B2B', b2c: 'B2C', sdd: 'SDD', ndd: 'NDD', hyperlocal: 'Hyperlocal', international: 'International',
};
const TYPE_COLORS: Record<string, string> = {
  b2b: 'bg-blue-100 text-blue-700',
  b2c: 'bg-green-100 text-green-700',
  sdd: 'bg-purple-100 text-purple-700',
  ndd: 'bg-orange-100 text-orange-700',
  hyperlocal: 'bg-pink-100 text-pink-700',
  international: 'bg-indigo-100 text-indigo-700',
};

function DeleteConfirm({ partner, onClose }: { partner: DeliveryPartner; onClose: () => void }) {
  const qc = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: () => deleteDeliveryPartner(partner.id),
    onSuccess: () => {
      toast.success('Partner deleted');
      qc.invalidateQueries({ queryKey: ['delivery-partners'] });
      onClose();
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-2">Delete Partner</h2>
        <p className="text-sm text-gray-500 mb-6">
          Are you sure you want to delete <strong>{partner.name}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button
            className="flex-1 !bg-red-600 hover:!bg-red-700"
            loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDeliveryPartnersPage() {
  const can = useCan();
  const qc = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<DeliveryPartner | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['delivery-partners'],
    queryFn: listDeliveryPartners,
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => toggleDeliveryPartner(id),
    onSuccess: (updated) => {
      toast.success(updated.isActive ? 'Partner activated' : 'Partner deactivated');
      qc.invalidateQueries({ queryKey: ['delivery-partners'] });
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const partners = data ?? [];
  const active = partners.filter(p => p.isActive).length;
  const totalOrders = partners.reduce((s, p) => s + p.orderCount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Delivery Partners</h1>
        <p className="text-sm text-gray-500 mt-0.5">Courier partners integrated via API</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Partners', value: partners.length },
          { label: 'Active', value: active },
          { label: 'Total Orders Routed', value: totalOrders.toLocaleString() },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white border border-gray-100 rounded-xl px-5 py-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
            <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
          </div>
        ))}
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2].map(i => (
            <div key={i} className="bg-white border border-gray-100 rounded-xl p-5 animate-pulse h-44" />
          ))}
        </div>
      )}

      {isError && (
        <div className="text-center py-16 text-sm text-red-500">Failed to load delivery partners.</div>
      )}

      {!isLoading && !isError && partners.length === 0 && (
        <div className="text-center py-20 bg-white border border-dashed border-gray-200 rounded-xl">
          <Truck size={36} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-500">No delivery partners configured</p>
          <p className="text-xs text-gray-400 mt-1">Partners are added via seed scripts — run <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">npm run seed:boxd-partner</code></p>
        </div>
      )}

      {!isLoading && partners.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {partners.map(p => (
            <div key={p.id} className={`bg-white border rounded-xl p-5 flex flex-col gap-4 ${p.isActive ? 'border-gray-100' : 'border-gray-100 opacity-60'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-brand/10 flex items-center justify-center shrink-0">
                    <Truck size={18} className="text-brand" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm leading-tight">{p.name}</p>
                    <span className="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded font-mono">{p.code}</span>
                  </div>
                </div>
                <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1.5">Services</p>
                {p.supportedOrderTypes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {p.supportedOrderTypes.map(t => (
                      <span key={t} className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[t] ?? 'bg-gray-100 text-gray-600'}`}>
                        {TYPE_LABELS[t] ?? t}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-gray-400">No services configured</span>
                )}
              </div>

              <div className="flex items-center gap-4 pt-1 border-t border-gray-50">
                <div className="flex items-center gap-1.5 text-gray-500">
                  <Package size={13} />
                  <span className="text-sm font-medium text-gray-900">{p.orderCount.toLocaleString()}</span>
                  <span className="text-xs">orders</span>
                </div>
                {p.hasApi && (
                  <div className="flex items-center gap-1.5 text-gray-400">
                    <KeyRound size={12} />
                    <span className="text-xs">API</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-gray-50">
                {can('delivery_partners.update') && (<button
                  onClick={() => toggleMutation.mutate(p.id)}
                  disabled={toggleMutation.isPending}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-brand transition-colors"
                >
                  {p.isActive ? <><PowerOff size={13} /> Deactivate</> : <><Power size={13} /> Activate</>}
                </button>)}
                {can('delivery_partners.delete') && (<button
                  onClick={() => setDeleteTarget(p)}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-600 transition-colors ml-auto"
                >
                  <Trash2 size={13} /> Delete
                </button>)}
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteTarget && <DeleteConfirm partner={deleteTarget} onClose={() => setDeleteTarget(null)} />}
    </div>
  );
}
