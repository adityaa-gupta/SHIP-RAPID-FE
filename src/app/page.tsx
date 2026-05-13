'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';

export default function RootPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) {
      router.replace(ROUTES.LOGIN);
    } else if (user.role === 'admin') {
      router.replace(ROUTES.ADMIN_DASHBOARD);
    } else {
      router.replace(ROUTES.CLIENT_DASHBOARD);
    }
  }, [user, router]);

  return null;
}
