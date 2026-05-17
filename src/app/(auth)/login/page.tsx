"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  CheckCircle2,
  Package,
  MapPin,
  BarChart3,
} from "lucide-react";
import { loginSchema, type LoginFormValues } from "@/types/auth";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { ROUTES } from "@/constants/routes";
import { extractApiError } from "@/utils/apiError";
import { Logo } from "@/components/shared/Logo";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const FEATURES = [
  { icon: Package, text: "Multi-carrier order routing in one click" },
  { icon: MapPin, text: "Real-time shipment tracking across all partners" },
  { icon: BarChart3, text: "Bulk uploads, COD management, and analytics" },
];

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [showPassword, setShowPassword] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    if (sessionStorage.getItem("session_expired")) {
      sessionStorage.removeItem("session_expired");
      toast.error("Session expired. Please sign in again.");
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
      router.push(
        user.role === "admin"
          ? ROUTES.ADMIN_DASHBOARD
          : ROUTES.CLIENT_DASHBOARD,
      );
    } catch (error) {
      toast.error(extractApiError(error));
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* ── Left brand panel (desktop) ── */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] bg-brand px-14 py-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute -bottom-28 -left-20 w-[28rem] h-[28rem] rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute top-1/2 -right-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />

        {/* Logo */}
        <div
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.5s ease 0.05s, transform 0.5s ease 0.05s",
          }}
        >
          <Logo size="lg" variant="light" />
        </div>

        {/* Hero + features */}
        <div className="relative z-10">
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(16px)",
              transition: "opacity 0.5s ease 0.15s, transform 0.5s ease 0.15s",
            }}
          >
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              The smarter way
              <br />
              to ship
            </h2>
            <p className="text-white/60 text-base leading-relaxed mb-10">
              Route, track, and manage all your shipments across multiple
              courier partners — from one unified dashboard.
            </p>
          </div>

          <ul className="space-y-4">
            {FEATURES.map(({ text }, i) => (
              <li
                key={text}
                className="flex items-center gap-3.5"
                style={{
                  opacity: visible ? 1 : 0,
                  transform: visible ? "translateX(0)" : "translateX(-10px)",
                  transition: `opacity 0.4s ease ${0.25 + i * 0.09}s, transform 0.4s ease ${0.25 + i * 0.09}s`,
                }}
              >
                <div className="h-7 w-7 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={14} className="text-gold" />
                </div>
                <span className="text-white/85 text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p
          className="text-white/30 text-xs relative z-10"
          style={{
            opacity: visible ? 1 : 0,
            transition: "opacity 0.5s ease 0.5s",
          }}
        >
          © 2026 ShipRapid ·
        </p>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 bg-white flex flex-col items-center justify-center px-6 sm:px-12 py-12">
        {/* Mobile logo */}
        <div
          className="mb-10 lg:hidden"
          style={{
            opacity: visible ? 1 : 0,
            transition: "opacity 0.4s ease 0.1s",
          }}
        >
          <Logo size="lg" />
        </div>

        <div
          className="w-full max-w-sm"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(14px)",
            transition: "opacity 0.45s ease 0.2s, transform 0.45s ease 0.2s",
          }}
        >
          <h1 className="text-3xl font-semibold text-gray-900 mb-1.5">
            Welcome back
          </h1>
          <p className="text-gray-400 mb-9">
            Sign in to your ShipRapid account
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-5"
          >
            <Input
              label="Email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
              endIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              }
              {...register("password")}
            />

            <div className="flex justify-end -mt-2">
              <Link
                href={ROUTES.FORGOT_PASSWORD}
                className="text-sm text-brand hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              className="w-full mt-1"
            >
              Sign in
            </Button>

            <p className="text-center text-sm text-gray-500">
              Don&apos;t have an account?{" "}
              <Link
                href={ROUTES.REGISTER}
                className="font-medium text-brand hover:underline"
              >
                Create account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
