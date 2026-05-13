import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type {
  ApiEnvelope,
  LoginFormValues,
  RegisterFormValues,
  LoginPayload,
  RegisterPayload,
  MePayload,
  UpdateProfilePayload,
} from '@/types/auth';

export const authService = {
  login: async (data: LoginFormValues): Promise<LoginPayload> => {
    const res = await apiClient.post<ApiEnvelope<LoginPayload>>(
      API_ENDPOINTS.AUTH.LOGIN,
      data,
    );
    return res.data.data!;
  },

  register: async (data: RegisterFormValues): Promise<RegisterPayload> => {
    const res = await apiClient.post<ApiEnvelope<RegisterPayload>>(
      API_ENDPOINTS.AUTH.REGISTER,
      data,
    );
    return res.data.data!;
  },

  logout: async (): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  getMe: async (): Promise<MePayload> => {
    const res = await apiClient.get<ApiEnvelope<MePayload>>(API_ENDPOINTS.AUTH.ME);
    return res.data.data!;
  },

  updateMe: async (data: { name?: string; mobile?: string }): Promise<UpdateProfilePayload> => {
    const res = await apiClient.patch<ApiEnvelope<UpdateProfilePayload>>(
      API_ENDPOINTS.AUTH.UPDATE_ME,
      data,
    );
    return res.data.data!;
  },

  forgotPassword: async (email: string): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  },

  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token, newPassword });
  },
};
