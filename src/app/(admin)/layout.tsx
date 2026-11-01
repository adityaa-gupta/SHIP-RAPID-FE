'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  CreditCard,
  Globe,
  Layers,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { Logo } from '@/components/shared/Logo';

const NAV_ITEMS = [
  { label: 'Dashboard',       href: ROUTES.ADMIN_DASHBOARD,       icon: LayoutDashboard, exact: true },
  { label: 'Orders',          href: ROUTES.ADMIN_ORDERS,          icon: Package },
  { label: 'End-Clients',     href: ROUTES.ADMIN_END_CLIENTS,     icon: Users },
  { label: 'Delivery Partners', href: ROUTES.ADMIN_DELIVERY_PARTNERS, icon: Truck },
  { label: 'Delivery Types',  href: ROUTES.ADMIN_DELIVERY_TYPES,  icon: Layers },
  { label: 'Rate Cards',      href: ROUTES.ADMIN_RATE_CARDS,      icon: CreditCard },
  { label: 'Intl Rate Cards', href: ROUTES.ADMIN_INTL_RATE_CARDS, icon: Globe },
];

const PAGE_LABELS: Record<string, string> = {
  [ROUTES.ADMIN_DASHBOARD]:       'Dashboard',
  [ROUTES.ADMIN_ORDERS]:          'Orders',
  [ROUTES.ADMIN_END_CLIENTS]:     'End-Clients',
  [ROUTES.ADMIN_DELIVERY_PARTNERS]: 'Delivery Partners',
  [ROUTES.ADMIN_DELIVERY_TYPES]:  'Delivery Types',
  [ROUTES.ADMIN_RATE_CARDS]:      'Rate Cards',
  [ROUTES.ADMIN_INTL_RATE_CARDS]: 'International Rate Cards',
  [ROUTES.ADMIN_INTL_ODA]:        'International ODA',
};

function NavLink({
  href,
  icon: Icon,
  label,
  exact,
  collapsed,
  pathname,
  onClick,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  exact?: boolean;
  collapsed: boolean;
  pathname: string;
  onClick?: () => void;
}) {
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        active
          ? 'bg-white/10 text-gold'
          : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
    >
      <Icon size={16} className="shrink-0" />
      <span
        className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out ${
          collapsed ? 'max-w-0 opacity-0' : 'max-w-xs opacity-100'
        }`}
      >
        {label}
      </span>
    </Link>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, clearAuth } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => { setHydrated(true); }, []);

  useEffect(() => {
    const stored = localStorage.getItem('sidebar-collapsed');
    if (stored === 'true') setCollapsed(true);
  }, []);

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.replace(ROUTES.LOGIN); return; }
    if (user.role !== 'admin') { router.replace(ROUTES.CLIENT_DASHBOARD); }
  }, [hydrated, user, router]);

  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  if (!hydrated) return <div className="flex h-screen items-center justify-center bg-gray-100"><div className="h-8 w-8 rounded-full border-4 border-brand border-t-transparent animate-spin" /></div>;
  if (!user || user.role !== 'admin') return null;

  const handleLogout = async () => {
    try {
      const { authService } = await import('@/services/authService');
      await authService.logout();
    } finally {
      clearAuth();
      router.push(ROUTES.LOGIN);
    }
  };

  const pageLabel =
    PAGE_LABELS[pathname] ??
    Object.entries(PAGE_LABELS).find(([k]) => pathname.startsWith(k + '/') && k !== ROUTES.ADMIN_DASHBOARD)?.[1] ??
    'Admin';

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">

      {/* ── Mobile backdrop ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Mobile sidebar (overlay, always full-width) ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-brand flex flex-col
          transition-transform duration-300 ease-in-out lg:hidden
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <Logo variant="light" />
          <button onClick={() => setSidebarOpen(false)} className="text-white/50 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>
        {/* nav */}
        <nav className="flex-1 p-2 overflow-y-auto">
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <NavLink {...item} collapsed={false} pathname={pathname} onClick={() => setSidebarOpen(false)} />
              </li>
            ))}
          </ul>
        </nav>
        {/* footer */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-gold text-sm font-semibold uppercase shrink-0">
              {user.email[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.email}</p>
              <p className="text-xs text-white/50">Admin</p>
            </div>
            <button onClick={handleLogout} className="text-white/50 hover:text-white transition-colors" aria-label="Sign out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Desktop sidebar (collapsible, CSS-animated) ── */}
      <aside
        className={`hidden lg:flex flex-col bg-brand shrink-0 overflow-hidden
          transition-[width] duration-300 ease-in-out
          ${collapsed ? 'w-[60px]' : 'w-60'}`}
      >
        {/* header */}
        <div className="h-14 border-b border-white/10 flex items-center px-3 shrink-0">
          {/* logo — fades out when collapsed */}
          <div className={`flex-1 overflow-hidden transition-all duration-300 ease-in-out ${collapsed ? 'w-0 opacity-0' : 'opacity-100'}`}>
            <Logo variant="light" />
          </div>
          {/* toggle button */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="shrink-0 flex items-center justify-center h-7 w-7 rounded-md text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>

        {/* nav */}
        <nav className="flex-1 p-2 overflow-y-auto overflow-x-hidden">
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <NavLink {...item} collapsed={collapsed} pathname={pathname} />
              </li>
            ))}
          </ul>
        </nav>

        {/* footer */}
        <div className="border-t border-white/10 p-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-gold text-sm font-semibold uppercase shrink-0">
              {user.email[0]}
            </div>
            {/* user info — fades out when collapsed */}
            <div className={`flex-1 min-w-0 overflow-hidden transition-all duration-300 ease-in-out ${collapsed ? 'w-0 opacity-0' : 'opacity-100'}`}>
              <p className="text-sm font-medium text-white truncate">{user.email}</p>
              <p className="text-xs text-white/50">Admin</p>
            </div>
            <button
              onClick={handleLogout}
              className={`text-white/50 hover:text-white transition-colors shrink-0 ${collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 shrink-0 border-b border-gray-100 bg-white flex items-center px-4 gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 hover:text-brand lg:hidden transition-colors"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            Admin <span className="mx-1.5 text-gold">·</span>
            <span className="text-gray-700">{pageLabel}</span>
          </p>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
