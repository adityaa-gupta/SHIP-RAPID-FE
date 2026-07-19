'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { INTL_PARTNERS } from '@/types/internationalRateCard';
import type {
  IntlRateCardFormData, IntlPartner, IntlWeightSlab, IntlBillingType, SurchargeRule,
} from '@/types/internationalRateCard';
import { IntlZoneEditor } from './IntlZoneEditor';
import { IntlRateMatrixEditor } from './IntlRateMatrixEditor';
import { SurchargeRuleField } from './SurchargeRuleField';

const todayIso = () => new Date().toISOString();

export const emptyIntlCard = (): IntlRateCardFormData => ({
  name: '', partner: 'UPS', description: null, currency: 'INR', isActive: true, isDefault: false,
  effectiveFrom: todayIso(), effectiveTo: null, volumetricDivisor: 5000,
  zones: [], products: ['STANDARD'], weightSlabs: [], rateMatrix: {}, allInclusive: false,
  fuelSurchargePercent: null, gstPercent: 18,
  pss: null, goGreen: null, commercialClearance: null, csbVCharge: null,
  oddDimension: null, usInboundFee: null, addressCorrection: null,
});

const dateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : '');
const toIso = (d: string) => (d ? new Date(d).toISOString() : '');

interface Props {
  initial: IntlRateCardFormData;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (data: IntlRateCardFormData) => void;
}

