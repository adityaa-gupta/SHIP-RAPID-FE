import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';

export interface AuditLogEntry {
  id: string;
  action: string;
  performedBy: { id: string; name: string | null; email: string } | null;
  targetId: string | null;
  targetModel: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

interface ListResult {
  data: AuditLogEntry[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export async function listAuditLogs(params?: { page?: number; limit?: number; action?: string }): Promise<ListResult> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_AUDIT_LOGS.LIST, { params });
  return { data: res.data.data, meta: res.data.meta };
}

export async function listClientAuditLogs(clientId: string, params?: { page?: number; limit?: number }): Promise<ListResult> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_AUDIT_LOGS.BY_CLIENT(clientId), { params });
  return { data: res.data.data, meta: res.data.meta };
}
