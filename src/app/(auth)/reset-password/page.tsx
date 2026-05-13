'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { authService } from '@/services/authService';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { AuthCard } from '@/components/auth/AuthCard';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const schema = z
  .object({
    newPassword: z.string().regex(passwordRegex, {
      message:
        'Password must be at least 8 characters and include an uppercase letter, lowercase letter, number, and special character',
    }),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
type FormValues = z.infer<typeof schema>;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  if (!token) {
    return (
      <AuthCard title="Invalid link" subtitle="This reset link is missing or malformed.">
        <Link
          href={ROUTES.FORGOT_PASSWORD}
          className="block text-center text-sm text-brand hover:underline"
        >
          Request a new reset link
        </Link>
      </AuthCard>
    );
  }

  const onSubmit = async (data: FormValues) => {
    try {
      await authService.resetPassword(token, data.newPassword);
      toast.success('Password updated! Please log in with your new password.');
      router.push(ROUTES.LOGIN);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  return (
    <AuthCard title="Set a new password" subtitle="Choose a strong password for your account.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Input
          label="New password"
          type={showNew ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          endIcon={
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? 'Hide password' : 'Show password'}
              className="hover:text-gray-600 transition-colors"
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          {...register('newPassword')}
        />

        <Input
          label="Confirm password"
          type={showConfirm ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          endIcon={
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
              className="hover:text-gray-600 transition-colors"
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          {...register('confirmPassword')}
        />

        <Button type="submit" loading={isSubmitting} className="w-full">
          Update password
        </Button>

        <p className="text-center text-sm text-gray-500">
          <Link href={ROUTES.LOGIN} className="font-medium text-brand hover:underline">
            Back to login
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
