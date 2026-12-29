'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Save } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import { DELIVERY_TYPES, DELIVERY_TYPE_LABELS, type RateCard, type RateCardFormData, type RateCardZone, DEFAULT_ZONE_MATRIX, DEFAULT_B2C_ZONE_MATRIX, DEFAULT_CHARGES, DEFAULT_CHARGES_BY_TYPE, B2C_SLAB_COLS } from '@/types/rateCard';
import { rateCardService } from '@/services/rateCardService';
import { ZoneManagementSection } from '@/components/rateCards/ZoneManagementSection';

interface Props {
  existing?: RateCard;
  readOnly?: boolean;
}

type SimpleFields = Omit<RateCardFormData, 'zoneMatrix' | 'zones' | 'courierId' | 'endClientId'>;

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50">
        <h2 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">{title}</h2>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function ChargeRow({ label, unit, fieldA, fieldALabel, fieldB, fieldBLabel, register, errors }: {
  label: string;
  unit?: string;
  fieldA: string;
  fieldALabel?: string;
  fieldB?: string;
  fieldBLabel?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  errors: any;
}) {
  return (
    <div className="grid grid-cols-[1fr_160px_160px] gap-3 items-end py-2 border-b border-gray-50 last:border-0">
      <div>
        <p className="text-sm text-gray-700">{label}</p>
        {unit && <p className="text-xs text-gray-400">{unit}</p>}
      </div>
      <Input
        label={fieldALabel ?? ''}
        type="number"
        step="0.01"
        placeholder="—"
        error={errors[fieldA]?.message}
        {...register(fieldA, { valueAsNumber: true })}
      />
      {fieldB && (
        <Input
          label={fieldBLabel ?? ''}
          type="number"
          step="0.01"
          placeholder="—"
          error={errors[fieldB]?.message}
          {...register(fieldB, { valueAsNumber: true })}
        />
      )}
    </div>
  );
}

