"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/shared/Logo";

interface AuthSplitLayoutProps {
  /** Large heading on the left brand panel */
  heading: string;
  /** Supporting paragraph under the heading */
  subText: string;
  /** Extra content below subText (feature list, steps, tips) */
  leftExtra?: React.ReactNode;
  /** Right panel — form content */
  children: React.ReactNode;
}

export function AuthSplitLayout({
  heading,
  subText,
  leftExtra,
  children,
}: AuthSplitLayoutProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const fade = (delay: number): React.CSSProperties => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(14px)",
    transition: `opacity 0.45s ease ${delay}s, transform 0.45s ease ${delay}s`,
  });

  return (
    <div className="min-h-screen flex">
      {/* ── Left brand panel (desktop) ── */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] bg-brand px-14 py-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute -bottom-28 -left-20 w-[28rem] h-[28rem] rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute top-1/2 -right-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />

        {/* Logo */}
        <div style={fade(0.05)}>
          <Logo size="lg" variant="light" />
        </div>

        {/* Hero */}
        <div className="relative z-10 space-y-4">
          <div style={fade(0.15)}>
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              {heading}
            </h2>
            <p className="text-white/60 text-base leading-relaxed">{subText}</p>
          </div>
          {leftExtra && <div style={fade(0.28)}>{leftExtra}</div>}
        </div>

        <p
          style={{
            opacity: visible ? 1 : 0,
            transition: "opacity 0.5s ease 0.5s",
          }}
          className="text-white/30 text-xs relative z-10"
        >
          © 2026 ShipRapid ·
        </p>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 bg-white flex flex-col items-center justify-center px-4 sm:px-8 lg:px-12 py-12">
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

        <div className="w-full max-w-sm" style={fade(0.2)}>
          {children}
        </div>
      </div>
    </div>
  );
}
