'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';

export default function RootPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [hydrated, setHydrated] = useState(false);

  // Wait for the persisted auth store to rehydrate before deciding where to go,
  // otherwise a logged-in user hitting "/" is briefly seen as logged-out and
  // bounced to /login.
  useEffect(() => { setHydrated(true); }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace(ROUTES.LOGIN);
    } else if (user.role === 'admin') {
      router.replace(ROUTES.ADMIN_DASHBOARD);
    } else {
      router.replace(ROUTES.CLIENT_DASHBOARD);
    }
  }, [hydrated, user, router]);

  return null;
}
