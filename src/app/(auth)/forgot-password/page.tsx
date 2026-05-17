'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { Mail, ShieldCheck, Clock, ArrowLeft } from 'lucide-react';
import { authService } from '@/services/authService';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const schema = z.object({
  email: z.string().email('Invalid email address'),
});
type FormValues = z.infer<typeof schema>;

const TIPS = [
  { icon: Mail,        text: 'Check your inbox and spam folder' },
  { icon: Clock,       text: 'Reset links expire in 30 minutes' },
  { icon: ShieldCheck, text: 'Links are single-use for your security' },
];

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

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
      setSubmittedEmail(data.email);
      setSent(true);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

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

  return (
    <AuthSplitLayout
      heading="Recover your account"
      subText="Enter your registered email and we'll send you a secure link to reset your password."
      leftExtra={leftTips}
    >
      {sent ? (
        /* ── Success state ── */
        <div className="text-center">
          <div className="h-14 w-14 rounded-full bg-green-50 border border-green-100 flex items-center justify-center mx-auto mb-5">
            <Mail size={24} className="text-green-500" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Check your inbox</h1>
          <p className="text-gray-400 text-sm mb-1">We sent a reset link to</p>
          <p className="text-gray-700 font-medium text-sm mb-8">{submittedEmail}</p>
          <p className="text-xs text-gray-400 mb-6">
            Didn&apos;t receive it? Check your spam folder or{' '}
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
            className="flex items-center justify-center gap-1.5 text-sm text-brand hover:underline font-medium"
          >
            <ArrowLeft size={14} /> Back to login
          </Link>
        </div>
      ) : (
        /* ── Request form ── */
        <>
          <h1 className="text-3xl font-semibold text-gray-900 mb-1.5">Forgot your password?</h1>
          <p className="text-gray-400 mb-9">We&apos;ll send a reset link to your email.</p>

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
        </>
      )}
    </AuthSplitLayout>
  );
}
