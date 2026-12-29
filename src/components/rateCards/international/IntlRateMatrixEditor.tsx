'use client';

import { useState } from 'react';
import type { IntlZone, IntlWeightSlab, IntlRateMatrix } from '@/types/internationalRateCard';

interface Props {
  products: string[];
  zones: IntlZone[];
  weightSlabs: IntlWeightSlab[];
  rateMatrix: IntlRateMatrix;
  onChange: (m: IntlRateMatrix) => void;
}

const slabKey = (weightToKg: number) => String(Number(weightToKg));

export function IntlRateMatrixEditor({ products, zones, weightSlabs, rateMatrix, onChange }: Props) {
  const [activeProduct, setActiveProduct] = useState(products[0] ?? '');

  if (products.length === 0 || zones.length === 0 || weightSlabs.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-gray-300 px-3 py-6 text-center text-sm text-gray-400">
        Add at least one product, zone and weight slab to edit rates.
      </p>
    );
  }

  const product = products.includes(activeProduct) ? activeProduct : products[0];

  const setCell = (zoneCode: string, key: string, raw: string) => {
    const next: IntlRateMatrix = JSON.parse(JSON.stringify(rateMatrix ?? {}));
    next[product] = next[product] ?? {};
    next[product][zoneCode] = next[product][zoneCode] ?? {};
    if (raw === '') delete next[product][zoneCode][key];
    else next[product][zoneCode][key] = Number(raw);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {products.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {products.map((p) => (
            <div key={p} role="tab" tabIndex={0} aria-selected={p === product} onClick={() => setActiveProduct(p)}
              onKeyDown={(e) => { if (e.key === 'Enter') setActiveProduct(p); }}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                p === product ? 'bg-brand text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              {p}
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50">
              <th className="sticky left-0 z-10 bg-gray-50 px-3 py-2 text-left font-medium text-gray-500 whitespace-nowrap">
                Slab (kg) ↓ / Zone →
              </th>
              {zones.map((z) => (
                <th key={z.code} className="px-2 py-2 text-center font-medium text-gray-600 whitespace-nowrap" title={z.label}>
                  {z.code}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weightSlabs.map((slab) => {
              const key = slabKey(slab.weightToKg);
              return (
                <tr key={key} className="border-t border-gray-100">
                  <td className="sticky left-0 z-10 bg-white px-3 py-1.5 font-medium text-gray-700 whitespace-nowrap">
                    {slab.weightFromKg}–{slab.weightToKg}
                    {slab.billingType === 'per_kg' && <span className="ml-1 text-[10px] text-brand">/kg</span>}
                  </td>
                  {zones.map((z) => (
                    <td key={z.code} className="px-1 py-1">
                      <input
                        type="number" step="0.01" min={0}
                        value={rateMatrix?.[product]?.[z.code]?.[key] ?? ''}
                        onChange={(e) => setCell(z.code, key, e.target.value)}
                        className="w-20 rounded border border-gray-200 px-1.5 py-1 text-right text-xs outline-none focus:border-brand focus:ring-1 focus:ring-brand/30"
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400">
        For <span className="font-medium">fixed</span> slabs enter the total amount; for <span className="font-medium">/kg</span> slabs enter the rate per kg.
      </p>
    </div>
  );
}
