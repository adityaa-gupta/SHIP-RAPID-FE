"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { registerSchema, type RegisterFormValues } from "@/types/auth";
import { authService } from "@/services/authService";
import { ROUTES } from "@/constants/routes";
import { extractApiError } from "@/utils/apiError";
import { Logo } from "@/components/shared/Logo";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const STEPS = [
  {
    n: "1",
    label: "Create your account",
    sub: "Register with your business email",
  },
  {
    n: "2",
    label: "Complete KYC",
    sub: "Submit documents — reviewed within 24 hrs",
  },
  {
    n: "3",
    label: "Start shipping",
    sub: "Place orders across multiple courier partners",
  },
];

function getStrength(pw: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
  color: string;
} {
  if (!pw) return { level: 0, label: "", color: "" };
  const checks = [
    pw.length >= 8,
    /[A-Z]/.test(pw) && /[a-z]/.test(pw),
    /\d/.test(pw),
    /[^A-Za-z0-9]/.test(pw),
  ];
  const score = checks.filter(Boolean).length;
  if (score <= 1) return { level: 1, label: "Weak", color: "#EF4444" };
  if (score <= 2) return { level: 2, label: "Fair", color: "#F59E0B" };
  return { level: 3, label: "Strong", color: "#10B981" };
}

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = watch("password") ?? "";
  const strength = getStrength(passwordValue);

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      await authService.register(data);
      toast.success("Account created! Please sign in.");
      router.push(ROUTES.LOGIN);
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

        {/* Hero + steps */}
        <div className="relative z-10">
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(16px)",
              transition: "opacity 0.5s ease 0.15s, transform 0.5s ease 0.15s",
            }}
          >
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              Get started
              <br />
              in 3 simple steps
            </h2>
            <p className="text-white/60 text-base leading-relaxed mb-10">
              Join businesses already managing their shipments on ShipRapid.
            </p>
          </div>

          <ol className="space-y-6">
            {STEPS.map(({ n, label, sub }, i) => (
              <li
                key={n}
                className="flex items-start gap-4"
                style={{
                  opacity: visible ? 1 : 0,
                  transform: visible ? "translateX(0)" : "translateX(-10px)",
                  transition: `opacity 0.4s ease ${0.25 + i * 0.09}s, transform 0.4s ease ${0.25 + i * 0.09}s`,
                }}
              >
                <div className="h-8 w-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-gold text-sm font-bold">{n}</span>
                </div>
                <div>
                  <p className="text-white/90 text-sm font-semibold leading-tight">
                    {label}
                  </p>
                  <p className="text-white/50 text-xs mt-0.5 leading-relaxed">
                    {sub}
                  </p>
                </div>
              </li>
            ))}
          </ol>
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
            Create your account
          </h1>
          <p className="text-gray-400 mb-9">
            Start shipping with ShipRapid today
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

            <div className="flex flex-col gap-2">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="new-password"
                error={errors.password?.message}
                endIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                }
                {...register("password")}
              />

              {/* Password strength meter */}
              {passwordValue.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex gap-1.5">
                    {([1, 2, 3] as const).map((seg) => (
                      <div
                        key={seg}
                        className="h-1 flex-1 rounded-full transition-all duration-300"
                        style={{
                          background:
                            strength.level >= seg ? strength.color : "#E5E7EB",
                        }}
                      />
                    ))}
                  </div>
                  <p
                    className="text-xs font-medium"
                    style={{ color: strength.color }}
                  >
                    {strength.label} password
                  </p>
                </div>
              )}

              {!errors.password && (
                <p className="text-xs text-gray-400 leading-relaxed">
                  Min. 8 chars · uppercase · lowercase · number · special
                  character
                </p>
              )}
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              className="w-full mt-1"
            >
              Create account
            </Button>

            <p className="text-center text-sm text-gray-500">
              Already have an account?{" "}
              <Link
                href={ROUTES.LOGIN}
                className="font-medium text-brand hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
