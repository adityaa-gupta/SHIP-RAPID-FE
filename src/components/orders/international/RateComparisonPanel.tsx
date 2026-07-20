'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Search, ChevronDown, ChevronUp, CheckCircle2, AlertCircle, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { internationalRateCardService } from '@/services/internationalRateCardService';
import { extractApiError } from '@/utils/apiError';
import type { IntlQuote, IntlQuotesResponse, IntlShipmentType } from '@/types/internationalRateCard';

interface Shipment {
  destinationCountry: string;
  destinationPostcode: string;
  weightKg: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  isCommercial: boolean;
  shipmentType: IntlShipmentType | '';
  hasOddDimension: boolean;
  addressCorrectionRequired: boolean;
}

const EMPTY: Shipment = {
  destinationCountry: '', destinationPostcode: '', weightKg: '', lengthCm: '', widthCm: '', heightCm: '',
  isCommercial: false, shipmentType: '', hasOddDimension: false, addressCorrectionRequired: false,
};

const money = (n: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);

interface Props {
  onSelect?: (quote: IntlQuote) => void;   // when embedded in the booking wizard
  selectedRateCardId?: string | null;
  defaults?: Partial<Shipment>;            // prefill from the wizard's form values
}

export function RateComparisonPanel({ onSelect, selectedRateCardId, defaults }: Props) {
  const [ship, setShip] = useState<Shipment>({ ...EMPTY, ...defaults });
  const [result, setResult] = useState<IntlQuotesResponse | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const set = (partial: Partial<Shipment>) => setShip((s) => ({ ...s, ...partial }));

  const { data: countries = [] } = useQuery({
    queryKey: ['intl-countries'],
    queryFn: internationalRateCardService.countries,
    staleTime: 5 * 60 * 1000,
  });

  // Ensure a prefilled value (e.g. from the wizard) still shows even if not in the list.
  const countryOptions = useMemo(() => {
    const set = new Set(countries);
    const extra = ship.destinationCountry && !set.has(ship.destinationCountry) ? [ship.destinationCountry] : [];
    return [...extra, ...countries];
  }, [countries, ship.destinationCountry]);

  const mutation = useMutation({
    mutationFn: () =>
      internationalRateCardService.quotes({
        destinationCountry: ship.destinationCountry.trim(),
        destinationPostcode: ship.destinationPostcode.trim() || null,
        weightGrams: Math.round(Number(ship.weightKg) * 1000),
        lengthCm: ship.lengthCm ? Number(ship.lengthCm) : null,
        widthCm: ship.widthCm ? Number(ship.widthCm) : null,
        heightCm: ship.heightCm ? Number(ship.heightCm) : null,
        isCommercial: ship.isCommercial,
        shipmentType: ship.shipmentType || null,
        hasOddDimension: ship.hasOddDimension,
        addressCorrectionRequired: ship.addressCorrectionRequired,
      }),
    onSuccess: (data) => { setResult(data); setExpanded(null); setShowAll(false); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const compare = () => {
    if (!ship.destinationCountry.trim()) { toast.error('Destination country is required'); return; }
    if (!ship.weightKg || Number(ship.weightKg) <= 0) { toast.error('Weight must be greater than 0'); return; }
    mutation.mutate();
  };

  const quotes = result?.quotes ?? [];

  return (
    <div className="space-y-5">
      {/* Shipment inputs */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Destination country</label>
            <select
              value={ship.destinationCountry}
              onChange={(e) => set({ destinationCountry: e.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              <option value="">Select a country…</option>
              {countryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <Input label="Destination postcode" value={ship.destinationPostcode}
            onChange={(e) => set({ destinationPostcode: e.target.value })} placeholder="10001" />
          <Input label="Weight (kg)" type="number" value={ship.weightKg}
            onChange={(e) => set({ weightKg: e.target.value })} placeholder="2" />
          <Input label="Length (cm)" type="number" value={ship.lengthCm} onChange={(e) => set({ lengthCm: e.target.value })} />
          <Input label="Width (cm)" type="number" value={ship.widthCm} onChange={(e) => set({ widthCm: e.target.value })} />
          <Input label="Height (cm)" type="number" value={ship.heightCm} onChange={(e) => set({ heightCm: e.target.value })} />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Shipment type</label>
            <select value={ship.shipmentType} onChange={(e) => set({ shipmentType: e.target.value as IntlShipmentType | '' })}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
              <option value="">—</option>
              <option value="CSB-IV">CSB-IV</option>
              <option value="CSB-V">CSB-V</option>
              <option value="COMMERCIAL_CARGO">Commercial Cargo</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={ship.isCommercial} onChange={(e) => set({ isCommercial: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" /> Commercial shipment
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={ship.hasOddDimension} onChange={(e) => set({ hasOddDimension: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" /> Odd dimension
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={ship.addressCorrectionRequired} onChange={(e) => set({ addressCorrectionRequired: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" /> Address correction
          </label>
          <Button onClick={compare} loading={mutation.isPending} className="ml-auto flex items-center gap-2">
            <Search size={16} /> Compare Rates
          </Button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-3">
          {quotes.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No partner can price this shipment. Check the destination country mapping and weight slabs.
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500">
                {quotes.length} quote{quotes.length > 1 ? 's' : ''} available — showing the cheapest.
              </p>
              {(() => {
                const cheapest = quotes[0];
                const selected = quotes.find(q => q.rateCardId === selectedRateCardId);
                const visible = showAll
                  ? quotes
                  : [cheapest, ...(selected && selected !== cheapest ? [selected] : [])];
                return visible.map((q) => {
                const key = `${q.rateCardId}:${q.product}`;
                const isOpen = expanded === key;
                const isSelected = selectedRateCardId === q.rateCardId;
                const isCheapest = q === cheapest;
                return (
                  <div key={key} className={`rounded-xl border bg-white ${isSelected ? 'border-brand ring-2 ring-brand/20' : 'border-gray-200'}`}>
                    <div className="flex items-center gap-4 p-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">{q.partner}</span>
                          <span className="text-xs text-gray-400">{q.product}</span>
                          {isCheapest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700">
                              <Trophy size={10} /> Cheapest
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-gray-400">
                          Zone {q.zone} · {q.chargeableKg} kg chargeable · {q.slab}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-gray-900">{money(q.total, q.currency)}</p>
                        <button onClick={() => setExpanded(isOpen ? null : key)}
                          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800">
                          {isOpen ? <>Hide breakdown <ChevronUp size={12} /></> : <>Breakdown <ChevronDown size={12} /></>}
                        </button>
                      </div>
                      {onSelect && (
                        <Button variant={isSelected ? 'primary' : 'outline'} onClick={() => onSelect(q)} className="shrink-0">
                          {isSelected ? <><CheckCircle2 size={15} /> Selected</> : 'Select'}
                        </Button>
                      )}
                    </div>

                    {isOpen && (
                      <div className="border-t border-gray-100 px-4 py-3">
                        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-3">
                          {[
                            ['Base freight', q.baseFreight],
                            ['Fuel surcharge', q.fuelSurcharge],
                            ['PSS', q.pss],
                            ['GoGreen', q.goGreen],
                            ['Commercial clearance', q.commercialClearance],
                            ['CSB-V', q.csbV],
                            ['Odd dimension', q.oddDimension],
                            ['ODA', q.oda],
                            ['US inbound', q.usInbound],
                            ['Address correction', q.addressCorrection],
                            ['Subtotal', q.subtotalBeforeGst],
                            ['GST', q.gst],
                          ].filter(([, v]) => (v as number) !== 0).map(([label, v]) => (
                            <div key={label as string} className="flex justify-between border-b border-dashed border-gray-100 py-0.5">
                              <dt className="text-gray-500">{label}</dt>
                              <dd className="font-medium text-gray-700">{money(v as number, q.currency)}</dd>
                            </div>
                          ))}
                          <div className="flex justify-between border-b border-gray-200 py-0.5 font-semibold sm:col-span-3">
                            <dt className="text-gray-700">Total</dt>
                            <dd className="text-gray-900">{money(q.total, q.currency)}</dd>
                          </div>
                        </dl>
                      </div>
                    )}
                  </div>
                );
                });
              })()}

              {quotes.length > 1 && (
                <button
                  onClick={() => setShowAll(v => !v)}
                  className="w-full rounded-lg border border-dashed border-gray-300 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50"
                >
                  {showAll ? 'Show only the cheapest' : `Show ${quotes.length - 1} other partner option${quotes.length - 1 > 1 ? 's' : ''}`}
                </button>
              )}
            </>
          )}

          {result.unpriced.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <AlertCircle size={13} /> Not available for this shipment
              </p>
              <ul className="space-y-1">
                {result.unpriced.map((u) => (
                  <li key={u.rateCardId} className="text-xs text-gray-500">
                    <span className="font-medium text-gray-600">{u.partner}</span> — {u.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
