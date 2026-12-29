'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { homePath } from '@/lib/permissions';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (user) {
      router.replace(homePath(user));
    }
  }, [hydrated, user, router]);

  if (!hydrated) return null;
  if (user) return null;

  // Each auth page handles its own full-screen layout
  return <>{children}</>;
}
