import { useEffect, useRef, useState } from 'react';
import type { UseFormReturn, FieldValues, Path, PathValue } from 'react-hook-form';
import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';

interface PincodeResult {
  pincode: string;
  city:    string;
  district: string;
  state:   string;
}

async function fetchPincode(pincode: string): Promise<{ city: string; district: string; state: string } | null> {
  try {
    const res = await apiClient.get<{ success: boolean; data: PincodeResult }>(
      API_ENDPOINTS.PINCODES.LOOKUP(pincode),
    );
    if (res.data.success && res.data.data) {
      return { city: res.data.data.city, district: res.data.data.district, state: res.data.data.state };
    }
    return null;
  } catch {
    return null;
  }
}

export function usePincodeAutofill<T extends FieldValues>(
  form:         UseFormReturn<T>,
  pincodeField: Path<T>,
  cityField:    Path<T>,
  stateField:   Path<T>,
) {
  const [loading, setLoading]   = useState(false);
  const [notFound, setNotFound] = useState(false);
  const lastLookedUp = useRef('');

  const pincode = form.watch(pincodeField) as string;

  useEffect(() => {
    if (!pincode || !/^\d{6}$/.test(pincode)) {
      setNotFound(false);
      return;
    }
    if (pincode === lastLookedUp.current) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      setNotFound(false);
      lastLookedUp.current = pincode;

      const result = await fetchPincode(pincode);
      if (result) {
        // Use district as city — it's the proper city/district name (e.g. "New Delhi")
        // result.city is the post office name which is too granular
        form.setValue(cityField,  (result.district || result.city) as PathValue<T, Path<T>>, { shouldValidate: true });
        form.setValue(stateField, result.state as PathValue<T, Path<T>>, { shouldValidate: true });
      } else {
        setNotFound(true);
      }
      setLoading(false);
    }, 450);

    return () => clearTimeout(timer);
  }, [pincode]); // eslint-disable-line react-hooks/exhaustive-deps

  return { loading, notFound };
}
