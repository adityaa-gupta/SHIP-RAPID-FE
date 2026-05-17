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
  { label: 'Dashboard', href: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard, exact: true },
  { label: 'Orders', href: ROUTES.ADMIN_ORDERS, icon: Package },
  { label: 'End-Clients', href: ROUTES.ADMIN_END_CLIENTS, icon: Users },
  { label: 'Delivery Partners', href: ROUTES.ADMIN_DELIVERY_PARTNERS, icon: Truck },
  { label: 'Rate Cards', href: ROUTES.ADMIN_RATE_CARDS, icon: CreditCard },
];

const PAGE_LABELS: Record<string, string> = {
  [ROUTES.ADMIN_DASHBOARD]: 'Dashboard',
  [ROUTES.ADMIN_ORDERS]: 'Orders',
  [ROUTES.ADMIN_END_CLIENTS]: 'End-Clients',
  [ROUTES.ADMIN_DELIVERY_PARTNERS]: 'Delivery Partners',
  [ROUTES.ADMIN_RATE_CARDS]: 'Rate Cards',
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
      className={`flex items-center gap-3 rounded-lg text-sm font-medium transition-colors ${
        collapsed ? 'px-2.5 py-2.5 justify-center' : 'px-3 py-2.5'
      } ${
        active
          ? 'bg-brand-light text-brand'
          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      <Icon size={16} className="shrink-0" />
      {!collapsed && label}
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

  // Persist collapsed state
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

  // Close mobile sidebar on route change
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  if (!hydrated || !user || user.role !== 'admin') return null;

  const handleLogout = async () => {
    try {
      const { authService } = await import('@/services/authService');
      await authService.logout();
    } finally {
      clearAuth();
      router.push(ROUTES.LOGIN);
    }
  };

  const closeSidebar = () => setSidebarOpen(false);

  const pageLabel =
    PAGE_LABELS[pathname] ??
    Object.entries(PAGE_LABELS).find(([k]) => pathname.startsWith(k + '/') && k !== ROUTES.ADMIN_DASHBOARD)?.[1] ??
    'Admin';

  const SidebarContent = ({ forMobile = false }: { forMobile?: boolean }) => (
    <>
      {/* Header */}
      <div className={`border-b border-gray-100 flex items-center ${collapsed && !forMobile ? 'justify-center p-3' : 'justify-between p-5'}`}>
        {(!collapsed || forMobile) && <Logo />}
        {forMobile ? (
          <button onClick={closeSidebar} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex items-center justify-center h-6 w-6 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 overflow-y-auto">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <NavLink
                {...item}
                collapsed={!forMobile && collapsed}
                pathname={pathname}
                onClick={forMobile ? closeSidebar : undefined}
              />
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-100 p-3">
        {collapsed && !forMobile ? (
          <div className="flex flex-col items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-brand-light flex items-center justify-center text-brand text-xs font-semibold uppercase shrink-0">
              {user.email[0]}
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-brand-light flex items-center justify-center text-brand text-sm font-semibold uppercase shrink-0">
              {user.email[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user.email}</p>
              <p className="text-xs text-gray-400">Admin</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={closeSidebar} />
      )}

      {/* Mobile sidebar (overlay) */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 flex flex-col
          transition-transform duration-200 ease-in-out lg:hidden
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <SidebarContent forMobile />
      </aside>

      {/* Desktop sidebar (inline, collapsible) */}
      <aside
        className={`
          hidden lg:flex flex-col bg-white border-r border-gray-100
          transition-all duration-200 ease-in-out shrink-0
          ${collapsed ? 'w-[60px]' : 'w-60'}
        `}
      >
        <SidebarContent />
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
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
            Admin <span className="mx-1.5">·</span>
            <span className="text-gray-700">{pageLabel}</span>
          </p>
        </header>

        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
