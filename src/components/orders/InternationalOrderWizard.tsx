'use client';

import { useState, useMemo } from 'react';
import { useForm, useFieldArray, FormProvider, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Check, ChevronRight, ChevronLeft, Plus, Trash2, Upload, X, FileCheck2, Loader2, Info } from 'lucide-react';
import {
  internationalOrderFormSchema,
  type InternationalOrderFormValues,
  type InternationalSubtype,
  type DocumentType,
} from '@/types/order';
import { INTERNATIONAL_SUBTYPES, SUBTYPE_LABELS, DOCUMENT_LABELS } from '@/constants/internationalShipment';
import { COUNTRIES } from '@/constants/countries';
import { requiredDocumentsFor } from '@/lib/internationalDocuments';
import {
  createInternationalOrder,
  uploadInternationalDocument,
  removeInternationalDocument,
  submitInternationalOrder,
} from '@/services/orderService';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { RateComparisonPanel } from '@/components/orders/international/RateComparisonPanel';
import type { IntlQuote } from '@/types/internationalRateCard';

type StepKey = 'shipper' | 'consignee' | 'shipmentType' | 'lineItems' | 'rates' | 'invoice' | 'documents' | 'review';

const STEPS: { key: StepKey; label: string }[] = [
  { key: 'shipper',      label: 'Shipper'      },
  { key: 'consignee',    label: 'Consignee'    },
  { key: 'shipmentType', label: 'Shipment Type'},
  { key: 'lineItems',    label: 'Products'     },
  { key: 'rates',        label: 'Rates'        },
  { key: 'invoice',      label: 'Invoice'      },
  { key: 'documents',    label: 'Documents'    },
  { key: 'review',       label: 'Review'       },
];

const FIELDS_FOR_STEP: Record<Exclude<StepKey, 'documents' | 'review' | 'rates'>, string[]> = {
  shipper:      ['shipper'],
  consignee:    ['consignee'],
  shipmentType: ['internationalSubtype'],
  lineItems:    ['lineItems'],
  invoice:      ['invoice', 'hasDangerousGoods'],
};

interface WizardProps {
  mode?:        'client' | 'admin';
  endClientId?: string;        // required when mode === 'admin'
  onComplete?:  (orderId: string) => void;
}

