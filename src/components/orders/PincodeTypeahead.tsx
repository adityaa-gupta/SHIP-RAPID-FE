'use client';

import { useRef, useState, useEffect } from 'react';
import { Loader2, CheckCircle2, XCircle, Mail } from 'lucide-react';
import { searchServiceablePincodes, type ServiceablePincode } from '@/services/orderService';
import { SUPPORT_EMAIL } from '@/constants/support';

interface Props {
  deliveryTypeKey: string;
  isAdmin?: boolean;
  context?: 'pickup' | 'delivery';
  paymentMode?: 'prepaid' | 'cod';
  value: string;
  onPincodeChange: (pincode: string) => void;
  onCityState: (city: string, state: string) => void;
  onServiceabilityChange: (serviceable: boolean) => void;
  error?: string;
  label?: string;
  placeholder?: string;
}

export function PincodeTypeahead({
  deliveryTypeKey,
  isAdmin = false,
  context,
  paymentMode,
  value,
  onPincodeChange,
  onCityState,
  onServiceabilityChange,
  error,
  label = 'Delivery Pincode',
  placeholder = 'Search pincode or city',
}: Props) {
  const [inputVal, setInputVal]         = useState(value);
  const [options, setOptions]           = useState<ServiceablePincode[]>([]);
  const [loading, setLoading]           = useState(false);
  const [open, setOpen]                 = useState(false);
  const [selected, setSelected]         = useState<ServiceablePincode | null>(null);
  const [notServiceable, setNotServiceable]     = useState(false);
  const [paymentBlocked, setPaymentBlocked]     = useState(false);
  const debounceRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Sync if value is cleared externally
  useEffect(() => {
    if (!value) {
      setInputVal('');
      setSelected(null);
      setNotServiceable(false);
      setPaymentBlocked(false);
      setOptions([]);
    }
  }, [value]);

  // Search when user types
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!inputVal || inputVal.length < 2) {
      setOptions([]);
      setOpen(false);
      if (inputVal.length === 0) {
        setNotServiceable(false);
        setPaymentBlocked(false);
        onServiceabilityChange(false);
      }
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        // First search with context filter to get serviceable results
        const results = await searchServiceablePincodes(deliveryTypeKey, inputVal, isAdmin, context, paymentMode);
        setOptions(results);
        setOpen(results.length > 0);

        if (inputVal.length === 6 && /^\d{6}$/.test(inputVal)) {
          const exact = results.find(r => r.pincode === inputVal);
          if (exact) {
            setSelected(exact);
            setNotServiceable(false);
            setPaymentBlocked(false);
            onCityState(exact.city, exact.state);
            onServiceabilityChange(true);
            setOpen(false);
          } else {
            // Check if pincode exists but is blocked by payment mode (not by serviceability)
            if (paymentMode) {
              const withoutPaymentFilter = await searchServiceablePincodes(deliveryTypeKey, inputVal, isAdmin, context);
              const existsWithoutPayment = withoutPaymentFilter.find(r => r.pincode === inputVal);
              if (existsWithoutPayment) {
                setSelected(null);
                setPaymentBlocked(true);
                setNotServiceable(false);
                onServiceabilityChange(false);
                setOpen(false);
                return;
              }
            }
            setSelected(null);
            setNotServiceable(true);
            setPaymentBlocked(false);
            onServiceabilityChange(false);
          }
        } else {
          if (!selected) {
            setNotServiceable(false);
            setPaymentBlocked(false);
            onServiceabilityChange(false);
          }
        }
      } catch {
        setOptions([]);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputVal, deliveryTypeKey, isAdmin, context, paymentMode]);

  function handleSelect(opt: ServiceablePincode) {
    setInputVal(opt.pincode);
    setSelected(opt);
    setNotServiceable(false);
    setOpen(false);
    onPincodeChange(opt.pincode);
    onCityState(opt.city, opt.state);
    onServiceabilityChange(true);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    setInputVal(raw);
    setSelected(null);
    setNotServiceable(false);
    setPaymentBlocked(false);
    onPincodeChange(raw);
    onServiceabilityChange(false);
  }

  const showCheck = !loading && selected !== null;
  const showX     = !loading && (notServiceable || paymentBlocked) && !selected;

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      )}
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          value={inputVal}
          onChange={handleInputChange}
          onFocus={() => { if (options.length > 0 && !selected) setOpen(true); }}
          placeholder={placeholder}
          className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 pr-8 transition-colors ${
            error
              ? 'border-red-400 focus:ring-red-300'
              : showX
              ? 'border-red-300 focus:ring-red-200'
              : showCheck
              ? 'border-green-400 focus:ring-green-200'
              : 'border-gray-300 focus:ring-brand'
          }`}
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
          {loading  && <Loader2      size={14} className="animate-spin text-gray-400" />}
          {showCheck && <CheckCircle2 size={14} className="text-green-500" />}
          {showX     && <XCircle      size={14} className="text-red-400" />}
        </div>
      </div>

      {/* Dropdown */}
      {open && options.length > 0 && (
        <div className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto">
          {options.map((opt) => (
            <button
              key={opt.pincode}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(opt)}
              className="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-b-0"
            >
              <span className="font-medium text-gray-900">{opt.pincode}</span>
              <span className="text-gray-500 ml-2">— {opt.city}, {opt.state}</span>
            </button>
          ))}
        </div>
      )}

      {/* Sub-messages */}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      {!error && showX && paymentBlocked && (
        <div className="mt-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-700">
          <p className="font-medium">{paymentMode === 'prepaid' ? 'Prepaid' : 'COD'} not available at this pincode.</p>
          <p className="mt-0.5 flex items-center gap-1 text-red-600">
            <Mail size={11} />
            Need help? Contact us at <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-medium">{SUPPORT_EMAIL}</a>
          </p>
        </div>
      )}
      {!error && showX && notServiceable && (
        <div className="mt-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-700">
          <p className="font-medium">
            {context === 'pickup'
              ? 'Pickup not available at this pincode.'
              : context === 'delivery'
              ? 'Delivery not available at this pincode.'
              : `We don’t service this pincode for ${deliveryTypeKey.toUpperCase()}.`}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-red-600">
            <Mail size={11} />
            Need help? Contact us at <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-medium">{SUPPORT_EMAIL}</a>
          </p>
        </div>
      )}
      {!error && showCheck && selected && (
        <p className="mt-1 text-xs text-green-600">{selected.city}, {selected.state}</p>
      )}
    </div>
  );
}
