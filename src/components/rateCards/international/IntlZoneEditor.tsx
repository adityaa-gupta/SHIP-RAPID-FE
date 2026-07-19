'use client';

import { useState } from 'react';
import { Plus, Trash2, Star } from 'lucide-react';
import type { IntlZone } from '@/types/internationalRateCard';

interface Props {
  zones: IntlZone[];
  onChange: (zones: IntlZone[]) => void;
}

const EMPTY: IntlZone = { code: '', label: '', countries: [], isFallback: false };

export function IntlZoneEditor({ zones, onChange }: Props) {
  const [draft, setDraft] = useState<IntlZone>({ ...EMPTY });
  const [countriesText, setCountriesText] = useState('');

  const addZone = () => {
    const code = draft.code.trim();
    if (!code) return;
    if (zones.some((z) => z.code.toLowerCase() === code.toLowerCase())) return;
    const countries = countriesText.split(/[,\n]/).map((c) => c.trim()).filter(Boolean);
    onChange([...zones, { ...draft, code, label: draft.label.trim() || code, countries }]);
    setDraft({ ...EMPTY });
    setCountriesText('');
  };

  const removeZone = (code: string) => onChange(zones.filter((z) => z.code !== code));

  const setFallback = (code: string) =>
    onChange(zones.map((z) => ({ ...z, isFallback: z.code === code ? !z.isFallback : z.isFallback })));

  return (
    <div className="space-y-3">
      {zones.length > 0 && (
        <div className="space-y-2">
          {zones.map((z) => (
            <div key={z.code} className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-gray-900">{z.code}</span>
                  <span className="text-xs text-gray-400">{z.label}</span>
                  {z.isFallback && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                      <Star size={10} /> Fallback
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-gray-500" title={z.countries.join(', ')}>
                  {z.countries.length ? `${z.countries.length} countries: ${z.countries.slice(0, 6).join(', ')}${z.countries.length > 6 ? '…' : ''}` : 'No countries mapped'}
                </p>
              </div>
              <button type="button" onClick={() => setFallback(z.code)} title="Toggle fallback zone"
                className={`rounded-md p-1.5 ${z.isFallback ? 'text-amber-600' : 'text-gray-300 hover:text-amber-500'}`}>
                <Star size={14} />
              </button>
              <button type="button" onClick={() => removeZone(z.code)} className="rounded-md p-1.5 text-red-400 hover:bg-red-50">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg border border-dashed border-gray-300 p-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Zone code (e.g. A, USA)" value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
          <input placeholder="Label (e.g. Zone A)" value={draft.label}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
        </div>
        <textarea placeholder="Countries (comma or newline separated)" rows={2} value={countriesText}
          onChange={(e) => setCountriesText(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={draft.isFallback}
              onChange={(e) => setDraft({ ...draft, isFallback: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" />
            Fallback zone (catch-all for unmapped countries)
          </label>
          <button type="button" onClick={addZone}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-hover">
            <Plus size={14} /> Add Zone
          </button>
        </div>
      </div>
    </div>
  );
}
