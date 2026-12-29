'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { acceptInvite } from '@/services/clientService';
import { useAuthStore } from '@/store/authStore';
import { acceptInviteSchema, type AcceptInviteFormValues } from '@/types/client';
import { homePath } from '@/lib/permissions';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import type { User } from '@/types/auth';

const STEPS = [
  { n: '1', label: 'Set your password', sub: 'Activate your account right here' },
  { n: '2', label: 'Complete KYC', sub: 'Submit verification documents' },
  { n: '3', label: 'Start shipping', sub: 'Create and manage shipment orders' },
];

const leftSteps = (
  <ol className="mt-8 space-y-5">
    {STEPS.map(({ n, label, sub }) => (
      <li key={n} className="flex items-start gap-4">
        <div className="h-8 w-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-gold text-sm font-bold">{n}</span>
        </div>
        <div>
          <p className="text-white/90 text-sm font-semibold leading-tight">{label}</p>
          <p className="text-white/50 text-xs mt-0.5">{sub}</p>
        </div>
      </li>
    ))}
  </ol>
);

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  // Team invites skip the client onboarding steps (KYC etc.)
  const isTeam = searchParams.get('team') === '1';
  const leftExtra = isTeam ? undefined : leftSteps;
  const setAuth = useAuthStore((s) => s.setAuth);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteFormValues>({
    resolver: zodResolver(acceptInviteSchema),
  });

  useEffect(() => {
    if (!token) {
      toast.error('Invalid invite link. Please contact your administrator.');
    }
  }, [token]);

  const onSubmit = async (values: AcceptInviteFormValues) => {
    if (!token) return;
    try {
      const { user, accessToken } = await acceptInvite(token, values.password);
      setAuth(user as User, accessToken);
      toast.success('Password set! Welcome to ShipRapid.');
      router.push(homePath(user as User));
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (!token) {
    return (
      <AuthSplitLayout
        heading="Welcome to ShipRapid"
        subText={isTeam ? 'Set your password to join the team.' : 'Set your password to activate your account and start managing shipments.'}
        leftExtra={leftExtra}
      >
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Invalid invite link</h1>
          <p className="text-gray-400 text-sm">
            This link is missing or has expired. Please contact your administrator for a new invite.
          </p>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      heading="Welcome to ShipRapid"
      subText={isTeam ? 'Set your password to join the team.' : 'Set your password to activate your account and start managing shipments.'}
      leftExtra={leftExtra}
    >
      <h1 className="text-3xl font-semibold text-gray-900 mb-1.5">Set your password</h1>
      <p className="text-gray-400 mb-9">Create a password to activate your ShipRapid account.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Min 8 chars · uppercase · number · symbol"
          error={errors.password?.message}
          endIcon={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="hover:text-gray-600 transition-colors"
            >
              {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
          }
          {...register('password')}
        />

        <Input
          label="Confirm Password"
          type={showConfirm ? 'text' : 'password'}
          placeholder="Repeat your password"
          error={errors.confirmPassword?.message}
          endIcon={
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
              className="hover:text-gray-600 transition-colors"
            >
              {showConfirm ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
          }
          {...register('confirmPassword')}
        />

        <Button type="submit" loading={isSubmitting} className="w-full">
          Activate Account
        </Button>
      </form>
    </AuthSplitLayout>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense>
      <AcceptInviteForm />
    </Suspense>
  );
}
