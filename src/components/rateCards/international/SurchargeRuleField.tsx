'use client';

import type { SurchargeRule, IntlChargeBasis } from '@/types/internationalRateCard';

interface Props {
  label: string;
  hint?: string;
  disabled?: boolean;
  value: SurchargeRule | null;
  onChange: (rule: SurchargeRule | null) => void;
}

const DEFAULT_RULE: SurchargeRule = { enabled: true, basis: 'flat', value: 0, min: null };

export function SurchargeRuleField({ label, hint, disabled, value, onChange }: Props) {
  const enabled = !!value?.enabled;

  const patch = (partial: Partial<SurchargeRule>) =>
    onChange({ ...(value ?? DEFAULT_RULE), ...partial });

  return (
    <div className={`rounded-lg border p-3 ${enabled ? 'border-brand/30 bg-brand-light/30' : 'border-gray-200 bg-white'} ${disabled ? 'opacity-50' : ''}`}>
      <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
        <input
          type="checkbox"
          disabled={disabled}
          checked={enabled}
          onChange={(e) => onChange(e.target.checked ? { ...DEFAULT_RULE } : { ...DEFAULT_RULE, enabled: false })}
          className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand"
        />
        {label}
      </label>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}

      {enabled && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div>
            <span className="text-[11px] text-gray-400">Basis</span>
            <select
              value={value!.basis}
              onChange={(e) => patch({ basis: e.target.value as IntlChargeBasis })}
              className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
            >
              <option value="flat">Flat ₹</option>
              <option value="per_kg">Per kg</option>
              <option value="per_shipment">Per shipment</option>
            </select>
          </div>
          <div>
            <span className="text-[11px] text-gray-400">Value</span>
            <input
              type="number" step="0.01" min={0}
              value={value!.value}
              onChange={(e) => patch({ value: Number(e.target.value) })}
              className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
            />
          </div>
          <div>
            <span className="text-[11px] text-gray-400">Min ₹ (opt)</span>
            <input
              type="number" step="0.01" min={0}
              value={value!.min ?? ''}
              onChange={(e) => patch({ min: e.target.value === '' ? null : Number(e.target.value) })}
              className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