export function InternationalOrderWizard({ mode = 'client', endClientId, onComplete }: WizardProps = {}) {
  const isAdmin = mode === 'admin';
  const router = useRouter();
  const form = useForm<InternationalOrderFormValues>({
    resolver: zodResolver(internationalOrderFormSchema),
    defaultValues: {
      paymentMode:          'prepaid',
      codAmount:            0,
      internationalSubtype: INTERNATIONAL_SUBTYPES.CSB_IV,
      shipper: {
        name: '', line1: '', line2: '', city: '', state: '', pincode: '',
        country: 'India', mobile: '', email: '', aadhaarNumber: '',
      },
      consignee: {
        name: '', line1: '', line2: '', city: '', state: '', postalCode: '',
        countryIso2: '', mobile: '', email: '',
      },
      lineItems: [{
        description: '', hsnCode: '', noOfBoxes: 1, units: 1, unitPrice: 0,
        weightGrams: 0, dimensions: { length: 0, width: 0, height: 0 },
      }],
      invoice: {
        number: '', date: '', description: '', isGstInvoice: true,
      },
      hasDangerousGoods: false,
      sku: '', channelName: '', notes: '',
    },
    mode: 'onBlur',
  });

  const [step, setStep] = useState<StepKey>('shipper');
  const [draftOrderId, setDraftOrderId] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<Partial<Record<DocumentType, { fileName: string }>>>({});
  const [selectedQuote, setSelectedQuote] = useState<IntlQuote | null>(null);
  const stepIdx = STEPS.findIndex(s => s.key === step);

  // Create-draft mutation — runs when leaving the Invoice step
  const createMutation = useMutation({
    mutationFn: (values: InternationalOrderFormValues) => {
      const selection = selectedQuote ? {
        selectedRateCardId:   selectedQuote.rateCardId,
        selectedPartner:      selectedQuote.partner,
        selectedProduct:      selectedQuote.product,
        selectedFreightTotal: selectedQuote.total,
      } : {};
      const payload = { ...values, ...selection, ...(isAdmin ? { endClientId: endClientId! } : {}) };
      return createInternationalOrder(payload, isAdmin);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const submitMutation = useMutation({
    mutationFn: () => submitInternationalOrder(draftOrderId!, isAdmin),
    onSuccess: () => {
      toast.success('Booking submitted');
      if (onComplete) onComplete(draftOrderId!);
      else router.push(
        isAdmin
          ? ROUTES.ADMIN_ORDER_DETAIL(draftOrderId!)
          : ROUTES.CLIENT_ORDER_DETAIL(draftOrderId!),
      );
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  async function goNext() {
    // Validate the slice of the form relevant to the current step
    if (step in FIELDS_FOR_STEP) {
      const fields = FIELDS_FOR_STEP[step as keyof typeof FIELDS_FOR_STEP] as (keyof InternationalOrderFormValues)[];
      const ok = await form.trigger(fields);
      if (!ok) return;
    }

    // The Rates step requires the user to pick a partner before continuing.
    if (step === 'rates' && !selectedQuote) {
      toast.error('Select a rate to continue');
      return;
    }

    // When the user leaves Invoice → Documents we create the draft so we have
    // an orderId to attach uploads to. After this point uploads land directly
    // on the live order.
    if (step === 'invoice' && !draftOrderId) {
      const values = form.getValues();
      const created = await createMutation.mutateAsync(values).catch(() => null);
      if (!created) return;
      setDraftOrderId(created.id);
    }

    setStep(STEPS[stepIdx + 1].key);
  }

  function goBack() {
    if (stepIdx > 0) setStep(STEPS[stepIdx - 1].key);
  }

  return (
    <FormProvider {...form}>
      <div className="space-y-5">
        <StepIndicator current={step} />

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          {step === 'shipper'      && <ShipperStep />}
          {step === 'consignee'    && <ConsigneeStep />}
          {step === 'shipmentType' && <ShipmentTypeStep />}
          {step === 'lineItems'    && <LineItemsStep />}
          {step === 'rates'        && <RatesStep selectedQuote={selectedQuote} onSelect={setSelectedQuote} />}
          {step === 'invoice'      && <InvoiceStep />}
          {step === 'documents'    && (
            <DocumentsStep
              orderId={draftOrderId}
              isAdmin={isAdmin}
              uploaded={uploadedDocs}
              onUploaded={(t, info) => setUploadedDocs(prev => ({ ...prev, [t]: info }))}
              onRemoved={(t) => setUploadedDocs(prev => { const c = { ...prev }; delete c[t]; return c; })}
            />
          )}
          {step === 'review' && <ReviewStep uploadedDocs={uploadedDocs} selectedQuote={selectedQuote} />}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" onClick={goBack} disabled={stepIdx === 0 || createMutation.isPending} className="flex items-center gap-1.5">
            <ChevronLeft size={14} /> Back
          </Button>

          {step !== 'review' ? (
            <Button onClick={goNext} loading={createMutation.isPending} className="flex items-center gap-1.5">
              Next <ChevronRight size={14} />
            </Button>
          ) : (
            <Button
              onClick={() => submitMutation.mutate()}
              loading={submitMutation.isPending}
              disabled={!draftOrderId}
              className="flex items-center gap-1.5"
            >
              <Check size={14} /> Submit Booking
            </Button>
          )}
        </div>
      </div>
    </FormProvider>
  );
}

function StepIndicator({ current }: { current: StepKey }) {
  const idx = STEPS.findIndex(s => s.key === current);
  return (
    <ol className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
      {STEPS.map((s, i) => {
        const active = i === idx;
        const done   = i < idx;
        return (
          <li key={s.key} className="flex items-center gap-1.5 shrink-0">
            <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium ${
              done   ? 'bg-brand text-white' :
              active ? 'bg-brand-light text-brand ring-2 ring-brand' :
                       'bg-gray-100 text-gray-500'
            }`}>
              {done ? <Check size={12} /> : i + 1}
            </span>
            <span className={`text-xs sm:text-sm whitespace-nowrap ${active ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
              {s.label}
            </span>
            {i < STEPS.length - 1 && <ChevronRight size={12} className="text-gray-300 ml-1" />}
          </li>
        );
      })}
    </ol>
  );
}

// ── Steps ─────────────────────────────────────────────────────────────────

function ShipperStep() {
  const { register, formState: { errors } } = useFormContext<InternationalOrderFormValues>();
  const e = errors.shipper;
  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-gray-700">Shipper (Sender) Details</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Shipper Name *" error={e?.name?.message} {...register('shipper.name')} />
        <Input label="Mobile *" placeholder="10-digit" error={e?.mobile?.message} {...register('shipper.mobile')} />
        <Input label="Email *" type="email" error={e?.email?.message} {...register('shipper.email')} />
        <Input label="Aadhaar Number *" placeholder="12 digits" error={e?.aadhaarNumber?.message} {...register('shipper.aadhaarNumber')} />
      </div>
      <Input label="Address Line 1 *" error={e?.line1?.message} {...register('shipper.line1')} />
      <Input label="Address Line 2 (optional)" {...register('shipper.line2')} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input label="City *" error={e?.city?.message} {...register('shipper.city')} />
        <Input label="State *" error={e?.state?.message} {...register('shipper.state')} />
        <Input label="Pincode *" placeholder="6 digits" error={e?.pincode?.message} {...register('shipper.pincode')} />
      </div>
    </div>
  );
}

function ConsigneeStep() {
  const { register, setValue, watch, formState: { errors } } = useFormContext<InternationalOrderFormValues>();
  const e = errors.consignee;

  const countryIso2 = watch('consignee.countryIso2');
  const dial = COUNTRIES.find(c => c.iso2 === countryIso2)?.dial ?? '';
  // The stored mobile is always `<dial> <local>`; the local part is what the user edits.
  const localNumber = String(watch('consignee.mobile') ?? '').replace(/^\+\d+\s*/, '');

  const setMobile = (local: string) => {
    const cleaned = local.replace(/[^\d\s-]/g, '');   // digits, spaces, dashes only
    setValue('consignee.mobile', dial ? `${dial} ${cleaned}`.trimEnd() : cleaned, {
      shouldValidate: true, shouldDirty: true,
    });
  };

  // Changing the country swaps the locked dial prefix but keeps the local number.
  const handleCountryChange = (iso2: string) => {
    const newDial = COUNTRIES.find(c => c.iso2 === iso2)?.dial ?? '';
    setValue('consignee.mobile', newDial ? `${newDial} ${localNumber}`.trimEnd() : localNumber, {
      shouldValidate: true, shouldDirty: true,
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-gray-700">Consignee (Receiver) Details</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Country *</label>
          <select
            {...register('consignee.countryIso2', { onChange: (ev) => handleCountryChange(ev.target.value) })}
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 bg-white"
          >
            <option value="">Select a country…</option>
            {COUNTRIES.map(c => <option key={c.iso2} value={c.iso2}>{c.name} ({c.dial})</option>)}
          </select>
          {e?.countryIso2?.message && <p className="mt-1 text-xs text-red-500">{e.countryIso2.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Mobile *</label>
          <div className={`flex rounded-lg border ${e?.mobile ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-white'} focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 overflow-hidden`}>
            <span className="flex items-center px-3 text-sm font-medium text-gray-500 bg-gray-50 border-r border-gray-200 select-none">
              {dial || '+—'}
            </span>
            <input
              type="tel"
              value={localNumber}
              onChange={(ev) => setMobile(ev.target.value)}
              disabled={!dial}
              placeholder={dial ? 'phone number' : 'select country first'}
              className="flex-1 px-3 py-2.5 text-sm text-gray-900 outline-none disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
          </div>
          {e?.mobile?.message && <p className="mt-1 text-xs text-red-500">{e.mobile.message}</p>}
        </div>
        <Input label="Consignee Name *" error={e?.name?.message} {...register('consignee.name')} />
        <Input label="Email *" type="email" error={e?.email?.message} {...register('consignee.email')} />
      </div>
      <Input label="Address Line 1 *" error={e?.line1?.message} {...register('consignee.line1')} />
      <Input label="Address Line 2 (optional)" {...register('consignee.line2')} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input label="City *" error={e?.city?.message} {...register('consignee.city')} />
        <Input label="State / Province (optional)" {...register('consignee.state')} />
        <Input label="Postal Code *" error={e?.postalCode?.message} {...register('consignee.postalCode')} />
      </div>
    </div>
  );
}

function ShipmentTypeStep() {
  const { register, watch, formState: { errors } } = useFormContext<InternationalOrderFormValues>();
  const selected = watch('internationalSubtype');
  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-gray-700">Choose Shipment Type</p>
      <p className="text-xs text-gray-500">The selected subtype drives which documents you&apos;ll need to upload.</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(Object.keys(SUBTYPE_LABELS) as InternationalSubtype[]).map(st => {
          const active = selected === st;
          return (
            <label
              key={st}
              className={`block p-4 rounded-xl border-2 cursor-pointer transition-colors ${active ? 'border-brand bg-brand-light' : 'border-gray-200 hover:border-gray-300'}`}
            >
              <input type="radio" value={st} {...register('internationalSubtype')} className="sr-only" />
              <p className={`text-sm font-semibold ${active ? 'text-brand' : 'text-gray-800'}`}>{SUBTYPE_LABELS[st]}</p>
            </label>
          );
        })}
      </div>
      {errors.internationalSubtype?.message && (
        <p className="text-xs text-red-500">{errors.internationalSubtype.message}</p>
      )}
    </div>
  );
}

function LineItemsStep() {
  const { register, watch, control, formState: { errors } } = useFormContext<InternationalOrderFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'lineItems' });
  const lineItems = watch('lineItems') ?? [];
  const totals = lineItems.reduce((acc, li) => {
    const value = (li.units ?? 0) * (li.unitPrice ?? 0);
    return {
      boxes: acc.boxes + (li.noOfBoxes ?? 0),
      value: acc.value + value,
    };
  }, { boxes: 0, value: 0 });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-700">Product Details</p>
        <Button type="button" variant="outline" onClick={() => append({
          description: '', hsnCode: '', noOfBoxes: 1, units: 1, unitPrice: 0,
          weightGrams: 0, dimensions: { length: 0, width: 0, height: 0 },
        })} className="flex items-center gap-1.5">
          <Plus size={13} /> Add Product
        </Button>
      </div>

      {fields.map((field, idx) => {
        const li = lineItems[idx];
        const productValue = (li?.units ?? 0) * (li?.unitPrice ?? 0);
        const itemErrors   = errors.lineItems?.[idx];
        return (
          <div key={field.id} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50/40">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500">Product #{idx + 1}</p>
              {fields.length > 1 && (
                <button type="button" onClick={() => remove(idx)} className="text-gray-400 hover:text-red-500">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Description *" error={itemErrors?.description?.message} {...register(`lineItems.${idx}.description` as const)} />
              <Input label="HSN Code *" error={itemErrors?.hsnCode?.message} {...register(`lineItems.${idx}.hsnCode` as const)} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input label="Boxes *" type="number" error={itemErrors?.noOfBoxes?.message} {...register(`lineItems.${idx}.noOfBoxes` as const, { valueAsNumber: true })} />
              <Input label="Units *" type="number" error={itemErrors?.units?.message} {...register(`lineItems.${idx}.units` as const, { valueAsNumber: true })} />
              <Input label="Unit Price (₹) *" type="number" error={itemErrors?.unitPrice?.message} {...register(`lineItems.${idx}.unitPrice` as const, { valueAsNumber: true })} />
              <Input label="Weight (g) *" type="number" error={itemErrors?.weightGrams?.message} {...register(`lineItems.${idx}.weightGrams` as const, { valueAsNumber: true })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Length (cm) *" type="number" error={itemErrors?.dimensions?.length?.message} {...register(`lineItems.${idx}.dimensions.length` as const, { valueAsNumber: true })} />
              <Input label="Width (cm) *"  type="number" error={itemErrors?.dimensions?.width?.message}  {...register(`lineItems.${idx}.dimensions.width`  as const, { valueAsNumber: true })} />
              <Input label="Height (cm) *" type="number" error={itemErrors?.dimensions?.height?.message} {...register(`lineItems.${idx}.dimensions.height` as const, { valueAsNumber: true })} />
            </div>
            <p className="text-xs text-gray-500 pt-1 border-t border-gray-100">
              Product value (units × unit price): <span className="font-semibold text-gray-700">₹{productValue.toFixed(2)}</span>
            </p>
          </div>
        );
      })}

      <div className="flex items-center justify-end gap-5 text-sm pt-3 border-t border-gray-100">
        <p className="text-gray-500">Total Boxes: <span className="text-gray-800 font-semibold">{totals.boxes}</span></p>
        <p className="text-gray-500">Total Value: <span className="text-gray-800 font-semibold">₹{totals.value.toFixed(2)}</span></p>
      </div>
    </div>
  );
}

function RatesStep({ selectedQuote, onSelect }: { selectedQuote: IntlQuote | null; onSelect: (q: IntlQuote) => void }) {
  const { watch } = useFormContext<InternationalOrderFormValues>();
  const consignee = watch('consignee');
  const lineItems = watch('lineItems') ?? [];

  const countryName = COUNTRIES.find(c => c.iso2 === consignee?.countryIso2)?.name ?? '';
  const totalGrams = lineItems.reduce((sum, li) => sum + (li.weightGrams ?? 0), 0);

  // Auto-fill dimensions from the products entered in the Products step so they
  // don't have to be re-typed here. Exact for a single line item; the first
  // item's box is used as the starting point for multi-item shipments (editable).
  const dims = lineItems[0]?.dimensions;
  const dimStr = (v?: number) => (v ? String(v) : '');

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-gray-700">Compare &amp; Select Rate</p>
        <p className="text-xs text-gray-500">
          Prefilled from your consignee and product details — adjust if needed, then compare partners and pick one.
        </p>
      </div>
      <RateComparisonPanel
        defaults={{
          destinationCountry: countryName,
          destinationPostcode: consignee?.postalCode ?? '',
          weightKg: totalGrams ? String(totalGrams / 1000) : '',
          lengthCm: dimStr(dims?.length),
          widthCm:  dimStr(dims?.width),
          heightCm: dimStr(dims?.height),
        }}
        selectedRateCardId={selectedQuote?.rateCardId ?? null}
        onSelect={onSelect}
      />
    </div>
  );
}

function InvoiceStep() {
  const { register, watch, setValue, formState: { errors } } = useFormContext<InternationalOrderFormValues>();
  const e = errors.invoice;

  const isGstInvoice = watch('invoice.isGstInvoice');
  const hasDangerousGoods = watch('hasDangerousGoods');
  const setBool = (name: 'invoice.isGstInvoice' | 'hasDangerousGoods', value: boolean) =>
    setValue(name, value, { shouldValidate: true, shouldDirty: true });

  const lineItems = watch('lineItems') ?? [];
  const totals = lineItems.reduce((acc, li) => ({
    boxes: acc.boxes + (li.noOfBoxes ?? 0),
    value: acc.value + (li.units ?? 0) * (li.unitPrice ?? 0),
  }), { boxes: 0, value: 0 });

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-gray-700">Invoice Details</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Invoice Number *" error={e?.number?.message} {...register('invoice.number')} />
        <Input label="Invoice Date *" type="date" error={e?.date?.message} {...register('invoice.date')} />
      </div>
      <Input label="Description *" error={e?.description?.message} {...register('invoice.description')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Total Boxes (auto-calculated)"
          type="number"
          defaultValue={totals.boxes}
          {...register('invoice.totalBoxes', { valueAsNumber: true })}
        />
        <Input
          label="Total Amount ₹ (auto-calculated)"
          type="number"
          defaultValue={totals.value}
          {...register('invoice.totalAmount', { valueAsNumber: true })}
        />
      </div>

      <fieldset className="pt-2">
        <legend className="text-xs font-medium text-gray-600 mb-2">Is the Commercial Invoice GST or Non-GST? *</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer ${isGstInvoice === true ? 'border-brand bg-brand-light' : 'border-gray-200 hover:border-gray-300'}`}>
            <input type="radio" name="isGstInvoice" checked={isGstInvoice === true} onChange={() => setBool('invoice.isGstInvoice', true)} />
            <span className="text-sm">GST Invoice (LUT not required)</span>
          </label>
          <label className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer ${isGstInvoice === false ? 'border-brand bg-brand-light' : 'border-gray-200 hover:border-gray-300'}`}>
            <input type="radio" name="isGstInvoice" checked={isGstInvoice === false} onChange={() => setBool('invoice.isGstInvoice', false)} />
            <span className="text-sm">Non-GST Invoice (LUT required)</span>
          </label>
        </div>
        {isGstInvoice === false && (
          <div className="mt-3">
            <Input label="LUT Number *" placeholder="Enter LUT number" error={e?.lutNumber?.message} {...register('invoice.lutNumber')} />
          </div>
        )}
      </fieldset>

      <fieldset className="pt-2">
        <legend className="text-xs font-medium text-gray-600 mb-2">Does the shipment contain Dangerous Goods? *</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer ${hasDangerousGoods === false ? 'border-brand bg-brand-light' : 'border-gray-200 hover:border-gray-300'}`}>
            <input type="radio" name="hasDangerousGoods" checked={hasDangerousGoods === false} onChange={() => setBool('hasDangerousGoods', false)} />
            <span className="text-sm">No (MSDS not required)</span>
          </label>
          <label className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer ${hasDangerousGoods === true ? 'border-brand bg-brand-light' : 'border-gray-200 hover:border-gray-300'}`}>
            <input type="radio" name="hasDangerousGoods" checked={hasDangerousGoods === true} onChange={() => setBool('hasDangerousGoods', true)} />
            <span className="text-sm">Yes (MSDS required)</span>
          </label>
        </div>
      </fieldset>

      {(isGstInvoice === false || hasDangerousGoods === true) && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <Info size={14} className="mt-0.5 shrink-0" />
          <p>
            Based on your selection, you&apos;ll also need to upload
            {isGstInvoice === false && <span className="mx-1 inline-flex rounded bg-amber-100 px-1.5 py-0.5 font-medium">LUT</span>}
            {isGstInvoice === false && hasDangerousGoods === true && ' and'}
            {hasDangerousGoods === true && <span className="mx-1 inline-flex rounded bg-amber-100 px-1.5 py-0.5 font-medium">MSDS</span>}
            on the <span className="font-medium">Documents</span> step.
          </p>
        </div>
      )}
    </div>
  );
}

function DocumentsStep({
  orderId,
  isAdmin,
  uploaded,
  onUploaded,
  onRemoved,
}: {
  orderId:  string | null;
  isAdmin:  boolean;
  uploaded: Partial<Record<DocumentType, { fileName: string }>>;
  onUploaded: (t: DocumentType, info: { fileName: string }) => void;
  onRemoved:  (t: DocumentType) => void;
}) {
  const { watch } = useFormContext<InternationalOrderFormValues>();
  const subtype           = watch('internationalSubtype');
  const isGstInvoice      = watch('invoice.isGstInvoice');
  const hasDangerousGoods = watch('hasDangerousGoods');

  const required = useMemo(
    () => requiredDocumentsFor({ subtype, isGstInvoice, hasDangerousGoods }),
    [subtype, isGstInvoice, hasDangerousGoods],
  );

  if (!orderId) {
    return <p className="text-sm text-red-600">Draft order was not created. Go back and re-submit the Invoice step.</p>;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-gray-700">Required Documents</p>
      <p className="text-xs text-gray-500">Upload PDF, JPG, or PNG — max 10 MB each.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {required.map((type) => (
          <DocumentTile
            key={type}
            orderId={orderId}
            isAdmin={isAdmin}
            type={type}
            uploaded={uploaded[type]}
            onUploaded={(info) => onUploaded(type, info)}
            onRemoved={() => onRemoved(type)}
          />
        ))}
      </div>
    </div>
  );
}

function DocumentTile({
  orderId, isAdmin, type, uploaded, onUploaded, onRemoved,
}: {
  orderId:    string;
  isAdmin:    boolean;
  type:       DocumentType;
  uploaded?:  { fileName: string };
  onUploaded: (info: { fileName: string }) => void;
  onRemoved:  () => void;
}) {
  const [busy, setBusy] = useState<'uploading' | 'removing' | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy('uploading');
    try {
      await uploadInternationalDocument(orderId, type, file, isAdmin);
      onUploaded({ fileName: file.name });
      toast.success(`${DOCUMENT_LABELS[type]} uploaded`);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(null);
      e.target.value = '';
    }
  }

  async function handleRemove() {
    setBusy('removing');
    try {
      await removeInternationalDocument(orderId, type, isAdmin);
      onRemoved();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={`border-2 rounded-xl p-3 ${uploaded ? 'border-green-200 bg-green-50/40' : 'border-dashed border-gray-200'}`}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium text-gray-800">{DOCUMENT_LABELS[type]}</p>
        <span className="text-[10px] uppercase tracking-wide text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full">Required</span>
      </div>
      {uploaded ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-green-700 truncate">
            <FileCheck2 size={12} /> {uploaded.fileName}
          </span>
          <button
            type="button"
            onClick={handleRemove}
            disabled={busy !== null}
            className="text-gray-400 hover:text-red-500 disabled:opacity-50"
          >
            {busy === 'removing' ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
          </button>
        </div>
      ) : (
        <label className={`flex items-center justify-center gap-1.5 py-2 text-xs rounded-lg cursor-pointer transition-colors ${busy ? 'bg-gray-100 text-gray-400' : 'bg-white border border-gray-200 text-gray-600 hover:border-brand hover:text-brand'}`}>
          {busy === 'uploading' ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
          {busy === 'uploading' ? 'Uploading…' : 'Choose file'}
          <input type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={handleFile} disabled={busy !== null} />
        </label>
      )}
    </div>
  );
}

function ReviewStep({ uploadedDocs, selectedQuote }: { uploadedDocs: Partial<Record<DocumentType, { fileName: string }>>; selectedQuote: IntlQuote | null }) {
  const { watch } = useFormContext<InternationalOrderFormValues>();
  const v = watch();
  const totals = (v.lineItems ?? []).reduce((acc, li) => ({
    boxes: acc.boxes + (li.noOfBoxes ?? 0),
    value: acc.value + (li.units ?? 0) * (li.unitPrice ?? 0),
  }), { boxes: 0, value: 0 });

  const required = requiredDocumentsFor({
    subtype:           v.internationalSubtype,
    isGstInvoice:      v.invoice?.isGstInvoice ?? true,
    hasDangerousGoods: v.hasDangerousGoods ?? false,
  });
  const missing = required.filter(t => !uploadedDocs[t]);

  return (
    <div className="space-y-4 text-sm">
      <p className="font-medium text-gray-700">Review &amp; Submit</p>

      <Summary title="Shipment Type" rows={[['Subtype', SUBTYPE_LABELS[v.internationalSubtype]]]} />

      <Summary title="Selected Rate" rows={selectedQuote ? [
        ['Partner', selectedQuote.partner],
        ['Product', selectedQuote.product],
        ['Zone', selectedQuote.zone],
        ['Chargeable', `${selectedQuote.chargeableKg} kg`],
        ['Total', `₹${selectedQuote.total.toLocaleString('en-IN')}`],
      ] : [['Rate', 'None selected']]} />

      <Summary title="Shipper" rows={[
        ['Name', v.shipper.name], ['Mobile', v.shipper.mobile], ['Email', v.shipper.email],
        ['Aadhaar', `XXXX XXXX ${v.shipper.aadhaarNumber.slice(-4)}`],
        ['Address', `${v.shipper.line1}, ${v.shipper.city}, ${v.shipper.state} ${v.shipper.pincode}`],
      ]} />

      <Summary title="Consignee" rows={[
        ['Name', v.consignee.name], ['Country', v.consignee.countryIso2],
        ['Mobile', v.consignee.mobile], ['Email', v.consignee.email],
        ['Address', `${v.consignee.line1}, ${v.consignee.city} ${v.consignee.postalCode}`],
      ]} />

      <Summary title="Invoice" rows={[
        ['Number', v.invoice.number], ['Date', v.invoice.date],
        ['Total Boxes', String(totals.boxes)], ['Total Amount', `₹${totals.value.toFixed(2)}`],
        ['Invoice Type', v.invoice.isGstInvoice ? 'GST' : 'Non-GST'],
        ...(!v.invoice.isGstInvoice ? [['LUT Number', v.invoice.lutNumber || '—'] as [string, string]] : []),
        ['Dangerous Goods', v.hasDangerousGoods ? 'Yes' : 'No'],
      ]} />

      <div>
        <p className="text-xs font-medium text-gray-500 mb-2">Products ({(v.lineItems ?? []).length})</p>
        <ul className="space-y-1.5">
          {v.lineItems?.map((li, i) => (
            <li key={i} className="flex items-center justify-between text-xs bg-gray-50 px-3 py-2 rounded-lg">
              <span>{li.description} · HSN {li.hsnCode}</span>
              <span className="text-gray-500">{li.units} × ₹{li.unitPrice} · {li.weightGrams}g</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs font-medium text-gray-500 mb-2">Documents</p>
        <ul className="space-y-1">
          {required.map(t => (
            <li key={t} className="flex items-center gap-2 text-xs">
              {uploadedDocs[t]
                ? <Check size={12} className="text-green-600" />
                : <X size={12} className="text-red-500" />}
              <span className={uploadedDocs[t] ? 'text-gray-700' : 'text-red-600'}>{DOCUMENT_LABELS[t]}</span>
              {uploadedDocs[t] && <span className="text-gray-400">— {uploadedDocs[t]?.fileName}</span>}
            </li>
          ))}
        </ul>
        {missing.length > 0 && (
          <p className="text-xs text-red-600 mt-2">
            Upload all required documents before submitting.
          </p>
        )}
      </div>
    </div>
  );
}

function Summary({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500 mb-1.5">{title}</p>
      <div className="bg-gray-50 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {rows.map(([k, val]) => (
          <div key={k} className="flex justify-between gap-2">
            <span className="text-gray-500">{k}</span>
            <span className="text-gray-800 font-medium truncate">{val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
