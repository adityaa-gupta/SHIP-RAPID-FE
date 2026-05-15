export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/api/v1/auth/login",
    REGISTER: "/api/v1/auth/register",
    LOGOUT: "/api/v1/auth/logout",
    REFRESH: "/api/v1/auth/refresh",
    ME: "/api/v1/auth/me",
    UPDATE_ME: "/api/v1/auth/me",
    FORGOT_PASSWORD: "/api/v1/auth/forgot-password",
    RESET_PASSWORD: "/api/v1/auth/reset-password",
    ACCEPT_INVITE: "/api/v1/auth/accept-invite",
  },
  ADMIN_CLIENTS: {
    INVITE: "/api/v1/admin/clients/invite",
    LIST: "/api/v1/admin/clients",
    DETAIL: (id: string) => `/api/v1/admin/clients/${id}`,
    RESEND_INVITE: (id: string) => `/api/v1/admin/clients/${id}/resend-invite`,
  },
  ADMIN_AUDIT_LOGS: {
    LIST: "/api/v1/admin/audit-logs",
    BY_CLIENT: (id: string) => `/api/v1/admin/audit-logs/client/${id}`,
  },
  ORDERS: {
    CREATE:      "/api/v1/orders",
    LIST:        "/api/v1/orders",
    DETAIL:      (id: string) => `/api/v1/orders/${id}`,
    BULK_UPLOAD: "/api/v1/orders/bulk",
  },
  ADMIN_ORDERS: {
    CREATE:      "/api/v1/admin/orders",
    LIST:        "/api/v1/admin/orders",
    DETAIL:      (id: string) => `/api/v1/admin/orders/${id}`,
    BULK_UPLOAD: "/api/v1/admin/orders/bulk",
  },
  KYC: {
    SUBMIT: "/api/v1/kyc/submit",
    SAVE_DRAFT: "/api/v1/kyc/save-draft",
    ME: "/api/v1/kyc/me",
    LIST: "/api/v1/kyc",
    DETAIL: (id: string) => `/api/v1/kyc/${id}`,
    REVIEW: (id: string) => `/api/v1/kyc/${id}/review`,
  },
};
