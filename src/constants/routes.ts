export const ROUTES = {
  // Auth
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  ACCEPT_INVITE: '/accept-invite',

  // Admin panel
  ADMIN_DASHBOARD: '/admin',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_END_CLIENTS: '/admin/end-clients',
  ADMIN_END_CLIENT_DETAIL: (id: string) => `/admin/end-clients/${id}`,
  ADMIN_DELIVERY_PARTNERS: '/admin/delivery-partners',
  ADMIN_RATE_CARDS: '/admin/rate-cards',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_AUDIT_LOG: '/admin/audit-log',
  ADMIN_EMAIL_TEMPLATES: '/admin/email-templates',

  // End-Client panel
  CLIENT_DASHBOARD: '/client',
  CLIENT_ORDERS: '/client/orders',
  CLIENT_TRACK: '/client/track',
  CLIENT_PROFILE: '/client/profile',
  CLIENT_SETTINGS: '/client/settings',
  KYC: '/client/kyc',
} as const;
