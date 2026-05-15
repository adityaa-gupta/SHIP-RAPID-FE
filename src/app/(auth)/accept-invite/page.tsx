'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { acceptInvite } from '@/services/clientService';
import { useAuthStore } from '@/store/authStore';
import { acceptInviteSchema, type AcceptInviteFormValues } from '@/types/client';
import { ROUTES } from '@/constants/routes';
import { AuthCard } from '@/components/auth/AuthCard';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import type { User } from '@/types/auth';

export default function AcceptInvitePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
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
      toast.success('Password set! Welcome to Shiplane.');
      router.push(ROUTES.CLIENT_DASHBOARD);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (!token) {
    return (
      <AuthCard title="Invalid Link" subtitle="This invite link is missing or malformed.">
        <p className="text-sm text-center text-gray-500">
          Please contact your administrator for a new invite.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Set your password"
      subtitle="Create a password to activate your Shiplane account"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Min 8 chars, uppercase, number, special"
          error={errors.password?.message}
          endIcon={
            <button type="button" onClick={() => setShowPassword((v) => !v)} tabIndex={-1}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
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
            <button type="button" onClick={() => setShowConfirm((v) => !v)} tabIndex={-1}>
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Activate Account
        </Button>
      </form>
    </AuthCard>
  );
}
