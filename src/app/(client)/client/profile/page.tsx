'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { User } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/authService';
import { extractApiError } from '@/utils/apiError';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

// Common country codes
const COUNTRY_CODES = [
  { code: '+91', label: '🇮🇳 +91' },
  { code: '+1',  label: '🇺🇸 +1' },
  { code: '+44', label: '🇬🇧 +44' },
  { code: '+61', label: '🇦🇺 +61' },
  { code: '+971', label: '🇦🇪 +971' },
  { code: '+65', label: '🇸🇬 +65' },
  { code: '+60', label: '🇲🇾 +60' },
  { code: '+49', label: '🇩🇪 +49' },
  { code: '+33', label: '🇫🇷 +33' },
  { code: '+86', label: '🇨🇳 +86' },
];

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  countryCode: z.string().min(1),
  mobileNumber: z
    .string()
    .regex(/^\d{6,14}$/, 'Enter a valid mobile number (digits only)')
    .or(z.literal('')),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

// Parse a stored mobile like "+91 9876543210" into { countryCode, mobileNumber }
function parseMobile(mobile: string | null): { countryCode: string; mobileNumber: string } {
  if (!mobile) return { countryCode: '+91', mobileNumber: '' };
  const match = mobile.match(/^(\+\d{1,4})\s?(.*)$/);
  if (match) return { countryCode: match[1], mobileNumber: match[2] };
  return { countryCode: '+91', mobileNumber: mobile };
}

export default function ClientProfilePage() {
  const { user, setAuth } = useAuthStore();
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', countryCode: '+91', mobileNumber: '' },
  });

  useEffect(() => {
    if (user) {
      const { countryCode, mobileNumber } = parseMobile(user.mobile);
      reset({ name: user.name ?? '', countryCode, mobileNumber });
    }
  }, [user, reset]);

  const onSubmit = async (data: ProfileFormValues) => {
    try {
      const mobile = data.mobileNumber
        ? `${data.countryCode} ${data.mobileNumber}`
        : undefined;

      const payload = await authService.updateMe({
        name: data.name || undefined,
        mobile,
      });
      setAuth(payload.user, useAuthStore.getState().accessToken!);
      const parsed = parseMobile(payload.user.mobile);
      reset({ name: payload.user.name ?? '', ...parsed });
      setSaved(true);
      toast.success('Profile updated');
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  if (!user) return null;

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your name and contact number.</p>
      </div>

      {/* Avatar */}
      <div className="flex items-center gap-4 mb-6 p-4 bg-white rounded-xl border border-gray-100">
        <div className="h-14 w-14 rounded-full bg-brand-light flex items-center justify-center text-brand text-xl font-semibold uppercase shrink-0">
          {user.name ? user.name[0] : <User size={22} />}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate">{user.name ?? 'No name set'}</p>
          <p className="text-sm text-gray-500 truncate">{user.email}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl border border-gray-100 p-4 sm:p-6 flex flex-col gap-5">
        {/* Email — read-only */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
          <div className="flex items-center h-10 px-3 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500 select-none truncate">
            {user.email}
          </div>
          <p className="mt-1 text-xs text-gray-400">Email cannot be changed.</p>
        </div>

        <Input
          label="Full Name"
          placeholder="Your full name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />

        {/* Mobile with country code */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Mobile Number</label>
          <div className="flex gap-2">
            <select
              {...register('countryCode')}
              className="h-10 px-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand shrink-0 bg-white"
            >
              {COUNTRY_CODES.map(({ code, label }) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
            <input
              {...register('mobileNumber')}
              type="tel"
              inputMode="numeric"
              placeholder="Mobile number"
              autoComplete="tel-national"
              className="flex-1 h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand min-w-0"
            />
          </div>
          {errors.mobileNumber && (
            <p className="mt-1 text-xs text-red-500">{errors.mobileNumber.message}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty || isSubmitting}>
            {saved ? 'Saved' : 'Save changes'}
          </Button>
          {isDirty && (
            <button
              type="button"
              onClick={() => {
                const parsed = parseMobile(user.mobile);
                reset({ name: user.name ?? '', ...parsed });
              }}
              className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
