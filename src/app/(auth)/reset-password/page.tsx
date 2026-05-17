'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { Eye, EyeOff, ShieldCheck, Lock, KeyRound } from 'lucide-react';
import { authService } from '@/services/authService';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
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

const TIPS = [
  { icon: Lock,        text: 'At least 8 characters long' },
  { icon: ShieldCheck, text: 'Mix uppercase, lowercase, numbers & symbols' },
  { icon: KeyRound,    text: 'Avoid reusing old passwords' },
];

const leftTips = (
  <ul className="mt-8 space-y-4">
    {TIPS.map(({ icon: Icon, text }) => (
      <li key={text} className="flex items-center gap-3.5">
        <div className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <Icon size={13} className="text-white" />
        </div>
        <span className="text-white/80 text-sm">{text}</span>
      </li>
    ))}
  </ul>
);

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

  const onSubmit = async (data: FormValues) => {
    try {
      await authService.resetPassword(token, data.newPassword);
      toast.success('Password updated! Please log in with your new password.');
      router.push(ROUTES.LOGIN);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  if (!token) {
    return (
      <AuthSplitLayout
        heading="Create a new password"
        subText="Choose a strong password to keep your ShipRapid account secure."
        leftExtra={leftTips}
      >
        <div className="text-center">
          <div className="h-14 w-14 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mx-auto mb-5">
            <KeyRound size={24} className="text-red-400" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Invalid reset link</h1>
          <p className="text-gray-400 text-sm mb-8">
            This link is missing or malformed. Please request a new one.
          </p>
          <Link href={ROUTES.FORGOT_PASSWORD} className="text-sm font-medium text-brand hover:underline">
            Request a new reset link
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      heading="Create a new password"
      subText="Choose a strong password to keep your ShipRapid account secure."
      leftExtra={leftTips}
    >
      <h1 className="text-3xl font-semibold text-gray-900 mb-1.5">Set new password</h1>
      <p className="text-gray-400 mb-9">Choose a strong password for your account.</p>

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
    </AuthSplitLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
