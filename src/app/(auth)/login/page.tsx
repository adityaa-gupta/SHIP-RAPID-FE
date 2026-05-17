'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, CheckCircle2, Package, MapPin, BarChart3 } from 'lucide-react';
import { loginSchema, type LoginFormValues } from '@/types/auth';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { extractApiError } from '@/utils/apiError';
import { Logo } from '@/components/shared/Logo';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const FEATURES = [
  { icon: Package, text: 'Multi-carrier order routing in one click' },
  { icon: MapPin,  text: 'Real-time shipment tracking across all partners' },
  { icon: BarChart3, text: 'Bulk uploads, COD management, and analytics' },
];

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [showPassword, setShowPassword] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Trigger entrance animation after first paint
    const id = requestAnimationFrame(() => setVisible(true));
    if (sessionStorage.getItem('session_expired')) {
      sessionStorage.removeItem('session_expired');
      toast.error('Session expired. Please sign in again.');
    }
    return () => cancelAnimationFrame(id);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      const { user, accessToken } = await authService.login(data);
      setAuth(user, accessToken);
      router.push(user.role === 'admin' ? ROUTES.ADMIN_DASHBOARD : ROUTES.CLIENT_DASHBOARD);
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  return (
    <div
      className="w-full max-w-5xl overflow-hidden rounded-2xl shadow-2xl flex"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(18px)',
        transition: 'opacity 0.45s ease, transform 0.45s ease',
      }}
    >
      {/* ── Brand panel (desktop only) ── */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] bg-brand p-10 relative overflow-hidden">
        {/* Decorative background circles */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute bottom-0 -left-16 w-80 h-80 rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute top-1/2 -right-8 w-36 h-36 rounded-full bg-white/5 pointer-events-none" />

        {/* Logo */}
        <div
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(10px)',
            transition: 'opacity 0.5s ease 0.1s, transform 0.5s ease 0.1s',
          }}
        >
          <Logo size="lg" variant="light" />
        </div>

        {/* Hero text + features */}
        <div
          className="relative z-10"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(14px)',
            transition: 'opacity 0.5s ease 0.2s, transform 0.5s ease 0.2s',
          }}
        >
          <h2 className="text-3xl font-bold text-white leading-tight mb-3">
            The smarter way<br />to ship
          </h2>
          <p className="text-white/65 text-sm leading-relaxed mb-8">
            Route, track, and manage all your shipments across multiple courier partners — all from one dashboard.
          </p>

          <ul className="space-y-3.5">
            {FEATURES.map(({ text }, i) => (
              <li
                key={text}
                className="flex items-center gap-3"
                style={{
                  opacity: visible ? 1 : 0,
                  transform: visible ? 'translateX(0)' : 'translateX(-8px)',
                  transition: `opacity 0.4s ease ${0.3 + i * 0.08}s, transform 0.4s ease ${0.3 + i * 0.08}s`,
                }}
              >
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={13} className="text-white" />
                </div>
                <span className="text-white/85 text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-white/35 text-xs relative z-10">© 2026 ShipRapid · Logistics OS</p>
      </div>

      {/* ── Form panel ── */}
      <div className="flex-1 bg-white flex flex-col justify-center px-8 sm:px-12 py-12">
        {/* Mobile-only logo */}
        <div
          className="flex justify-center mb-8 lg:hidden"
          style={{
            opacity: visible ? 1 : 0,
            transition: 'opacity 0.4s ease 0.1s',
          }}
        >
          <Logo size="lg" />
        </div>

        <div
          className="w-full max-w-sm mx-auto"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(12px)',
            transition: 'opacity 0.45s ease 0.15s, transform 0.45s ease 0.15s',
          }}
        >
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Welcome back</h1>
          <p className="text-sm text-gray-500 mb-8">Sign in to your ShipRapid account</p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            <Input
              label="Email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="current-password"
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

            <div className="flex justify-end -mt-2">
              <Link href={ROUTES.FORGOT_PASSWORD} className="text-sm text-brand hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign in
            </Button>

            <p className="text-center text-sm text-gray-500">
              Don&apos;t have an account?{' '}
              <Link href={ROUTES.REGISTER} className="font-medium text-brand hover:underline">
                Create account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
