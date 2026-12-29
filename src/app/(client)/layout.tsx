'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  MapPin,
  User,
  FileText,
  Settings,
  AlertCircle,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { homePath } from '@/lib/permissions';
import { Logo } from '@/components/shared/Logo';

const NAV_ITEMS = [
  { label: 'Dashboard', href: ROUTES.CLIENT_DASHBOARD, icon: LayoutDashboard, exact: true },
  { label: 'Orders', href: ROUTES.CLIENT_ORDERS, icon: Package },
  { label: 'Track Shipment', href: ROUTES.CLIENT_TRACK, icon: MapPin },
  { label: 'Profile', href: ROUTES.CLIENT_PROFILE, icon: User },
  { label: 'KYC Verification', href: ROUTES.KYC, icon: FileText },
  { label: 'Settings', href: ROUTES.CLIENT_SETTINGS, icon: Settings },
];

const PAGE_LABELS: Record<string, string> = {
  [ROUTES.CLIENT_DASHBOARD]: 'Dashboard',
  [ROUTES.CLIENT_ORDERS]: 'Orders',
  [ROUTES.CLIENT_TRACK]: 'Track Shipment',
  [ROUTES.CLIENT_PROFILE]: 'Profile',
  [ROUTES.KYC]: 'KYC Verification',
  [ROUTES.CLIENT_SETTINGS]: 'Settings',
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, setUser, clearAuth } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => { setHydrated(true); }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.replace(ROUTES.LOGIN); return; }
    if (user.role !== 'end_client') { router.replace(homePath(user)); return; }
    // Refresh user data so profile fields (name, mobile, status) are always current
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) return;
    import('@/services/authService').then(({ authService }) =>
      authService.getMe().then(({ user: fresh }) => setUser(fresh)).catch(() => {})
    );
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Status guard: fires on mount and whenever getMe() refreshes user data.
  // Inactive → clear session + redirect to login; pending/rejected/on_hold → redirect to KYC.
  useEffect(() => {
    if (!hydrated || !user || user.role !== 'end_client') return;
    if (user.status === 'inactive') {
      clearAuth();
      router.replace(ROUTES.LOGIN);
      return;
    }
    if (user.status !== 'approved' && pathname !== ROUTES.KYC) {
      router.replace(ROUTES.KYC);
    }
  }, [hydrated, user?.status, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close sidebar on route change (mobile)
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  if (!hydrated) return <div className="flex h-screen items-center justify-center bg-gray-100"><div className="h-8 w-8 rounded-full border-4 border-brand border-t-transparent animate-spin" /></div>;
  if (!user || user.role !== 'end_client') return null;

  const pageLabel =
    PAGE_LABELS[pathname] ??
    Object.entries(PAGE_LABELS).find(([k]) => pathname.startsWith(k + '/') && k !== ROUTES.CLIENT_DASHBOARD)?.[1] ??
    'Client';

  const handleLogout = async () => {
    try {
      const { authService } = await import('@/services/authService');
      await authService.logout();
    } finally {
      clearAuth();
      router.push(ROUTES.LOGIN);
    }
  };

  const SidebarContent = () => (
    <>
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <Logo variant="light" />
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-white/50 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 p-3 overflow-y-auto">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-white/10 text-gold'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-gold text-sm font-semibold uppercase shrink-0">
            {user.name ? user.name[0] : user.email[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {user.name || user.email}
            </p>
            <p className="text-xs text-white/50 capitalize">{user.status}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-white/50 hover:text-white transition-colors"
            aria-label="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — overlay on mobile, inline on desktop */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-brand flex flex-col
          transition-transform duration-200 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:relative lg:translate-x-0 lg:z-auto lg:w-60
        `}
      >
        <SidebarContent />
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* KYC banner */}
        {user.status !== 'approved' && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-start gap-2 text-sm text-amber-800 shrink-0">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>
              Your account is pending KYC verification. You can browse but won&apos;t be able to place orders until approved.
            </span>
          </div>
        )}

        {/* Topbar */}
        <header className="h-14 shrink-0 border-b border-gray-100 bg-white flex items-center px-4 gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 hover:text-gray-700 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            End-Client <span className="mx-1.5 text-gold">·</span>
            <span className="text-gray-700">{pageLabel}</span>
          </p>
        </header>

        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
