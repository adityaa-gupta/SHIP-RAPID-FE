import { useEffect, useRef, useState } from 'react';
import type { UseFormReturn, FieldValues, Path, PathValue } from 'react-hook-form';

interface PostOffice {
  District: string;
  Block:    string;
  Division: string;
  State:    string;
}

interface ApiResponse {
  Status:     string;
  PostOffice: PostOffice[] | null;
}

async function fetchPincode(pincode: string): Promise<{ city: string; state: string } | null> {
  const res  = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
  const data = (await res.json()) as ApiResponse[];

  if (!Array.isArray(data) || data[0]?.Status !== 'Success') return null;

  const po = data[0].PostOffice?.[0];
  if (!po) return null;

  return {
    city:  po.District || po.Block || po.Division,
    state: po.State,
  };
}

export function usePincodeAutofill<T extends FieldValues>(
  form:         UseFormReturn<T>,
  pincodeField: Path<T>,
  cityField:    Path<T>,
  stateField:   Path<T>,
) {
  const [loading, setLoading] = useState(false);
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

      try {
        const result = await fetchPincode(pincode);
        if (result) {
          form.setValue(cityField,  result.city  as PathValue<T, Path<T>>, { shouldValidate: true });
          form.setValue(stateField, result.state as PathValue<T, Path<T>>, { shouldValidate: true });
        } else {
          setNotFound(true);
        }
      } catch {
        // Silently fail — user can still type manually
      } finally {
        setLoading(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [pincode]); // eslint-disable-line react-hooks/exhaustive-deps

  return { loading, notFound };
}
