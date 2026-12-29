'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { internationalOdaService } from '@/services/internationalRateCardService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import { INTL_PARTNERS } from '@/types/internationalRateCard';
import type { IntlPartner, OdaPincode } from '@/types/internationalRateCard';
import { useCan } from '@/hooks/useCan';

export default function IntlOdaPage() {
  const queryClient = useQueryClient();
  const can = useCan();
  const [draft, setDraft] = useState<Omit<OdaPincode, 'id' | 'createdAt'>>({
    partner: 'UPS', country: '', postalCode: '', charge: 0, isActive: true,
  });

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['intl-oda'],
    queryFn: () => internationalOdaService.list(),
  });

  const createMutation = useMutation({
    mutationFn: internationalOdaService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intl-oda'] });
      toast.success('ODA pincode added');
      setDraft((d) => ({ ...d, country: '', postalCode: '', charge: 0 }));
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: internationalOdaService.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intl-oda'] });
      toast.success('Removed');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const add = () => {
    if (!draft.country.trim() || !draft.postalCode.trim()) { toast.error('Country and postal code are required'); return; }
    createMutation.mutate(draft);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {can('intl_rate_cards.view') && (<Link href={ROUTES.ADMIN_INTL_RATE_CARDS} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft size={15} /> Back to International Rate Cards
      </Link>)}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">International ODA Master</h1>
        <p className="mt-1 text-sm text-gray-500">Out-of-Delivery-Area postcodes and their per-shipment charge.</p>
      </div>

      {can('oda.create') && (<div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Partner</label>
            <select value={draft.partner} onChange={(e) => setDraft({ ...draft, partner: e.target.value as IntlPartner })}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
              {INTL_PARTNERS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <Input label="Country" value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} />
          <Input label="Postal code" value={draft.postalCode} onChange={(e) => setDraft({ ...draft, postalCode: e.target.value })} />
          <Input label="Charge ₹" type="number" value={draft.charge} onChange={(e) => setDraft({ ...draft, charge: Number(e.target.value) })} />
          <Button onClick={add} loading={createMutation.isPending} className="flex items-center gap-2"><Plus size={16} /> Add</Button>
        </div>
      </div>)}

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        {isLoading ? (
          <div className="h-40 bg-gray-50 animate-pulse" />
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-400">No ODA pincodes yet.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Partner</th>
                <th className="px-4 py-2.5 text-left font-medium">Country</th>
                <th className="px-4 py-2.5 text-left font-medium">Postal code</th>
                <th className="px-4 py-2.5 text-right font-medium">Charge</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="px-4 py-2.5 font-medium text-gray-700">{r.partner}</td>
                  <td className="px-4 py-2.5 text-gray-600">{r.country}</td>
                  <td className="px-4 py-2.5 text-gray-600">{r.postalCode}</td>
                  <td className="px-4 py-2.5 text-right text-gray-700">₹{r.charge}</td>
                  <td className="px-4 py-2.5 text-right">
                    {can('oda.delete') && (<button onClick={() => deleteMutation.mutate(r.id)} className="text-red-400 hover:text-red-600"><Trash2 size={15} /></button>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
