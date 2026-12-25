import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { Order, OrderStatus, OrderTrackingEvent, OrderDocument, CreateOrderFormValues, AdminCreateOrderFormValues, InternationalOrderFormValues, DocumentType } from '@/types/order';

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

export interface OrderWithTracking {
  order:    Order;
  tracking: OrderTrackingEvent[];
}

export async function getOrderById(id: string): Promise<OrderWithTracking> {
  const res = await apiClient.get(API_ENDPOINTS.ORDERS.DETAIL(id));
  return { order: res.data.data.order, tracking: res.data.data.tracking };
}

export async function trackOrderByNumber(orderNumber: string): Promise<OrderWithTracking> {
  const res = await apiClient.get(API_ENDPOINTS.ORDERS.TRACK(orderNumber));
  return { order: res.data.data.order, tracking: res.data.data.tracking };
}

export async function adminGetOrderById(id: string): Promise<OrderWithTracking> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_ORDERS.DETAIL(id));
  return { order: res.data.data.order, tracking: res.data.data.tracking };
}

export async function adminUpdateOrderStatus(
  id: string,
  payload: { status: OrderStatus; note: string; skipCourier?: boolean },
): Promise<OrderWithTracking> {
  const res = await apiClient.patch(API_ENDPOINTS.ADMIN_ORDERS.UPDATE_STATUS(id), payload);
  return { order: res.data.data.order, tracking: res.data.data.tracking };
}

export interface DispatchCourier {
  courierId:    number;
  courierName:  string;
  totalCharges: number;
}

export interface DispatchOption {
  partnerId: string;
  name:      string;
  code:      string;
  available: boolean;
  reason:    string | null;
  couriers:  DispatchCourier[]; // cheapest first; empty when the partner has no rate API
}

export async function adminGetDispatchOptions(id: string): Promise<DispatchOption[]> {
  const res = await apiClient.get(API_ENDPOINTS.ADMIN_ORDERS.DISPATCH_OPTIONS(id));
  return res.data.data.partners;
}

export async function adminDispatchOrder(
  id: string,
  choice: { partnerId: string; courierId?: number | null },
): Promise<Order> {
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.DISPATCH(id), choice);
  return res.data.data.order;
}

export async function adminRefreshTracking(id: string): Promise<{ newEvents: number; statusChanged: boolean }> {
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.REFRESH_TRACKING(id));
  return res.data.data;
}

// ── International booking ─────────────────────────────────────────────────

export async function createInternationalOrder(
  data: InternationalOrderFormValues & {
    endClientId?: string;
    selectedRateCardId?: string;
    selectedPartner?: string;
    selectedProduct?: string;
    selectedFreightTotal?: number;
  },
  isAdmin = false,
): Promise<Order> {
  const url = isAdmin
    ? API_ENDPOINTS.ADMIN_ORDERS.INTERNATIONAL_CREATE
    : API_ENDPOINTS.ORDERS.INTERNATIONAL_CREATE;
  const res = await apiClient.post(url, data);
  return res.data.data.order;
}

