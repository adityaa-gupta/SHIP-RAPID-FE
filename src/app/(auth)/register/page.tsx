'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';
import { registerSchema, type RegisterFormValues } from '@/types/auth';
import { authService } from '@/services/authService';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { AuthCard } from '@/components/auth/AuthCard';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      await authService.register(data);
      toast.success('Account created! Please sign in.');
      router.push(ROUTES.LOGIN);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  return (
    <AuthCard title="Create your account" subtitle="Start shipping with Shiplane">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Input
          label="Email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="flex flex-col gap-1.5">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.password?.message}
            endIcon={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="hover:text-gray-600 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            {...register('password')}
          />
          <p className="text-xs text-gray-400">
            Min. 8 characters · uppercase · lowercase · number · special character
          </p>
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full mt-1">
          Create account
        </Button>

        <p className="text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link href={ROUTES.LOGIN} className="font-medium text-brand hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
