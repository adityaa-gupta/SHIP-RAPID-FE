import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { Order, CreateOrderFormValues, AdminCreateOrderFormValues } from '@/types/order';

interface ListResult {
  data: Order[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export async function createOrder(data: CreateOrderFormValues): Promise<Order> {
  const res = await apiClient.post(API_ENDPOINTS.ORDERS.CREATE, data);
  return res.data.data.order;
}

export interface OrderListParams {
  page?: number;
  limit?: number;
  status?: string;
  paymentMode?: string;
  source?: string;
  minAmount?: number;
  maxAmount?: number;
  fromDate?: string;
  toDate?: string;
  sort?: 'asc' | 'desc';
}

export async function listMyOrders(params?: OrderListParams): Promise<ListResult> {
  const res = await apiClient.get(API_ENDPOINTS.ORDERS.LIST, { params });
  return { data: res.data.data, meta: res.data.meta };
}

export async function adminListOrders(params?: OrderListParams & { endClientId?: string }): Promise<ListResult> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_ORDERS.LIST, { params });
  return { data: res.data.data, meta: res.data.meta };
}

export async function adminCreateOrder(data: AdminCreateOrderFormValues): Promise<Order> {
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.CREATE, data);
  return res.data.data.order;
}

export interface BulkUploadResult {
  successCount: number;
  failedCount: number;
  created: { row: number; orderNumber: string }[];
  failed: { row: number; errors: string[] }[];
}

export async function bulkUploadOrders(file: File): Promise<BulkUploadResult> {
  const form = new FormData();
  form.append('file', file);
  const res = await apiClient.post(API_ENDPOINTS.ORDERS.BULK_UPLOAD, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export async function adminBulkUploadOrders(endClientId: string, file: File): Promise<BulkUploadResult> {
  const form = new FormData();
  form.append('endClientId', endClientId);
  form.append('file', file);
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.BULK_UPLOAD, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}
