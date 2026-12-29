import { ROUTES } from '@/constants/routes';
import type { User } from '@/types/auth';

/** Mirrors PERMISSION_GROUPS in the backend (src/constants/permissions.ts), which enforces them. */
export type Permission =
  | 'dashboard.view'
  | 'orders.view' | 'orders.create' | 'orders.update_status' | 'orders.dispatch' | 'orders.cancel' | 'orders.export'
  | 'clients.view' | 'clients.create' | 'clients.update' | 'clients.assign_rate_card' | 'clients.export'
  | 'kyc.view' | 'kyc.review'
  | 'delivery_partners.view' | 'delivery_partners.create' | 'delivery_partners.update' | 'delivery_partners.delete'
  | 'delivery_types.view' | 'delivery_types.update' | 'pincodes.create' | 'pincodes.update' | 'pincodes.delete'
  | 'rate_cards.view' | 'rate_cards.create' | 'rate_cards.update' | 'rate_cards.delete'
  | 'intl_rate_cards.view' | 'intl_rate_cards.create' | 'intl_rate_cards.update' | 'intl_rate_cards.delete'
  | 'oda.view' | 'oda.create' | 'oda.delete'
  | 'audit_logs.view';

type Requirement = Permission | 'super_admin';

export const isAdminPanelUser = (user: User | null): boolean => user?.role === 'admin' || user?.role === 'staff';

export function can(user: User | null, need: Requirement): boolean {
  if (user?.role === 'admin') return true;
  return user?.role === 'staff' && need !== 'super_admin' && !!user.permissions?.includes(need);
}

// First match wins, so more specific paths come first.
const PAGE_ACCESS: [path: string, need: Requirement][] = [
  [ROUTES.ADMIN_TEAM,                    'super_admin'],
  [ROUTES.ADMIN_ORDER_INTERNATIONAL_NEW, 'orders.create'],
  [ROUTES.ADMIN_ORDERS,                  'orders.view'],
  [ROUTES.ADMIN_END_CLIENTS,             'clients.view'],
  [ROUTES.ADMIN_DELIVERY_PARTNERS,       'delivery_partners.view'],
  [ROUTES.ADMIN_DELIVERY_TYPES,          'delivery_types.view'],
  [ROUTES.ADMIN_RATE_CARDS_NEW,          'rate_cards.create'],
  [ROUTES.ADMIN_RATE_CARDS,              'rate_cards.view'],
  [ROUTES.ADMIN_INTL_RATE_CARDS_NEW,     'intl_rate_cards.create'],
  [ROUTES.ADMIN_INTL_RATE_CARDS,         'intl_rate_cards.view'],
  [ROUTES.ADMIN_INTL_ODA,                'oda.view'],
  [ROUTES.ADMIN_DASHBOARD,               'dashboard.view'],
];

export function canOpen(user: User | null, pathname: string): boolean {
  const page = PAGE_ACCESS.find(([path]) => pathname === path || pathname.startsWith(`${path}/`));
  return page ? can(user, page[1]) : user?.role === 'admin';
}

const LANDING_PAGES = [
  ROUTES.ADMIN_DASHBOARD, ROUTES.ADMIN_ORDERS, ROUTES.ADMIN_END_CLIENTS, ROUTES.ADMIN_DELIVERY_PARTNERS,
  ROUTES.ADMIN_DELIVERY_TYPES, ROUTES.ADMIN_RATE_CARDS, ROUTES.ADMIN_INTL_RATE_CARDS, ROUTES.ADMIN_INTL_ODA,
];

/** Where to send someone after sign-in: the first page they are allowed to open. */
export function homePath(user: User): string {
  if (!isAdminPanelUser(user)) return ROUTES.CLIENT_DASHBOARD;
  return LANDING_PAGES.find((path) => canOpen(user, path)) ?? ROUTES.ADMIN_DASHBOARD;
}