export async function uploadInternationalDocument(
  orderId: string,
  type: DocumentType,
  file: File,
  isAdmin = false,
): Promise<OrderDocument> {
  const form = new FormData();
  form.append('type', type);
  form.append('file', file);
  const url = isAdmin
    ? API_ENDPOINTS.ADMIN_ORDERS.INTERNATIONAL_UPLOAD(orderId)
    : API_ENDPOINTS.ORDERS.INTERNATIONAL_UPLOAD(orderId);
  const res = await apiClient.post(url, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data.document;
}

export async function removeInternationalDocument(
  orderId: string,
  type: DocumentType,
  isAdmin = false,
): Promise<void> {
  const url = isAdmin
    ? API_ENDPOINTS.ADMIN_ORDERS.INTERNATIONAL_REMOVE(orderId, type)
    : API_ENDPOINTS.ORDERS.INTERNATIONAL_REMOVE(orderId, type);
  await apiClient.delete(url);
}

export async function submitInternationalOrder(
  orderId: string,
  isAdmin = false,
): Promise<OrderWithTracking> {
  const url = isAdmin
    ? API_ENDPOINTS.ADMIN_ORDERS.INTERNATIONAL_SUBMIT(orderId)
    : API_ENDPOINTS.ORDERS.INTERNATIONAL_SUBMIT(orderId);
  const res = await apiClient.post(url);
  return { order: res.data.data.order, tracking: res.data.data.tracking };
}

export interface BulkCreatedEntry {
  row:              number;
  orderNumber:      string;
  recipientName:    string;
  deliveryPincode:  string;
  deliveryCity:     string;
  deliveryState:    string;
  deliveryType:     string;
  paymentMode:      string;
  codAmount:        number;
  weightGrams:      number;
  originZone:       string | null;
  destZone:         string | null;
  estimatedFreight: number | null;
}

export interface BulkUploadResult {
  successCount: number;
  failedCount: number;
  created: BulkCreatedEntry[];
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

export interface IntlBulkResult {
  successCount: number;
  failedCount: number;
  created: { row: number; orderNumber: string; recipientName: string; country: string }[];
  failed:  { row: number; errors: string[] }[];
}

export async function bulkUploadInternationalOrders(file: File, endClientId?: string): Promise<IntlBulkResult> {
  const form = new FormData();
  form.append('file', file);
  if (endClientId) form.append('endClientId', endClientId);
  const url = endClientId
    ? API_ENDPOINTS.ADMIN_ORDERS.INTERNATIONAL_BULK
    : API_ENDPOINTS.ORDERS.INTERNATIONAL_BULK;
  const res = await apiClient.post(url, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data.data;
}

export interface BulkStatusResult {
  successCount: number;
  skippedCount: number;
  failedCount: number;
  updated: { row: number; orderNumber: string; status: string }[];
  failed:  { row: number; errors: string[] }[];
}

export async function adminBulkUpdateStatus(file: File): Promise<BulkStatusResult> {
  const form = new FormData();
  form.append('file', file);
  const res = await apiClient.post(API_ENDPOINTS.ADMIN_ORDERS.BULK_STATUS, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export interface FreightEstimateInput {
  orderType: string;
  pickupPincode: string;
  deliveryPincode: string;
  weightGrams: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  orderAmount?: number;
  paymentMode?: 'cod' | 'prepaid';
  codAmount?: number;
  shipmentType?: 'forward' | 'reverse';
  qcRequired?: boolean;
}

export interface FreightBreakdown {
  rateCardName: string;
  originZone: string;
  destZone: string;
  deadWeightKg: number;
  volWeightKg: number;
  chargeableWeightKg: number;
  billedWeightKg: number;
  baseRate: number;
  baseFreight: number;
  fuelSurcharge: number;
  hpJkNeSurcharge: number;
  minFreightApplied: boolean;
  docketCharges: number;
  fov: number;
  greenTax: number;
  codCharge: number;
  rvpCharge: number;
  qcCharge: number;
  subtotalBeforeGst: number;
  gst: number;
  total: number;
}

export async function estimateRate(input: FreightEstimateInput, isAdmin = false): Promise<FreightBreakdown> {
  const url = isAdmin ? API_ENDPOINTS.ADMIN_ORDERS.ESTIMATE_RATE : API_ENDPOINTS.ORDERS.ESTIMATE_RATE;
  const res = await apiClient.post(url, input);
  return res.data.data.breakdown;
}

export interface ServiceablePincode {
  pincode: string;
  city: string;
  state: string;
}

export async function searchServiceablePincodes(
  deliveryTypeKey: string,
  search: string,
  isAdmin = false,
  context?: 'pickup' | 'delivery',
  paymentMode?: 'prepaid' | 'cod',
): Promise<ServiceablePincode[]> {
  const url = isAdmin ? API_ENDPOINTS.ADMIN_ORDERS.SERVICEABLE_PINCODES : API_ENDPOINTS.ORDERS.SERVICEABLE_PINCODES;
  const res = await apiClient.get(url, { params: { type: deliveryTypeKey, search, limit: 20, context, paymentMode } });
  return res.data.data;
}
