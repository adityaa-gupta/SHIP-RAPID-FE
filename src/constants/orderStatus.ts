import type { OrderStatus } from '@/types/order';

// Operational / fulfilment workflow — in pipeline order (mirrors BE ORDER_STATUS_ORDER).
export const ORDER_STATUSES: OrderStatus[] = [
  'NEW_ORDER',
  'PENDING_COD_CONFIRMATION',
  'COD_ORDER_CONFIRMED',
  'VERIFICATION_PENDING',
  'QC_ACCEPTED',
  'ORDER_PACKED',
  'INVOICES_PRINTED',
  'MANIFEST_GENERATED',
  'ORDER_SHIPPED',
  'AWB_ACTIVATED',
  'DELIVERY_ATTEMPTED',
  'DELIVERED',
  'FAILED_DELIVERY_ATTEMPTED',
  'RTO_IN_TRANSIT',
  'RETURNED_TO_ORIGIN',
  'CANCELLED',
];

// "NEW_ORDER" -> "New Order"
export function formatStatus(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// Badge classes (bg + text). Unknown statuses fall back to slate via getStatusColor().
export const STATUS_COLORS: Record<string, string> = {
  NEW_ORDER:                 'bg-slate-100 text-slate-600',
  PENDING_COD_CONFIRMATION:  'bg-amber-100 text-amber-700',
  COD_ORDER_CONFIRMED:       'bg-sky-100 text-sky-700',
  VERIFICATION_PENDING:      'bg-amber-100 text-amber-700',
  QC_ACCEPTED:               'bg-sky-100 text-sky-700',
  ORDER_PACKED:              'bg-sky-100 text-sky-700',
  INVOICES_PRINTED:          'bg-sky-100 text-sky-700',
  MANIFEST_GENERATED:        'bg-indigo-100 text-indigo-700',
  ORDER_SHIPPED:             'bg-blue-100 text-blue-700',
  AWB_ACTIVATED:             'bg-blue-100 text-blue-700',
  DELIVERY_ATTEMPTED:        'bg-teal-100 text-teal-700',
  DELIVERED:                 'bg-green-100 text-green-700',
  FAILED_DELIVERY_ATTEMPTED: 'bg-red-100 text-red-600',
  RTO_IN_TRANSIT:            'bg-orange-100 text-orange-700',
  RETURNED_TO_ORIGIN:        'bg-orange-100 text-orange-700',
  CANCELLED:                 'bg-red-100 text-red-600',
};

// Ring variant for the timeline badges.
export const STATUS_COLORS_RING: Record<string, string> = {
  NEW_ORDER:                 'bg-slate-100 text-slate-600 ring-slate-200',
  PENDING_COD_CONFIRMATION:  'bg-amber-100 text-amber-700 ring-amber-200',
  COD_ORDER_CONFIRMED:       'bg-sky-100 text-sky-700 ring-sky-200',
  VERIFICATION_PENDING:      'bg-amber-100 text-amber-700 ring-amber-200',
  QC_ACCEPTED:               'bg-sky-100 text-sky-700 ring-sky-200',
  ORDER_PACKED:              'bg-sky-100 text-sky-700 ring-sky-200',
  INVOICES_PRINTED:          'bg-sky-100 text-sky-700 ring-sky-200',
  MANIFEST_GENERATED:        'bg-indigo-100 text-indigo-700 ring-indigo-200',
  ORDER_SHIPPED:             'bg-blue-100 text-blue-700 ring-blue-200',
  AWB_ACTIVATED:             'bg-blue-100 text-blue-700 ring-blue-200',
  DELIVERY_ATTEMPTED:        'bg-teal-100 text-teal-700 ring-teal-200',
  DELIVERED:                 'bg-green-100 text-green-700 ring-green-200',
  FAILED_DELIVERY_ATTEMPTED: 'bg-red-100 text-red-600 ring-red-200',
  RTO_IN_TRANSIT:            'bg-orange-100 text-orange-700 ring-orange-200',
  RETURNED_TO_ORIGIN:        'bg-orange-100 text-orange-700 ring-orange-200',
  CANCELLED:                 'bg-red-100 text-red-600 ring-red-200',
};

export const STATUS_DOT: Record<string, string> = {
  NEW_ORDER:                 'bg-slate-400',
  PENDING_COD_CONFIRMATION:  'bg-amber-500',
  COD_ORDER_CONFIRMED:       'bg-sky-500',
  VERIFICATION_PENDING:      'bg-amber-500',
  QC_ACCEPTED:               'bg-sky-500',
  ORDER_PACKED:              'bg-sky-500',
  INVOICES_PRINTED:          'bg-sky-500',
  MANIFEST_GENERATED:        'bg-indigo-500',
  ORDER_SHIPPED:             'bg-blue-500',
  AWB_ACTIVATED:             'bg-blue-500',
  DELIVERY_ATTEMPTED:        'bg-teal-500',
  DELIVERED:                 'bg-green-500',
  FAILED_DELIVERY_ATTEMPTED: 'bg-red-500',
  RTO_IN_TRANSIT:            'bg-orange-500',
  RETURNED_TO_ORIGIN:        'bg-orange-500',
  CANCELLED:                 'bg-red-500',
};

export const getStatusColor = (s: string) => STATUS_COLORS[s] ?? 'bg-slate-100 text-slate-600';
export const getStatusColorRing = (s: string) => STATUS_COLORS_RING[s] ?? 'bg-slate-100 text-slate-600 ring-slate-200';
export const getStatusDot = (s: string) => STATUS_DOT[s] ?? 'bg-slate-400';
