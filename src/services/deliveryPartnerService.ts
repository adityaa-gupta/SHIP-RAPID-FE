import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';

export interface DeliveryPartner {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  supportedOrderTypes: string[];
  baseUrl: string | null;
  preferredCouriers: string[];
  hasApi: boolean;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePartnerPayload {
  name: string;
  code: string;
  supportedOrderTypes: string[];
  baseUrl?: string | null;
  apiToken?: string | null;
  preferredCouriers?: string[];
  hasApi?: boolean;
  isActive?: boolean;
}

export async function listDeliveryPartners(): Promise<DeliveryPartner[]> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_DELIVERY_PARTNERS.LIST);
  return res.data.data.partners;
}

export async function createDeliveryPartner(data: CreatePartnerPayload): Promise<DeliveryPartner> {
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_DELIVERY_PARTNERS.CREATE, data);
  return res.data.data.partner;
}

export async function updateDeliveryPartner(id: string, data: Partial<CreatePartnerPayload>): Promise<DeliveryPartner> {
  const res = await apiClient.patch(API_ENDPOINTS.ADMIN_DELIVERY_PARTNERS.UPDATE(id), data);
  return res.data.data.partner;
}

export async function toggleDeliveryPartner(id: string): Promise<DeliveryPartner> {
  const res = await apiClient.patch(API_ENDPOINTS.ADMIN_DELIVERY_PARTNERS.TOGGLE(id));
  return res.data.data.partner;
}

export async function deleteDeliveryPartner(id: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.ADMIN_DELIVERY_PARTNERS.DELETE(id));
}
