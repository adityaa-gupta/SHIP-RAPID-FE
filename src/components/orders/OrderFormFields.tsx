'use client';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import { useEffect } from 'react';
import { type UseFormReturn, type FieldValues } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { usePincodeAutofill } from '@/hooks/usePincodeAutofill';

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: UseFormReturn<FieldValues, any, any>;
}

export function OrderFormFields({ form }: Props) {
  const { register, watch, setValue, formState: { errors } } = form;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const e = errors as any;

  const paymentMode = watch('paymentMode') as 'cod' | 'prepaid' | undefined;

  const { loading: pincodeLoading, notFound: pincodeNotFound } = usePincodeAutofill(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    form as any,
    'recipient.address.pincode',
    'recipient.address.city',
    'recipient.address.state',
  );

  // Auto-zero codAmount when switching to prepaid
  useEffect(() => {
    if (paymentMode === 'prepaid') {
      setValue('codAmount', 0);
    }
  }, [paymentMode, setValue]);

  return (
    <div className="space-y-5">
      {/* Payment Mode */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Payment Type</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['cod', 'prepaid'] as const).map((mode) => {
            const selected = paymentMode === mode;
            return (
              <label
                key={mode}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg border-2 cursor-pointer transition-colors ${
                  selected
                    ? 'border-brand bg-orange-50 text-brand'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <input
                  type="radio"
                  value={mode}
                  className="sr-only"
                  {...register('paymentMode')}
                />
                <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  selected ? 'border-brand' : 'border-gray-300'
                }`}>
                  {selected && <span className="w-2 h-2 rounded-full bg-brand" />}
                </span>
                <div>
                  <p className="text-sm font-medium leading-none">
                    {mode === 'cod' ? 'Cash on Delivery' : 'Prepaid'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {mode === 'cod' ? 'Collect at delivery' : 'Already paid'}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
        {e.paymentMode && (
          <p className="mt-1 text-xs text-red-500">{e.paymentMode.message}</p>
        )}
      </div>

      {/* Order Amount + COD Amount */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Order Amount (₹)"
          type="number"
          placeholder="Invoice / declared value"
          error={e.orderAmount?.message}
          {...register('orderAmount', { valueAsNumber: true })}
        />
        {paymentMode === 'cod' && (
          <Input
            label="COD Amount (₹)"
            type="number"
            placeholder="Amount to collect"
            error={e.codAmount?.message}
            {...register('codAmount', { valueAsNumber: true })}
          />
        )}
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

      {/* Address */}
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
            <Input
              label="Pincode"
              placeholder="6-digit"
              maxLength={6}
              error={pincodeNotFound ? 'Pincode not found' : e.recipient?.address?.pincode?.message}
              endIcon={pincodeLoading ? <Loader2 size={14} className="animate-spin" /> : undefined}
              {...register('recipient.address.pincode')}
            />
          </div>
        </div>
      </div>

      {/* Package */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Package</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Weight (grams)"
            type="number"
            placeholder="e.g. 500"
            error={e.package?.weightGrams?.message}
            {...register('package.weightGrams', { valueAsNumber: true })}
          />
          <Input
            label="Package Description (optional)"
            placeholder="e.g. Electronics"
            {...register('package.description')}
          />
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
        <textarea
          placeholder="Any special instructions..."
          rows={2}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand resize-none"
          {...register('notes')}
        />
      </div>
    </div>
  );
}
