'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { authService } from '@/services/authService';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { AuthCard } from '@/components/auth/AuthCard';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const schema = z.object({
  email: z.string().email('Invalid email address'),
});
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await authService.forgotPassword(data.email);
      setSent(true);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  if (sent) {
    return (
      <AuthCard title="Check your inbox" subtitle="We sent a reset link to your email address.">
        <p className="text-sm text-gray-500 text-center">
          Didn&apos;t get it? Check your spam folder or{' '}
          <button
            className="text-brand hover:underline font-medium"
            onClick={() => setSent(false)}
          >
            try again
          </button>
          .
        </p>
        <Link
          href={ROUTES.LOGIN}
          className="block text-center text-sm text-brand hover:underline mt-4"
        >
          Back to login
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset link."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Input
          label="Email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <Button type="submit" loading={isSubmitting} className="w-full">
          Send reset link
        </Button>

        <p className="text-center text-sm text-gray-500">
          Remembered it?{' '}
          <Link href={ROUTES.LOGIN} className="font-medium text-brand hover:underline">
            Back to login
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
