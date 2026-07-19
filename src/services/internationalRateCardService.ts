import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type {
  IntlRateCard,
  IntlRateCardSummary,
  IntlRateCardFormData,
  IntlQuoteRequest,
  IntlQuotesResponse,
  OdaPincode,
} from '@/types/internationalRateCard';

export const internationalRateCardService = {
  list: async (): Promise<IntlRateCardSummary[]> => {
    const res = await apiClient.get(API_ENDPOINTS.INTL_RATE_CARDS.LIST);
    return res.data.data;
  },

  getById: async (id: string): Promise<IntlRateCard> => {
    const res = await apiClient.get(API_ENDPOINTS.INTL_RATE_CARDS.DETAIL(id));
    return res.data.data;
  },

  create: async (data: IntlRateCardFormData): Promise<IntlRateCard> => {
    const res = await apiClient.post(API_ENDPOINTS.INTL_RATE_CARDS.CREATE, data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<IntlRateCardFormData>): Promise<IntlRateCard> => {
    const res = await apiClient.put(API_ENDPOINTS.INTL_RATE_CARDS.UPDATE(id), data);
    return res.data.data;
  },

  setActive: async (id: string, isActive: boolean): Promise<IntlRateCard> => {
    const res = await apiClient.patch(API_ENDPOINTS.INTL_RATE_CARDS.SET_ACTIVE(id), { isActive });
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.INTL_RATE_CARDS.DELETE(id));
  },

  // Compare-then-select: price a shipment against every applicable card.
  quotes: async (payload: IntlQuoteRequest): Promise<IntlQuotesResponse> => {
    const res = await apiClient.post(API_ENDPOINTS.INTL_QUOTES, payload);
    return res.data.data;
  },

  // Destination countries serviceable across active cards (for the dropdown).
  countries: async (): Promise<string[]> => {
    const res = await apiClient.get(API_ENDPOINTS.INTL_COUNTRIES);
    return res.data.data;
  },
};

export const internationalOdaService = {
  list: async (partner?: string): Promise<OdaPincode[]> => {
    const res = await apiClient.get(API_ENDPOINTS.INTL_ODA.LIST, { params: partner ? { partner } : {} });
    return res.data.data;
  },
  create: async (data: Omit<OdaPincode, 'id' | 'createdAt'>): Promise<OdaPincode> => {
    const res = await apiClient.post(API_ENDPOINTS.INTL_ODA.CREATE, data);
    return res.data.data;
  },
  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.INTL_ODA.DELETE(id));
  },
};
