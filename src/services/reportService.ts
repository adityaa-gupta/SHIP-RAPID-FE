import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type {
  ReportSummary,
  OrdersOverTimeResponse,
  ClientActivityItem,
  ClientGrowthResponse,
  ClientStatusItem,
  OrdersPerClientOverTimeResponse,
  ReportFiltersState,
} from '@/types/reports';

function filtersToParams(f: ReportFiltersState) {
  return { from: f.from, to: f.to, clientId: f.clientId };
}

export async function fetchSummary(f: ReportFiltersState): Promise<ReportSummary> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.SUMMARY, { params: filtersToParams(f) });
  return res.data.data as ReportSummary;
}

export async function fetchOrdersOverTime(f: ReportFiltersState): Promise<OrdersOverTimeResponse> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.ORDERS_OVER_TIME, { params: filtersToParams(f) });
  return res.data.data as OrdersOverTimeResponse;
}

export async function fetchClientActivity(f: ReportFiltersState): Promise<ClientActivityItem[]> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.CLIENT_ACTIVITY, { params: filtersToParams(f) });
  return res.data.data as ClientActivityItem[];
}

export async function fetchClientGrowth(f: ReportFiltersState): Promise<ClientGrowthResponse> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.CLIENT_GROWTH, { params: filtersToParams(f) });
  return res.data.data as ClientGrowthResponse;
}

export async function fetchClientStatusBreakdown(): Promise<ClientStatusItem[]> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.CLIENT_STATUS_BREAKDOWN);
  return res.data.data as ClientStatusItem[];
}

export async function fetchOrdersPerClientOverTime(f: ReportFiltersState): Promise<OrdersPerClientOverTimeResponse> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_REPORTS.ORDERS_PER_CLIENT_OVER_TIME, { params: filtersToParams(f) });
  return res.data.data as OrdersPerClientOverTimeResponse;
}
