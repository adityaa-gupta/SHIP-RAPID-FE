'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { ROUTES } from '@/constants/routes';
import { Plus, Upload, Download, ChevronLeft, ChevronRight, Package, ChevronUp, ChevronDown, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminListOrders } from '@/services/orderService';
import { Button } from '@/components/ui/Button';
import { PlaceOrderModal } from './PlaceOrderModal';
import { BulkUploadModal } from '@/components/orders/BulkUploadModal';
import { BulkStatusModal } from '@/components/orders/BulkStatusModal';
import { IntlBulkUploadModal } from '@/components/orders/IntlBulkUploadModal';
import { ListChecks } from 'lucide-react';
import { downloadCsv } from '@/utils/downloadCsv';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import { MultiSelectDropdown } from '@/components/ui/MultiSelectDropdown';
import type { MultiSelectOption } from '@/components/ui/MultiSelectDropdown';
import { STATUS_COLORS, formatStatus } from '@/constants/orderStatus';
import { useCan } from '@/hooks/useCan';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const ORDER_TYPE_OPTIONS: MultiSelectOption[] = [
  { value: 'cod',     label: 'COD' },
  { value: 'prepaid', label: 'Prepaid' },
];

const SOURCE_OPTIONS: MultiSelectOption[] = [
  { value: 'admin',  label: 'Admin' },
  { value: 'client', label: 'Client' },
];

