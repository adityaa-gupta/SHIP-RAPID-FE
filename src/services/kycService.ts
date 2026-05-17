import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import type { ApiEnvelope } from "@/types/auth";
import type { Kyc, KycListItem, KycStatus } from "@/types/kyc";
import type { PaginationMeta } from "@/types/pagination";

export const kycService = {
  submitKyc: async (formData: FormData): Promise<Kyc> => {
    const res = await apiClient.post<ApiEnvelope<{ kyc: Kyc }>>(
      API_ENDPOINTS.KYC.SUBMIT,
      formData,
      // No Content-Type header — axios sets multipart/form-data boundary automatically
    );
    return res.data.data!.kyc;
  },

  saveKycDraft: async (formData: FormData): Promise<Kyc> => {
    const res = await apiClient.post<ApiEnvelope<{ kyc: Kyc }>>(
      API_ENDPOINTS.KYC.SAVE_DRAFT,
      formData,
    );
    return res.data.data!.kyc;
  },

  getMyKyc: async (): Promise<Kyc | null> => {
    const res = await apiClient.get<ApiEnvelope<{ kyc: Kyc | null }>>(
      API_ENDPOINTS.KYC.ME,
    );
    return res.data.data!.kyc;
  },

  listKyc: async (params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: KycListItem[]; meta: PaginationMeta }> => {
    const res = await apiClient.get<ApiEnvelope<KycListItem[]>>(
      API_ENDPOINTS.KYC.LIST,
      {
        params,
      },
    );
    return { data: res.data.data!, meta: res.data.meta! as PaginationMeta };
  },

  getKycById: async (id: string): Promise<Kyc> => {
    const res = await apiClient.get<ApiEnvelope<{ kyc: Kyc }>>(
      API_ENDPOINTS.KYC.DETAIL(id),
    );
    return res.data.data!.kyc;
  },

  getKycByClientId: async (clientId: string): Promise<Kyc | null> => {
    const res = await apiClient.get<ApiEnvelope<{ kyc: Kyc | null }>>(
      API_ENDPOINTS.KYC.BY_CLIENT(clientId),
    );
    return res.data.data!.kyc;
  },

  reviewKyc: async (
    id: string,
    payload: { status: KycStatus; reviewNote?: string },
  ): Promise<Kyc> => {
    const res = await apiClient.patch<ApiEnvelope<{ kyc: Kyc }>>(
      API_ENDPOINTS.KYC.REVIEW(id),
      payload,
    );
    return res.data.data!.kyc;
  },
};
