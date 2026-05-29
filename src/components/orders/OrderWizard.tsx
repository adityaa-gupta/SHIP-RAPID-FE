'use client';

import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, ArrowLeft, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DELIVERY_TYPES, DELIVERY_TYPE_LABELS } from '@/types/rateCard';
import type { DeliveryType } from '@/types/rateCard';
import { createOrderSchema, adminCreateOrderSchema } from '@/types/order';
import type { CreateOrderFormValues, AdminCreateOrderFormValues } from '@/types/order';
import { OrderFormFields } from './OrderFormFields';

interface ClientWizardProps {
  mode: 'client';
  onSubmit: (data: CreateOrderFormValues) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

interface AdminWizardProps {
  mode: 'admin';
  endClientId: string;
  onSubmit: (data: AdminCreateOrderFormValues) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

type Props = ClientWizardProps | AdminWizardProps;

export function OrderWizard(props: Props) {
  const { onCancel, isSubmitting } = props;

  const [step, setStep]                           = useState<1 | 2>(1);
  const [paymentMode, setPaymentMode]             = useState<'cod' | 'prepaid' | null>(null);
  const [orderType, setOrderType]                 = useState<DeliveryType | null>(null);
  const [deliveryServiceable, setDeliveryServiceable] = useState(false);

  const schema = props.mode === 'admin' ? adminCreateOrderSchema : createOrderSchema;

  const form = useForm({
    resolver: zodResolver(schema) as never,
    defaultValues: {
      ...(props.mode === 'admin' ? { endClientId: props.endClientId } : {}),
      paymentMode:  'prepaid' as const,
      orderAmount:  0,
      codAmount:    0,
      shipmentType: 'forward' as const,
      noOfBoxes:    1,
      pickup: { line1: '', line2: '', city: '', state: '', pincode: '', country: 'India' },
    },
  });

  const canContinue = paymentMode !== null && orderType !== null;

  function handleContinue() {
    if (!canContinue) return;
    form.setValue('paymentMode' as never, paymentMode as never);
    form.setValue('orderType'   as never, orderType   as never);
    setStep(2);
  }

  function handleBack() {
    setStep(1);
    setDeliveryServiceable(false);
  }

  const handleServiceabilityChange = useCallback((ok: boolean) => {
    setDeliveryServiceable(ok);
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleSubmit(data: any) {
    if (props.mode === 'admin') {
      props.onSubmit(data as AdminCreateOrderFormValues);
    } else {
      props.onSubmit(data as CreateOrderFormValues);
    }
  }

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-3">
          {step === 2 && (
            <button
              type="button"
              onClick={handleBack}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Back to Step 1"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">New Order</h2>
            {step === 2 && orderType && paymentMode && (
              <p className="text-xs text-gray-500 mt-0.5">
                {DELIVERY_TYPE_LABELS[orderType]} · {paymentMode === 'cod' ? 'Cash on Delivery' : 'Prepaid'}
              </p>
            )}
          </div>
        </div>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
          <X size={20} />
        </button>
      </div>

      {/* ── Step 1: Intent ── */}
      {step === 1 && (
        <>
          <div className="flex-1 px-6 py-5 space-y-6 overflow-y-auto">

            {/* Payment Mode */}
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-1">How will the customer pay?</p>
              <p className="text-xs text-gray-400 mb-3">Both selections are required to continue.</p>
              <div className="grid grid-cols-2 gap-3">
                {(['cod', 'prepaid'] as const).map((mode) => {
                  const sel = paymentMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`flex flex-col items-start gap-1.5 px-4 py-3.5 rounded-xl border-2 text-left transition-all ${
                        sel ? 'border-brand bg-brand-light' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          sel ? 'border-brand' : 'border-gray-300'
                        }`}>
                          {sel && <span className="w-1.5 h-1.5 rounded-full bg-brand" />}
                        </span>
                        <span className={`text-sm font-semibold ${sel ? 'text-brand' : 'text-gray-700'}`}>
                          {mode === 'cod' ? 'Cash on Delivery' : 'Prepaid'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 leading-snug">
                        {mode === 'cod' ? 'Collect payment at door' : 'Already paid online'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Delivery Type */}
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-3">Select delivery type</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DELIVERY_TYPES.map((dt) => {
                  const sel = orderType === dt;
                  return (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => setOrderType(dt)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border-2 transition-all text-left ${
                        sel
                          ? 'border-brand bg-brand-light text-brand'
                          : 'border-gray-200 hover:border-gray-300 text-gray-600'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        sel ? 'border-brand' : 'border-gray-300'
                      }`}>
                        {sel && <span className="w-1.5 h-1.5 rounded-full bg-brand" />}
                      </span>
                      <span className="text-xs font-medium">{DELIVERY_TYPE_LABELS[dt]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 flex gap-3 flex-shrink-0">
            <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!canContinue}
              onClick={handleContinue}
              className="flex-1 flex items-center justify-center gap-2"
            >
              Continue
              <ArrowRight size={15} />
            </Button>
          </div>
        </>
      )}

      {/* ── Step 2: Details ── */}
      {step === 2 && orderType && paymentMode && (
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="flex-1 px-6 py-5 overflow-y-auto">
            <OrderFormFields
              form={form as never}
              isAdmin={props.mode === 'admin'}
              orderType={orderType}
              paymentMode={paymentMode}
              onServiceabilityChange={handleServiceabilityChange}
            />
          </div>

          <div className="px-6 py-4 border-t border-gray-100 flex gap-3 flex-shrink-0">
            <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              disabled={!deliveryServiceable || isSubmitting}
              className="flex-1"
            >
              Place Order
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
