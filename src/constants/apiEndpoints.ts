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
