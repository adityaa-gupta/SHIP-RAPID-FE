'use client';

import { useEffect, useRef, useState } from 'react';
import { type UseFormReturn, type FieldValues } from 'react-hook-form';
import { Loader2, ChevronDown, ChevronUp, Package } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { estimateRate, type FreightBreakdown } from '@/services/orderService';
import { PincodeTypeahead } from './PincodeTypeahead';

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: UseFormReturn<FieldValues, any, any>;
  isAdmin?: boolean;
  orderType: string;
  paymentMode: 'cod' | 'prepaid';
  onServiceabilityChange?: (serviceable: boolean) => void;
}

export function OrderFormFields({
  form,
  isAdmin = false,
  orderType,
  paymentMode,
  onServiceabilityChange,
}: Props) {
  const { register, watch, setValue, getValues, formState: { errors } } = form;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const e = errors as any;

  const shipmentType = watch('shipmentType') as 'forward' | 'reverse' | undefined;
  const qcRequired   = watch('qcRequired') as boolean | undefined;
  const orderAmount  = watch('orderAmount') as number | undefined;
  const codAmount    = watch('codAmount') as number | undefined;
  const [showOptional, setShowOptional] = useState(false);

  // Pincode serviceability state (both pickup and delivery)
  const [pickupServiceable,   setPickupServiceable]   = useState(false);
  const [deliveryServiceable, setDeliveryServiceable] = useState(false);

  // Freight estimate state
  const [estimate, setEstimate]     = useState<FreightBreakdown | null>(null);
  const [estimating, setEstimating] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync codAmount with paymentMode / orderAmount changes
  useEffect(() => {
    if (paymentMode === 'prepaid') {
      setValue('codAmount', 0);
    } else if (paymentMode === 'cod') {
      // Pre-fill COD value from product value whenever it's still unset
      const currentCod = (getValues('codAmount') as number) ?? 0;
      if (!currentCod && orderAmount && orderAmount > 0) {
        setValue('codAmount', orderAmount);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMode, orderAmount]);

  // Default shipmentType to forward
  useEffect(() => {
    if (!shipmentType) setValue('shipmentType', 'forward');
  }, [shipmentType, setValue]);

  // Propagate serviceability up — both pickup AND delivery must be serviceable
  useEffect(() => {
    onServiceabilityChange?.(pickupServiceable && deliveryServiceable);
  }, [pickupServiceable, deliveryServiceable, onServiceabilityChange]);

  // Live freight estimate — admin only (hidden from client panel)
  const pickupPincode   = watch('pickup.pincode') as string | undefined;
  const deliveryPincode = watch('recipient.address.pincode') as string | undefined;
  const weightGrams     = watch('package.weightGrams') as number | undefined;
  const lengthCm        = watch('package.dimensions.length') as number | undefined;
  const widthCm         = watch('package.dimensions.width') as number | undefined;
  const heightCm        = watch('package.dimensions.height') as number | undefined;


  useEffect(() => {
    if (!isAdmin) return; // estimate only shown in admin panel

    if (debounceRef.current) clearTimeout(debounceRef.current);

    const ready =
      pickupServiceable &&
      deliveryServiceable &&
      orderType &&
      pickupPincode?.length === 6 &&
      deliveryPincode?.length === 6 &&
      weightGrams && weightGrams > 0;

    if (!ready) { setEstimate(null); return; }

    debounceRef.current = setTimeout(async () => {
      setEstimating(true);
      try {
        const result = await estimateRate({
          orderType,
          pickupPincode:   pickupPincode!,
          deliveryPincode: deliveryPincode!,
          weightGrams:     weightGrams!,
          lengthCm:        lengthCm || undefined,
          widthCm:         widthCm  || undefined,
          heightCm:        heightCm || undefined,
          orderAmount:     orderAmount || undefined,
          paymentMode,
          codAmount:       codAmount || undefined,
          shipmentType:    shipmentType || 'forward',
          qcRequired:      qcRequired || false,
        }, isAdmin);
        setEstimate(result);
      } catch {
        setEstimate(null);
      } finally {
        setEstimating(false);
      }
    }, 600);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupServiceable, deliveryServiceable, orderType, pickupPincode, deliveryPincode, weightGrams, lengthCm, widthCm, heightCm, orderAmount, paymentMode, codAmount, shipmentType, qcRequired]);

  return (
    <div className="space-y-6">

      {/* Product Value + COD Amount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Product Value (₹) *"
          type="number"
          placeholder="Declared value of goods"
          error={e.orderAmount?.message}
          {...register('orderAmount', { valueAsNumber: true })}
        />
        {paymentMode === 'cod' && (
          <Input
            label="COD Value (₹) *"
            type="number"
            placeholder="Amount to collect at delivery"
            error={e.codAmount?.message}
            {...register('codAmount', { valueAsNumber: true })}
          />
        )}
      </div>

      {/* Pickup / Consignor */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Pickup / Consignor <span className="text-red-500">*</span></p>
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Company Name (optional)"
              placeholder="Sender company"
              {...register('pickup.companyName')}
            />
            <Input
              label="Contact No. (optional)"
              placeholder="10-digit number"
              error={e.pickup?.phone?.message}
              {...register('pickup.phone')}
            />
            <Input
              label="Email ID (optional)"
              type="email"
              placeholder="sender@company.com"
              error={e.pickup?.email?.message}
              {...register('pickup.email')}
            />
          </div>
          <Input
            label="Pickup Address"
            placeholder="Building / Street"
            error={e.pickup?.line1?.message}
            {...register('pickup.line1')}
          />
          <Input
            label="Address Line 2 (optional)"
            placeholder="Landmark / Area"
            {...register('pickup.line2')}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="City"
              placeholder="Auto-filled from pincode"
              error={e.pickup?.city?.message}
              {...register('pickup.city')}
            />
            <Input
              label="State"
              placeholder="Auto-filled from pincode"
              error={e.pickup?.state?.message}
              {...register('pickup.state')}
            />
            <PincodeTypeahead
              deliveryTypeKey={orderType}
              isAdmin={isAdmin}
              context="pickup"
              value={pickupPincode ?? ''}
              onPincodeChange={(pin) => setValue('pickup.pincode', pin)}
              onCityState={(city, state) => {
                setValue('pickup.city', city);
                setValue('pickup.state', state);
              }}
              onServiceabilityChange={(ok) => setPickupServiceable(ok)}
              error={e.pickup?.pincode?.message}
              label="Pincode"
              placeholder="Pincode or city"
            />
          </div>
        </div>
      </div>

      {/* Recipient */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Recipient Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Name"
            placeholder="Recipient full name"
            error={e.recipient?.name?.message}
            {...register('recipient.name')}
          />
          <Input
            label="Phone"
            placeholder="10-digit mobile number"
            error={e.recipient?.phone?.message}
            {...register('recipient.phone')}
          />
        </div>
      </div>

      {/* Delivery Address */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Delivery Address</p>
        <div className="space-y-3">
          <Input
            label="Address Line 1"
            placeholder="Flat / Building / Street"
            error={e.recipient?.address?.line1?.message}
            {...register('recipient.address.line1')}
          />
          <Input
            label="Address Line 2 (optional)"
            placeholder="Landmark / Area"
            {...register('recipient.address.line2')}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="City"
              placeholder="Auto-filled from pincode"
              error={e.recipient?.address?.city?.message}
              {...register('recipient.address.city')}
            />
            <Input
              label="State"
              placeholder="Auto-filled from pincode"
              error={e.recipient?.address?.state?.message}
              {...register('recipient.address.state')}
            />
            <PincodeTypeahead
              deliveryTypeKey={orderType}
              isAdmin={isAdmin}
              context="delivery"
              paymentMode={paymentMode}
              value={deliveryPincode ?? ''}
              onPincodeChange={(pin) => setValue('recipient.address.pincode', pin)}
              onCityState={(city, state) => {
                setValue('recipient.address.city', city);
                setValue('recipient.address.state', state);
              }}
              onServiceabilityChange={(ok) => setDeliveryServiceable(ok)}
              error={e.recipient?.address?.pincode?.message}
              label="Delivery Pincode"
              placeholder="Pincode or city"
            />
          </div>
        </div>
      </div>

      {/* Package */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Package</p>
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Weight (grams)"
              type="number"
              placeholder="e.g. 500"
              error={e.package?.weightGrams?.message}
              {...register('package.weightGrams', { valueAsNumber: true })}
            />
            <Input
              label="No. of Boxes"
              type="number"
              placeholder="1"
              error={e.noOfBoxes?.message}
              {...register('noOfBoxes', { valueAsNumber: true })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Length (cm) *"
              type="number"
              placeholder="0"
              error={e.package?.dimensions?.length?.message}
              {...register('package.dimensions.length', { valueAsNumber: true })}
            />
            <Input
              label="Width (cm) *"
              type="number"
              placeholder="0"
              error={e.package?.dimensions?.width?.message}
              {...register('package.dimensions.width', { valueAsNumber: true })}
            />
            <Input
              label="Height (cm) *"
              type="number"
              placeholder="0"
              error={e.package?.dimensions?.height?.message}
              {...register('package.dimensions.height', { valueAsNumber: true })}
            />
          </div>
          <Input
            label="Product Description (optional)"
            placeholder="e.g. Electronics"
            {...register('package.description')}
          />
        </div>
      </div>

      {/* Shipment Type — hidden for B2B (forward only) */}
      {orderType !== 'b2b' && (
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">Shipment Type</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['forward', 'reverse'] as const).map((type) => {
              const selected = (shipmentType ?? 'forward') === type;
              return (
                <label
                  key={type}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    selected
                      ? 'border-brand bg-brand-light text-brand'
                      : 'border-gray-200 hover:border-gray-300 text-gray-600'
                  }`}
                >
                  <input type="radio" value={type} className="sr-only" {...register('shipmentType')} />
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selected ? 'border-brand' : 'border-gray-300'
                  }`}>
                    {selected && <span className="w-2 h-2 rounded-full bg-brand" />}
                  </span>
                  <div>
                    <p className="text-sm font-medium leading-none capitalize">{type}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {type === 'forward' ? 'Deliver to customer' : 'Return to origin'}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* QC Toggle — only for reverse shipments (non-B2B) */}
      {orderType !== 'b2b' && shipmentType === 'reverse' && (
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">Quality Check (QC)</p>
          <label className={`flex items-center gap-3 px-4 py-3 rounded-lg border-2 cursor-pointer transition-colors w-fit ${
            qcRequired ? 'border-brand bg-brand-light text-brand' : 'border-gray-200 hover:border-gray-300 text-gray-600'
          }`}>
            <input
              type="checkbox"
              className="sr-only"
              {...register('qcRequired')}
            />
            <span className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${
              qcRequired ? 'border-brand bg-brand' : 'border-gray-300'
            }`}>
              {qcRequired && <span className="text-white text-xs font-bold leading-none">✓</span>}
            </span>
            <div>
              <p className="text-sm font-medium leading-none">Enable QC check on return</p>
              <p className="text-xs text-gray-400 mt-0.5">Additional flat charge applies (₹60)</p>
            </div>
          </label>
        </div>
      )}

      {/* Optional / Advanced Fields */}
      <div>
        <button
          type="button"
          onClick={() => setShowOptional((v) => !v)}
          className="flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover transition-colors"
        >
          {showOptional ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          {showOptional ? 'Hide' : 'Show'} additional fields (SKU, product info, international)
        </button>

        {showOptional && (
          <div className="mt-4 space-y-4 pl-1 border-l-2 border-brand-light">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="SKU (optional)"
                placeholder="Product SKU / reference"
                {...register('sku')}
              />
              <Input
                label="Channel Name (optional)"
                placeholder="e.g. Shopify, Amazon"
                {...register('channelName')}
              />
            </div>

            <Input
              label="Product Description 2 (optional)"
              placeholder="Additional product details"
              {...register('package.description2')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="HSN Code (optional)"
                placeholder="e.g. 8517"
                {...register('hsnCode')}
              />
              <Input
                label="Product Category (optional)"
                placeholder="e.g. Electronics"
                {...register('productCategory')}
              />
              <Input
                label="Unit of Product (optional)"
                type="number"
                placeholder="Qty"
                {...register('unitOfProduct', { valueAsNumber: true })}
              />
            </div>

            {/* International */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CSB Type (international)</label>
              <select
                className="w-full sm:max-w-xs px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand bg-white"
                {...register('csbType')}
              >
                <option value="">Not applicable</option>
                <option value="CSB-4">CSB-4</option>
                <option value="CSB-5">CSB-5</option>
              </select>
            </div>

          </div>
        )}
      </div>

      {/* Freight Estimate Callout — admin only */}
      {isAdmin && (estimating || estimate) && (
        <div className="rounded-xl border border-brand/20 bg-brand-light p-4">
          <div className="flex items-center gap-2 mb-3">
            <Package size={15} className="text-brand" />
            <p className="text-sm font-semibold text-brand">Estimated Freight</p>
            {estimating && <Loader2 size={13} className="ml-auto animate-spin text-brand" />}
          </div>
          {estimate && (
            <>
              {estimate.rateCardName && (
                <p className="text-xs text-gray-500 mb-2">
                  Rate card: <span className="font-medium text-gray-700">{estimate.rateCardName}</span>
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs text-gray-700 mb-3">
                {estimate.originZone !== '-' && (
                  <>
                    <span className="text-gray-500">Route</span>
                    <span className="col-span-1 sm:col-span-2 font-medium">{estimate.originZone} → {estimate.destZone}</span>
                  </>
                )}
                {estimate.originZone === '-' && (
                  <>
                    <span className="text-gray-500">Dest zone</span>
                    <span className="col-span-1 sm:col-span-2 font-medium">Zone {estimate.destZone}</span>
                  </>
                )}
                <span className="text-gray-500">Dead weight</span>
                <span>{estimate.deadWeightKg} kg</span>
                <span>{estimate.volWeightKg > 0 && `Vol. ${estimate.volWeightKg} kg`}</span>
                {estimate.baseRate > 0 && (
                  <>
                    <span className="text-gray-500">Chargeable</span>
                    <span className="col-span-1 sm:col-span-2">{estimate.chargeableWeightKg} kg @ ₹{estimate.baseRate}/kg</span>
                  </>
                )}
                {estimate.baseRate === 0 && (
                  <>
                    <span className="text-gray-500">Chargeable</span>
                    <span className="col-span-1 sm:col-span-2">{estimate.chargeableWeightKg} Kg → {estimate.billedWeightKg} Kg slab</span>
                  </>
                )}
                {estimate.fuelSurcharge > 0 && (<><span className="text-gray-500">Fuel surcharge (14%)</span><span className="col-span-1 sm:col-span-2">₹{estimate.fuelSurcharge}</span></>)}
                {estimate.hpJkNeSurcharge > 0 && (<><span className="text-gray-500">HP/J&amp;K/NE surcharge</span><span className="col-span-1 sm:col-span-2">₹{estimate.hpJkNeSurcharge}</span></>)}
                {estimate.docketCharges > 0 && (<><span className="text-gray-500">Docket charges</span><span className="col-span-1 sm:col-span-2">₹{estimate.docketCharges}</span></>)}
                {estimate.fov > 0 && (<><span className="text-gray-500">FOV</span><span className="col-span-1 sm:col-span-2">₹{estimate.fov}</span></>)}
                {estimate.greenTax > 0 && (<><span className="text-gray-500">Green tax</span><span className="col-span-1 sm:col-span-2">₹{estimate.greenTax}</span></>)}
                {estimate.codCharge > 0 && (<><span className="text-gray-500">COD charge</span><span className="col-span-1 sm:col-span-2">₹{estimate.codCharge}</span></>)}
                {estimate.rvpCharge > 0 && (<><span className="text-gray-500">RVP charge</span><span className="col-span-1 sm:col-span-2">₹{estimate.rvpCharge}</span></>)}
                {estimate.qcCharge > 0 && (<><span className="text-gray-500">QC charge</span><span className="col-span-1 sm:col-span-2">₹{estimate.qcCharge}</span></>)}
                {estimate.gst > 0 && (
                  <>
                    <span className="text-gray-400 text-xs">Subtotal</span>
                    <span className="col-span-1 sm:col-span-2 text-gray-400 text-xs">₹{estimate.subtotalBeforeGst}</span>
                    <span className="text-gray-500">GST (18%)</span>
                    <span className="col-span-1 sm:col-span-2">₹{estimate.gst}</span>
                  </>
                )}
              </div>
              <div className="border-t border-brand/20 pt-2.5 flex items-center justify-between">
                <span className="text-sm text-gray-600">Total estimated freight</span>
                <span className="text-base font-bold text-brand">₹{estimate.total}</span>
              </div>
              {estimate.minFreightApplied && (
                <p className="mt-1.5 text-xs text-amber-600">Min. freight per docket applied.</p>
              )}
            </>
          )}
        </div>
      )}

    </div>
  );
}