export default function AdminOrdersPage() {
  const router = useRouter();
  const can = useCan();
  const [page, setPage]                     = useState(1);
  const [statusFilter, setStatusFilter]     = useState('');
  const [paymentModes, setPaymentModes]     = useState<string[]>([]);
  const [sources, setSources]               = useState<string[]>([]);
  const [minAmount, setMinAmount]           = useState('');
  const [maxAmount, setMaxAmount]           = useState('');
  const [fromDate, setFromDate]             = useState('');
  const [toDate, setToDate]                 = useState('');
  const [sort, setSort]                     = useState<'desc' | 'asc'>('desc');
  const [showModal, setShowModal]           = useState(false);
  const [showBulkModal, setShowBulkModal]   = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showIntlBulk, setShowIntlBulk] = useState(false);
  const [exporting, setExporting]           = useState(false);

  const queryClient = useQueryClient();

  const params = {
    page,
    limit:       10,
    status:      statusFilter || undefined,
    paymentMode: paymentModes.length > 0 && paymentModes.length < ORDER_TYPE_OPTIONS.length
      ? paymentModes.join(',')
      : undefined,
    source: sources.length > 0 && sources.length < SOURCE_OPTIONS.length
      ? sources.join(',')
      : undefined,
    minAmount:   minAmount  ? Number(minAmount)  : undefined,
    maxAmount:   maxAmount  ? Number(maxAmount)  : undefined,
    fromDate:    fromDate   || undefined,
    toDate:      toDate     || undefined,
    sort,
  };

  const { data, isLoading, isError } = useQuery({
    queryKey:        ['admin-orders', params],
    queryFn:         () => adminListOrders(params),
    placeholderData: keepPreviousData,
  });

  // Prefetch the next page so clicking "Next" is instant
  useEffect(() => {
    if (data && page < data.meta.totalPages) {
      const nextParams = { ...params, page: page + 1 };
      queryClient.prefetchQuery({
        queryKey: ['admin-orders', nextParams],
        queryFn:  () => adminListOrders(nextParams),
      });
    }
  }, [data, page, queryClient]);

  const hasActiveFilters = paymentModes.length > 0 || sources.length > 0 || minAmount || maxAmount || fromDate || toDate;

  function clearFilters() {
    setPaymentModes([]);
    setSources([]);
    setMinAmount('');
    setMaxAmount('');
    setFromDate('');
    setToDate('');
    setPage(1);
  }

  function handleFilterChange(setter: (v: string) => void) {
    return (v: string) => { setter(v); setPage(1); };
  }

  async function handleExport() {
    setExporting(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await downloadCsv(API_ENDPOINTS.ADMIN_ORDERS.EXPORT, `orders-${date}.csv`, {
        status:      statusFilter || undefined,
        paymentMode: paymentModes.length > 0 && paymentModes.length < ORDER_TYPE_OPTIONS.length
          ? paymentModes.join(',')
          : undefined,
        source: sources.length > 0 && sources.length < SOURCE_OPTIONS.length
          ? sources.join(',')
          : undefined,
        minAmount:   minAmount || undefined,
        maxAmount:   maxAmount || undefined,
        fromDate:    fromDate  || undefined,
        toDate:      toDate    || undefined,
      });
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>
          <p className="mt-1 text-sm text-gray-500">All shipment orders across clients.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {can('orders.export') && (<Button variant="outline" onClick={handleExport} disabled={exporting} className="flex items-center gap-2">
            <Download size={15} />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>)}
          {can('orders.create') && (<Button variant="outline" onClick={() => setShowBulkModal(true)} className="flex items-center gap-2">
            <Upload size={15} />
            Bulk Upload
          </Button>)}
          {can('orders.update_status') && (<Button variant="outline" onClick={() => setShowStatusModal(true)} className="flex items-center gap-2">
            <ListChecks size={15} />
            Bulk Status
          </Button>)}
          {can('orders.create') && (<Button variant="outline" onClick={() => setShowIntlBulk(true)} className="flex items-center gap-2">
            <Upload size={15} />
            Intl Bulk
          </Button>)}
          {can('orders.create') && (<Button variant="outline" onClick={() => router.push(ROUTES.ADMIN_ORDER_INTERNATIONAL_NEW)} className="flex items-center gap-2">
            International
          </Button>)}
          {can('orders.create') && (<Button onClick={() => setShowModal(true)} className="flex items-center gap-2">
            <Plus size={15} />
            Place Order
          </Button>)}
        </div>
      </div>

      {showModal && <PlaceOrderModal onClose={() => setShowModal(false)} />}
      {showBulkModal && <BulkUploadModal mode="admin" onClose={() => setShowBulkModal(false)} />}
      {showStatusModal && <BulkStatusModal onClose={() => setShowStatusModal(false)} />}
      {showIntlBulk && <IntlBulkUploadModal mode="admin" onClose={() => setShowIntlBulk(false)} />}

      {/* Status filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {['', 'NEW_ORDER', 'MANIFEST_GENERATED', 'ORDER_SHIPPED', 'AWB_ACTIVATED', 'DELIVERY_ATTEMPTED', 'RTO_IN_TRANSIT'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              statusFilter === s ? 'bg-brand text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s === '' ? 'All' : formatStatus(s)}
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-4 py-3 px-4 bg-white rounded-xl border border-gray-200">
        {/* Order Type */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1.5">Order Type</p>
          <MultiSelectDropdown
            options={ORDER_TYPE_OPTIONS}
            selected={paymentModes}
            onChange={(v) => { setPaymentModes(v); setPage(1); }}
            placeholder="All"
          />
        </div>

        {/* Source */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1.5">Source</p>
          <MultiSelectDropdown
            options={SOURCE_OPTIONS}
            selected={sources}
            onChange={(v) => { setSources(v); setPage(1); }}
            placeholder="All"
          />
        </div>

        {/* Amount range */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1.5">Order Amount (₹)</p>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder="Min"
              value={minAmount}
              onChange={(e) => handleFilterChange(setMinAmount)(e.target.value)}
              className="w-24 h-8 px-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white"
            />
            <span className="text-gray-400 text-xs">–</span>
            <input
              type="number"
              placeholder="Max"
              value={maxAmount}
              onChange={(e) => handleFilterChange(setMaxAmount)(e.target.value)}
              className="w-24 h-8 px-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white"
            />
          </div>
        </div>

        {/* Date range */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1.5">Date Range</p>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleFilterChange(setFromDate)(e.target.value)}
              className="h-8 px-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white"
            />
            <span className="text-gray-400 text-xs">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => handleFilterChange(setToDate)(e.target.value)}
              className="h-8 px-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white"
            />
          </div>
        </div>

        {/* Clear filters */}
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 h-8 px-3 text-xs text-gray-500 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 transition-colors self-end"
          >
            <X size={12} />
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead>
              <tr className="border-b border-gray-100 text-left">
                <th className="px-5 py-3.5 font-medium text-gray-500">Order #</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Client</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Recipient</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Destination</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Weight</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Amount</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Source</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Status</th>
                <th className="px-5 py-3.5">
                  <button
                    onClick={() => { setSort((s) => s === 'desc' ? 'asc' : 'desc'); setPage(1); }}
                    className="flex items-center gap-1 font-medium text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    Date
                    {sort === 'desc' ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading && Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {Array.from({ length: 9 }).map((_, j) => (
                    <td key={j} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))}
              {isError && (
                <tr><td colSpan={9} className="px-5 py-10 text-center text-sm text-red-500">Failed to load. Please refresh.</td></tr>
              )}
              {!isLoading && !isError && data?.data.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-16 text-center">
                    <Package size={32} className="mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-400">No orders match your filters.</p>
                  </td>
                </tr>
              )}
              {!isLoading && data?.data.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => router.push(ROUTES.ADMIN_ORDER_DETAIL(order.id))}
                  className="border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-4 font-medium text-gray-900">{order.orderNumber}</td>
                  <td className="px-5 py-4 text-gray-600">
                    <div>{order.client?.name ?? '—'}</div>
                    <div className="text-xs text-gray-400">{order.client?.email}</div>
                  </td>
                  <td className="px-5 py-4 text-gray-700">
                    <div>{order.recipient.name}</div>
                    <div className="text-xs text-gray-400">{order.recipient.phone}</div>
                  </td>
                  <td className="px-5 py-4 text-gray-600">{order.recipient.address.city}, {order.recipient.address.state}</td>
                  <td className="px-5 py-4 text-gray-600">{order.package.weightGrams}g</td>
                  <td className="px-5 py-4 text-gray-600">
                    <div>₹{order.orderAmount}</div>
                    {order.codAmount > 0 && <div className="text-xs text-gray-400">COD ₹{order.codAmount}</div>}
                  </td>
                  <td className="px-5 py-4">
                    {order.placedByAdmin ? (
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 ring-1 ring-amber-200">Admin</span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">Client</span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {formatStatus(order.status)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-gray-500">{formatDate(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && data.meta.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <span>{(page - 1) * data.meta.limit + 1}–{Math.min(page * data.meta.limit, data.meta.total)} of {data.meta.total}</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronLeft size={16} /></button>
              <span className="px-3">Page {page} of {data.meta.totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))} disabled={page === data.meta.totalPages} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
