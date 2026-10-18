import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { Client } from '@/types/client';

export async function createClient(data: { name: string; email: string; mobile: string; password: string }): Promise<Client> {
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_CLIENTS.CREATE, data);
  return res.data.data.client;
}

export async function inviteClient(data: { name: string; email: string }): Promise<Client> {
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_CLIENTS.INVITE, data);
  return res.data.data.client;
}

export async function updateClientStatus(clientId: string, status: string): Promise<Client> {
  const res = await apiClient.patch(API_ENDPOINTS.ADMIN_CLIENTS.UPDATE_STATUS(clientId), { status });
  return res.data.data.client;
}

export async function listClients(params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  sort?: string;
  deliveryType?: string;
}): Promise<{ data: Client[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_CLIENTS.LIST, { params });
  return { data: res.data.data, meta: res.data.meta };
}

export async function getClient(clientId: string): Promise<Client> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_CLIENTS.DETAIL(clientId));
  return res.data.data.client;
}

export async function updateDeliveryType(clientId: string, deliveryType: 'manual' | 'auto'): Promise<Client> {
  const res = await apiClient.patch(API_ENDPOINTS.ADMIN_CLIENTS.UPDATE_DELIVERY_TYPE(clientId), { deliveryType });
  return res.data.data.client;
}

export async function assignRateCard(clientId: string, deliveryType: string, rateCardId: string | null): Promise<Client> {
  const res = await apiClient.patch(API_ENDPOINTS.ADMIN_CLIENTS.ASSIGN_RATE_CARD(clientId), { deliveryType, rateCardId });
  return res.data.data.client;
}


export async function resendInvite(clientId: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.ADMIN_CLIENTS.RESEND_INVITE(clientId));
}

export async function acceptInvite(token: string, password: string): Promise<{ user: { id: string; email: string; name: string | null; role: string; status: string }; accessToken: string }> {
  const res = await apiClient.post(API_ENDPOINTS.AUTH.ACCEPT_INVITE, { token, password });
  return res.data.data;
}
