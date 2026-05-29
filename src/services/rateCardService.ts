import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { RateCard, RateCardFormData, RateCardZone } from '@/types/rateCard';

export const rateCardService = {
  list: async (): Promise<RateCard[]> => {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_RATE_CARDS.LIST);
    return res.data.data;
  },

  getById: async (id: string): Promise<RateCard> => {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_RATE_CARDS.DETAIL(id));
    return res.data.data;
  },

  create: async (data: RateCardFormData): Promise<RateCard> => {
    const res = await apiClient.post(API_ENDPOINTS.ADMIN_RATE_CARDS.CREATE, data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<RateCardFormData>): Promise<RateCard> => {
    const res = await apiClient.put(API_ENDPOINTS.ADMIN_RATE_CARDS.UPDATE(id), data);
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.ADMIN_RATE_CARDS.DELETE(id));
  },

  addZone: async (id: string, zone: Omit<RateCardZone, never>): Promise<RateCard> => {
    const res = await apiClient.post(API_ENDPOINTS.ADMIN_RATE_CARDS.ADD_ZONE(id), zone);
    return res.data.data;
  },

  updateZone: async (id: string, zoneName: string, zone: RateCardZone): Promise<RateCard> => {
    const res = await apiClient.put(API_ENDPOINTS.ADMIN_RATE_CARDS.UPDATE_ZONE(id, zoneName), zone);
    return res.data.data;
  },

  removeZone: async (id: string, zoneName: string): Promise<RateCard> => {
    const res = await apiClient.delete(API_ENDPOINTS.ADMIN_RATE_CARDS.REMOVE_ZONE(id, zoneName));
    return res.data.data;
  },
};