export function RateCardForm({ existing, readOnly }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  // Dynamic zones — updated by ZoneManagementSection for existing cards
  const [zones, setZones] = useState<RateCardZone[]>(existing?.zones ?? []);

  // Zone matrix state — zone×zone for B2B, zone×slab for B2C
  const [zoneMatrix, setZoneMatrix] = useState<Record<string, Record<string, number>>>(
    existing?.zoneMatrix ?? (existing?.rateCardType === 'b2c' ? DEFAULT_B2C_ZONE_MATRIX : DEFAULT_ZONE_MATRIX),
  );

  // Zone names: prefer zones array (edit page), fall back to matrix keys (create page with defaults)
  const zoneNames = zones.length > 0 ? zones.map(z => z.name) : Object.keys(zoneMatrix);

  const defaultValues: Partial<SimpleFields> = existing
    ? {
        name:                existing.name,
        description:         existing.description ?? '',
        isActive:            existing.isActive,
        rateCardType:        existing.rateCardType,
        codChargeType:       existing.codChargeType,
        codChargeValue:      existing.codChargeValue,
        codChargeMin:        existing.codChargeMin,
        codChargeMax:        existing.codChargeMax,
        rtoPercent:          existing.rtoPercent,
        hpJkNeSurcharge:     existing.hpJkNeSurcharge,
        minFreightPerDocket: existing.minFreightPerDocket,
        docketCharges:       existing.docketCharges,
        fovPercent:          existing.fovPercent,
        fovMin:              existing.fovMin,
        greenTaxPerKg:       existing.greenTaxPerKg,
        greenTaxMin:         existing.greenTaxMin,
        fuelSurchargePercent:existing.fuelSurchargePercent,
        oda1PerKg:           existing.oda1PerKg,
        oda1Min:             existing.oda1Min,
        oda2PerKg:           existing.oda2PerKg,
        oda2Min:             existing.oda2Min,
        handlingPerKg:       existing.handlingPerKg,
        mallDeliveryPerKg:   existing.mallDeliveryPerKg,
        mallDeliveryMin:     existing.mallDeliveryMin,
        csdDeliveryPerKg:    existing.csdDeliveryPerKg,
        csdMin:              existing.csdMin,
        higherFloorPerKg:    existing.higherFloorPerKg,
        higherFloorFlat:     existing.higherFloorFlat,
        reAttemptPerKg:      existing.reAttemptPerKg,
        reAttemptFlat:       existing.reAttemptFlat,
        demurragePerKg:      existing.demurragePerKg,
        demurrageMin:        existing.demurrageMin,
      }
    : {
        name:       '',
        description:'',
        isActive:   true,
        ...DEFAULT_CHARGES,
      };

  const { register, handleSubmit, watch, reset, getValues, formState: { errors } } = useForm<SimpleFields>({
    defaultValues,
  });

  const codChargeType  = watch('codChargeType');
  const rateCardType   = watch('rateCardType');

  // For new cards only: when the delivery type changes, reset form fields + matrix to type-specific defaults
  const prevTypeRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (existing) return;
    if (!rateCardType || rateCardType === prevTypeRef.current) return;
    prevTypeRef.current = rateCardType;

    const typeDefaults = DEFAULT_CHARGES_BY_TYPE[rateCardType as keyof typeof DEFAULT_CHARGES_BY_TYPE] ?? {};
    reset({
      name:         getValues('name'),
      description:  getValues('description'),
      isActive:     getValues('isActive') ?? true,
      rateCardType,
      ...typeDefaults,
    });

    if (rateCardType === 'b2c') {
      setZoneMatrix(DEFAULT_B2C_ZONE_MATRIX);
      setZones([]);
    } else if (rateCardType === 'b2b') {
      setZoneMatrix(DEFAULT_ZONE_MATRIX);
      setZones([]);
    } else {
      setZoneMatrix({});
      setZones([]);
    }
  }, [rateCardType, existing, reset, getValues]);

  const handleCellChange = (origin: string, dest: string, value: string) => {
    const num = parseFloat(value);
    setZoneMatrix((prev) => ({
      ...prev,
      [origin]: { ...prev[origin], [dest]: isNaN(num) ? 0 : num },
    }));
  };

  const onSubmit = async (data: SimpleFields) => {
    setSaving(true);
    try {
      const payload: RateCardFormData = {
        ...data,
        zones,
        zoneMatrix,
        isActive: data.isActive ?? true,
      };

      if (existing) {
        await rateCardService.update(existing.id, payload);
        toast.success('Rate card updated');
      } else {
        await rateCardService.create(payload);
        toast.success('Rate card created');
      }
      router.push(ROUTES.ADMIN_RATE_CARDS);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(ROUTES.ADMIN_RATE_CARDS)}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {readOnly ? 'Rate Card' : existing ? 'Edit Rate Card' : 'Create Rate Card'}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {readOnly ? 'You can view this rate card but not change it.' : existing ? 'Update rate card details, zones, and charges.' : 'Pre-filled with default B2B values — update as needed.'}
            </p>
          </div>
        </div>
        <Button type="submit" loading={saving} className="flex items-center gap-2 shrink-0">
          <Save size={15} />
          {existing ? 'Save Changes' : 'Create Rate Card'}
        </Button>
      </div>

      {/* ── 1. Basic Info ── */}
      <Section title="Basic Info">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Name *"
            placeholder="e.g. Standard B2B – Mumbai"
            error={errors.name?.message}
            {...register('name', { required: 'Name is required' })}
          />
          <Input
            label="Description (optional)"
            placeholder="Brief note about this rate card"
            {...register('description')}
          />
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Type *</label>
          <select
            className="w-full sm:max-w-xs h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand bg-white"
            {...register('rateCardType', { required: 'Delivery type is required' })}
          >
            <option value="">Select delivery type…</option>
            {DELIVERY_TYPES.map((dt) => (
              <option key={dt} value={dt}>{DELIVERY_TYPE_LABELS[dt]}</option>
            ))}
          </select>
          {errors.rateCardType && (
            <p className="mt-1 text-xs text-red-500">{String(errors.rateCardType.message)}</p>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" className="w-4 h-4 accent-brand" {...register('isActive')} />
            <span className="text-sm font-medium text-gray-700">Active</span>
          </label>
          <p className="text-xs text-gray-400">Inactive cards are hidden from routing logic.</p>
        </div>
      </Section>

      {/* ── 2. Zone Definitions ── */}
      <Section
        title="Zone Definitions"
        subtitle="Define which states and cities map to each zone. Zone additions and changes are saved immediately."
      >
        {existing ? (
          <ZoneManagementSection
            cardId={existing.id}
            zones={zones}
            onZonesChange={(updated) => {
              setZones(updated);
              setZoneMatrix(prev => {
                const next = { ...prev };
                if (rateCardType === 'b2c') {
                  // B2C: ensure each zone has all slab keys
                  for (const z of updated) {
                    if (!next[z.name]) next[z.name] = {};
                    for (const col of B2C_SLAB_COLS) {
                      if (next[z.name][col.key] === undefined) next[z.name][col.key] = 0;
                    }
                  }
                } else {
                  // B2B: ensure all zone pairs have a value
                  for (const z of updated) {
                    if (!next[z.name]) next[z.name] = {};
                    for (const z2 of updated) {
                      if (next[z.name][z2.name] === undefined) next[z.name][z2.name] = 0;
                    }
                  }
                }
                return next;
              });
            }}
          />
        ) : (
          <p className="text-sm text-gray-400 text-center py-6">
            Save the rate card first, then add zone definitions from the edit page.
          </p>
        )}
      </Section>

      {/* ── 3. Zone Matrix ── */}
      {rateCardType === 'b2c' ? (
        <Section
          title="Zone Matrix — Weight Slab Rates (₹)"
          subtitle="Each zone row shows the base charge and per-kg rate for each weight slab."
        >
          {zoneNames.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No zones defined yet. Add zones above to build the matrix.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="sticky left-0 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-600 border-r border-gray-200 min-w-[56px]">
                      Zone
                    </th>
                    {B2C_SLAB_COLS.map((col) => (
                      <th key={col.key} className="px-2 py-2 text-center font-semibold text-gray-600 min-w-[72px] whitespace-pre-line leading-tight">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {zoneNames.map((zone, ri) => (
                    <tr key={zone} className={ri % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                      <td className="sticky left-0 bg-inherit px-3 py-1.5 font-semibold text-gray-700 border-r border-gray-200 border-b border-gray-100">
                        {zone}
                      </td>
                      {B2C_SLAB_COLS.map((col) => (
                        <td key={col.key} className="px-1 py-1 border-b border-gray-100">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={zoneMatrix[zone]?.[col.key] ?? ''}
                            onChange={(e) => handleCellChange(zone, col.key, e.target.value)}
                            className="w-16 h-7 px-1.5 text-center text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      ) : (
        <Section
          title="Zone Matrix — Base Rate (₹/kg)"
          subtitle="Columns = Origin (Pickup), Rows = Destination (Delivery). Add zone definitions above first."
        >
          {zoneNames.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No zones defined yet. Add zones above to build the matrix.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="sticky left-0 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-600 border-r border-gray-200 min-w-[110px]">
                      Dest ↓ / Origin →
                    </th>
                    {zoneNames.map((z) => (
                      <th key={z} className="px-2 py-2 text-center font-semibold text-gray-600 min-w-[64px]">{z}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {zoneNames.map((dest, ri) => (
                    <tr key={dest} className={ri % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                      <td className="sticky left-0 bg-inherit px-3 py-1.5 font-semibold text-gray-700 border-r border-gray-200 border-b border-gray-100">
                        {dest}
                      </td>
                      {zoneNames.map((origin) => (
                        <td key={origin} className="px-1 py-1 border-b border-gray-100">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={zoneMatrix[origin]?.[dest] ?? ''}
                            onChange={(e) => handleCellChange(origin, dest, e.target.value)}
                            className="w-14 h-7 px-1.5 text-center text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {/* ── 4. COD & RTO ── */}
      <Section title="COD & RTO">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">COD Charge Type</label>
            <select
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand bg-white"
              {...register('codChargeType')}
            >
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat (₹)</option>
            </select>
          </div>
          <Input
            label={`COD Value (${codChargeType === 'percent' ? '%' : '₹'})`}
            type="number" step="0.01"
            placeholder="e.g. 2.5"
            error={errors.codChargeValue?.message}
            {...register('codChargeValue', { valueAsNumber: true })}
          />
          <Input
            label="COD Min (₹)"
            type="number"
            placeholder="e.g. 35"
            {...register('codChargeMin', { valueAsNumber: true })}
          />
          <Input
            label="COD Max (₹, optional)"
            type="number"
            placeholder="—"
            {...register('codChargeMax', { valueAsNumber: true })}
          />
        </div>
        <div className="mt-4 max-w-xs">
          <Input
            label="RTO (% of forward rate)"
            type="number" step="1"
            placeholder="e.g. 75"
            error={errors.rtoPercent?.message}
            {...register('rtoPercent', { valueAsNumber: true })}
          />
        </div>
      </Section>

      {/* ── 5. Additional Surcharges ── */}
      <Section title="Additional Surcharges">
        <div className="grid grid-cols-[1fr_160px_160px] gap-3 pb-2 mb-2 border-b border-gray-100">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Charge</p>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Rate</p>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Minimum / Flat</p>
        </div>

        <ChargeRow label="HP / J&K / NE Surcharge" unit="₹/kg" fieldA="hpJkNeSurcharge" fieldALabel="₹/kg" register={register} errors={errors} />
        <ChargeRow label="Minimum Freight per Docket" unit="flat ₹" fieldA="minFreightPerDocket" fieldALabel="₹ flat" register={register} errors={errors} />
        <ChargeRow label="Docket Charges" unit="flat ₹" fieldA="docketCharges" fieldALabel="₹ flat" register={register} errors={errors} />
        <ChargeRow label="FOV (Freight on Value)" unit="% of declared value" fieldA="fovPercent" fieldALabel="%" fieldB="fovMin" fieldBLabel="Min ₹" register={register} errors={errors} />
        <ChargeRow label="Green Tax" unit="₹/kg" fieldA="greenTaxPerKg" fieldALabel="₹/kg" fieldB="greenTaxMin" fieldBLabel="Min ₹" register={register} errors={errors} />
        <ChargeRow label="Fuel Surcharge" unit="% on base freight" fieldA="fuelSurchargePercent" fieldALabel="%" register={register} errors={errors} />
        <ChargeRow label="ODA Level 1" unit="₹/kg" fieldA="oda1PerKg" fieldALabel="₹/kg" fieldB="oda1Min" fieldBLabel="Min ₹" register={register} errors={errors} />
        <ChargeRow label="ODA Level 2" unit="₹/kg" fieldA="oda2PerKg" fieldALabel="₹/kg" fieldB="oda2Min" fieldBLabel="Min ₹" register={register} errors={errors} />
        <ChargeRow label="Handling Charges" unit="₹/kg" fieldA="handlingPerKg" fieldALabel="₹/kg" register={register} errors={errors} />
        <ChargeRow label="Mall Delivery" unit="₹/kg" fieldA="mallDeliveryPerKg" fieldALabel="₹/kg" fieldB="mallDeliveryMin" fieldBLabel="Min ₹" register={register} errors={errors} />
        <ChargeRow label="CSD Delivery" unit="₹/kg" fieldA="csdDeliveryPerKg" fieldALabel="₹/kg" fieldB="csdMin" fieldBLabel="Min ₹" register={register} errors={errors} />
        <ChargeRow label="Higher Floor Delivery" unit="₹/kg or flat — take higher" fieldA="higherFloorPerKg" fieldALabel="₹/kg" fieldB="higherFloorFlat" fieldBLabel="₹ flat" register={register} errors={errors} />
        <ChargeRow label="Re-attempt Charge" unit="₹/kg or flat — take higher" fieldA="reAttemptPerKg" fieldALabel="₹/kg" fieldB="reAttemptFlat" fieldBLabel="₹ flat" register={register} errors={errors} />
        <ChargeRow label="Demurrage" unit="₹/kg" fieldA="demurragePerKg" fieldALabel="₹/kg" fieldB="demurrageMin" fieldBLabel="Min ₹" register={register} errors={errors} />
      </Section>

      {/* Footer save */}
      <div className="flex justify-end pb-8">
        <Button type="submit" loading={saving} className="flex items-center gap-2">
          <Save size={15} />
          {existing ? 'Save Changes' : 'Create Rate Card'}
        </Button>
      </div>
    </form>
  );
}