const Section = ({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-gray-200 bg-white p-5">
    <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
    {desc && <p className="mt-0.5 text-xs text-gray-400">{desc}</p>}
    <div className="mt-4">{children}</div>
  </div>
);

export function IntlRateCardForm({ initial, submitting, submitLabel, onSubmit }: Props) {
  const [form, setForm] = useState<IntlRateCardFormData>(initial);
  const set = (partial: Partial<IntlRateCardFormData>) => setForm((f) => ({ ...f, ...partial }));

  const [newSlab, setNewSlab] = useState<IntlWeightSlab>({ weightFromKg: 0, weightToKg: 0.5, billingType: 'fixed' });

  const addSlab = () => {
    if (form.weightSlabs.some((s) => s.weightToKg === newSlab.weightToKg)) return;
    const slabs = [...form.weightSlabs, { ...newSlab }].sort((a, b) => a.weightToKg - b.weightToKg);
    set({ weightSlabs: slabs });
  };
  const removeSlab = (weightToKg: number) => set({ weightSlabs: form.weightSlabs.filter((s) => s.weightToKg !== weightToKg) });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="Details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Name" value={form.name} onChange={(e) => set({ name: e.target.value })} required placeholder="UPS International (WEF …)" />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Partner</label>
            <select value={form.partner} onChange={(e) => set({ partner: e.target.value as IntlPartner })}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
              {INTL_PARTNERS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <Input label="Currency" value={form.currency} onChange={(e) => set({ currency: e.target.value })} />
          <Input label="Volumetric divisor" type="number" value={form.volumetricDivisor}
            onChange={(e) => set({ volumetricDivisor: Number(e.target.value) })} />
          <Input label="Effective from" type="date" value={dateInput(form.effectiveFrom)}
            onChange={(e) => set({ effectiveFrom: toIso(e.target.value) })} />
          <Input label="Effective to (optional)" type="date" value={dateInput(form.effectiveTo)}
            onChange={(e) => set({ effectiveTo: e.target.value ? toIso(e.target.value) : null })} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" /> Active
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => set({ isDefault: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" /> Default (partner fallback)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.allInclusive} onChange={(e) => set({ allInclusive: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand" /> All-inclusive rates (skip FSC/GST)
          </label>
        </div>
      </Section>

      <Section title="Products" desc="Comma-separated. E.g. Envelope, Pak, Package — or Doc, Non Doc.">
        <input
          value={form.products.join(', ')}
          onChange={(e) => set({ products: e.target.value.split(',').map((p) => p.trim()).filter(Boolean) })}
          className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          placeholder="STANDARD"
        />
      </Section>

      <Section title="Multipliers" desc="Applied by the calculator when rates are not all-inclusive.">
        <div className="grid grid-cols-2 gap-4">
          <Input label="Fuel surcharge %" type="number" value={form.fuelSurchargePercent ?? ''}
            onChange={(e) => set({ fuelSurchargePercent: e.target.value === '' ? null : Number(e.target.value) })} disabled={form.allInclusive} />
          <Input label="GST %" type="number" value={form.gstPercent ?? ''}
            onChange={(e) => set({ gstPercent: e.target.value === '' ? null : Number(e.target.value) })} disabled={form.allInclusive} />
        </div>
      </Section>

      <Section title="Zones" desc="Map destination countries to this partner's zones.">
        <IntlZoneEditor zones={form.zones} onChange={(zones) => set({ zones })} />
      </Section>

      <Section title="Weight slabs" desc="Fixed = flat amount for the band; per-kg = rate × chargeable weight.">
        {form.weightSlabs.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {form.weightSlabs.map((s) => (
              <span key={s.weightToKg} className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">
                {s.weightFromKg}–{s.weightToKg}kg {s.billingType === 'per_kg' && <span className="text-brand">/kg</span>}
                <button type="button" onClick={() => removeSlab(s.weightToKg)} className="text-red-400 hover:text-red-600"><Trash2 size={11} /></button>
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <div><span className="text-[11px] text-gray-400">From kg</span>
            <input type="number" step="0.1" value={newSlab.weightFromKg} onChange={(e) => setNewSlab({ ...newSlab, weightFromKg: Number(e.target.value) })}
              className="block w-24 rounded-lg border border-gray-200 px-2 py-1.5 text-sm outline-none focus:border-brand" /></div>
          <div><span className="text-[11px] text-gray-400">To kg</span>
            <input type="number" step="0.1" value={newSlab.weightToKg} onChange={(e) => setNewSlab({ ...newSlab, weightToKg: Number(e.target.value) })}
              className="block w-24 rounded-lg border border-gray-200 px-2 py-1.5 text-sm outline-none focus:border-brand" /></div>
          <div><span className="text-[11px] text-gray-400">Billing</span>
            <select value={newSlab.billingType} onChange={(e) => setNewSlab({ ...newSlab, billingType: e.target.value as IntlBillingType })}
              className="block rounded-lg border border-gray-200 px-2 py-1.5 text-sm outline-none focus:border-brand">
              <option value="fixed">Fixed</option><option value="per_kg">Per kg</option>
            </select></div>
          <button type="button" onClick={addSlab}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-hover">
            <Plus size={14} /> Add Slab
          </button>
        </div>
      </Section>

      <Section title="Rate matrix" desc="Rates per product × zone × weight slab.">
        <IntlRateMatrixEditor products={form.products} zones={form.zones} weightSlabs={form.weightSlabs}
          rateMatrix={form.rateMatrix} onChange={(rateMatrix) => set({ rateMatrix })} />
      </Section>

      <Section title="Surcharges">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <SurchargeRuleField label="Peak Season (PSS)" value={form.pss} onChange={(pss) => set({ pss })} />
          <SurchargeRuleField label="GoGreen (DHL only)" hint="Only applied for the DHL partner." disabled={form.partner !== 'DHL'}
            value={form.goGreen} onChange={(goGreen) => set({ goGreen })} />
          <SurchargeRuleField label="Commercial clearance" value={form.commercialClearance} onChange={(commercialClearance) => set({ commercialClearance })} />
          <SurchargeRuleField label="CSB-V charge" value={form.csbVCharge} onChange={(csbVCharge) => set({ csbVCharge })} />
          <SurchargeRuleField label="Odd dimension" value={form.oddDimension} onChange={(oddDimension) => set({ oddDimension })} />
          <SurchargeRuleField label="US inbound fee" hint="Applied only for USA destinations." value={form.usInboundFee} onChange={(usInboundFee) => set({ usInboundFee })} />
          <SurchargeRuleField label="Address correction" value={form.addressCorrection} onChange={(addressCorrection) => set({ addressCorrection })} />
        </div>
      </Section>

      <div className="flex justify-end gap-3">
        <Button type="submit" loading={submitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}
