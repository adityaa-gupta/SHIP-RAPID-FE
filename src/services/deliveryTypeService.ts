import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { DeliveryTypeRecord, DeliveryTypeConfig, ServiceablePincode, ServiceabilityType } from '@/types/deliveryType';

export interface UpdatePincodeData {
  isActive?:       boolean;
  serviceability?: ServiceabilityType;
  prepaid?:        boolean;
  cod?:            boolean;
  fmCenter?:       string;
  lmCenter?:       string;
}

interface PincodeListResponse {
  data: ServiceablePincode[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export const deliveryTypeService = {
  list: async (): Promise<DeliveryTypeRecord[]> => {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.LIST);
    return res.data.data;
  },

  getByKey: async (key: string): Promise<DeliveryTypeRecord> => {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.DETAIL(key));
    return res.data.data;
  },

  toggleActive: async (key: string, isActive: boolean): Promise<DeliveryTypeRecord> => {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.UPDATE(key), { isActive });
    return res.data.data;
  },

  updateConfig: async (key: string, config: Partial<DeliveryTypeConfig>): Promise<DeliveryTypeRecord> => {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.UPDATE(key), { config });
    return res.data.data;
  },

  listPincodes: async (
    key: string,
    params: { page?: number; limit?: number; search?: string; status?: 'active' | 'inactive' },
  ): Promise<PincodeListResponse> => {
    const res = await apiClient.get(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.LIST_PINCODES(key), { params });
    return { data: res.data.data, meta: res.data.meta };
  },

  addPincode: async (key: string, pincode: string): Promise<ServiceablePincode> => {
    const res = await apiClient.post(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.ADD_PINCODE(key), { pincode });
    return res.data.data;
  },

  togglePincode: async (key: string, pincode: string, isActive: boolean): Promise<Partial<ServiceablePincode>> => {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.TOGGLE_PINCODE(key, pincode), { isActive });
    return res.data.data;
  },

  updatePincode: async (key: string, pincode: string, data: UpdatePincodeData): Promise<Partial<ServiceablePincode>> => {
    const res = await apiClient.patch(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.TOGGLE_PINCODE(key, pincode), data);
    return res.data.data;
  },

  removePincode: async (key: string, pincode: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.ADMIN_DELIVERY_TYPES.REMOVE_PINCODE(key, pincode));
  },
};
