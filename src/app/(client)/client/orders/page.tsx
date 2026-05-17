'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Upload, X, ChevronLeft, ChevronRight, Package, ChevronUp, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { createOrder, listMyOrders } from '@/services/orderService';
import { MultiSelectDropdown } from '@/components/ui/MultiSelectDropdown';
import type { MultiSelectOption } from '@/components/ui/MultiSelectDropdown';
import { createOrderSchema, type CreateOrderFormValues } from '@/types/order';
import { OrderFormFields } from '@/components/orders/OrderFormFields';
import { BulkUploadModal } from '@/components/orders/BulkUploadModal';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';

const STATUS_COLORS: Record<string, string> = {
  created:          'bg-slate-100 text-slate-600',
  manifested:       'bg-slate-100 text-slate-600',
  picked_up:        'bg-sky-100 text-sky-700',
  in_transit:       'bg-sky-100 text-sky-700',
  out_for_delivery: 'bg-amber-100 text-amber-700',
  delivered:        'bg-green-100 text-green-700',
  rto_initiated:    'bg-orange-100 text-orange-700',
  rto_in_transit:   'bg-orange-100 text-orange-700',
  rto_delivered:    'bg-orange-100 text-orange-700',
  cancelled:        'bg-red-100 text-red-600',
  exception:        'bg-red-100 text-red-600',
};

function formatStatus(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ClientOrdersPage() {
  const [page, setPage]                   = useState(1);
  const [showForm, setShowForm]           = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [paymentModes, setPaymentModes]   = useState<string[]>([]);
  const [sources, setSources]             = useState<string[]>([]);
  const [minAmount, setMinAmount]         = useState('');
  const [maxAmount, setMaxAmount]         = useState('');
  const [fromDate, setFromDate]           = useState('');
  const [toDate, setToDate]               = useState('');
  const [sort, setSort]                   = useState<'desc' | 'asc'>('desc');

  const ORDER_TYPE_OPTIONS: MultiSelectOption[] = [
    { value: 'cod',     label: 'COD' },
    { value: 'prepaid', label: 'Prepaid' },
  ];
  const SOURCE_OPTIONS: MultiSelectOption[] = [
    { value: 'admin',  label: 'By Admin' },
    { value: 'client', label: 'Self' },
  ];

  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const kycApproved = user?.status === 'approved';

  const params = {
    page,
    limit: 10,
    paymentMode: paymentModes.length > 0 && paymentModes.length < ORDER_TYPE_OPTIONS.length
      ? paymentModes.join(',')
      : undefined,
    source: sources.length > 0 && sources.length < SOURCE_OPTIONS.length
      ? sources.join(',')
      : undefined,
    minAmount: minAmount ? Number(minAmount) : undefined,
    maxAmount: maxAmount ? Number(maxAmount) : undefined,
    fromDate:  fromDate  || undefined,
    toDate:    toDate    || undefined,
    sort,
  };

  const { data, isLoading, isError } = useQuery({
    queryKey:        ['my-orders', params],
    queryFn:         () => listMyOrders(params),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (data && page < data.meta.totalPages) {
      const nextParams = { ...params, page: page + 1 };
      queryClient.prefetchQuery({
        queryKey: ['my-orders', nextParams],
        queryFn:  () => listMyOrders(nextParams),
      });
    }
  }, [data, page, queryClient]);

  const form = useForm<CreateOrderFormValues>({
    resolver: zodResolver(createOrderSchema) as never,
    defaultValues: { paymentMode: 'prepaid', orderAmount: 0, codAmount: 0 },
  });

  const mutation = useMutation({
    mutationFn: (data: CreateOrderFormValues) => createOrder(data),
    onSuccess: (order) => {
      toast.success(`Order ${order.orderNumber} created!`);
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      form.reset({ paymentMode: 'prepaid', orderAmount: 0, codAmount: 0 });
      setShowForm(false);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const hasActiveFilters = paymentModes.length > 0 || sources.length > 0 || minAmount || maxAmount || fromDate || toDate;

  function clearFilters() {
    setPaymentModes([]); setSources([]);
    setMinAmount(''); setMaxAmount('');
    setFromDate(''); setToDate(''); setPage(1);
  }

  function handleFilterChange(setter: (v: string) => void) {
    return (v: string) => { setter(v); setPage(1); };
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">My Orders</h1>
          <p className="mt-1 text-sm text-gray-500">Track and manage your shipments.</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {!kycApproved && (
            <span className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              KYC approval required to place orders
            </span>
          )}
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowBulkModal(true)} disabled={!kycApproved} className="flex items-center gap-2 flex-1 sm:flex-none justify-center">
              <Upload size={15} />
              Bulk Upload
            </Button>
            <Button onClick={() => setShowForm(true)} disabled={!kycApproved} className="flex items-center gap-2 flex-1 sm:flex-none justify-center">
              <Plus size={15} />
              Create Order
            </Button>
          </div>
        </div>
      </div>

      {showBulkModal && <BulkUploadModal mode="client" onClose={() => setShowBulkModal(false)} />}

      {/* Create Order Slide-in Panel */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="w-full max-w-lg bg-white shadow-xl flex flex-col h-full overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">New Order</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="flex-1 flex flex-col">
              <div className="flex-1 px-6 py-5">
                <OrderFormFields form={form as unknown as import('react-hook-form').UseFormReturn<import('react-hook-form').FieldValues, any, any>} />
              </div>
              <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" loading={mutation.isPending} className="flex-1">Place Order</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-4 py-3 px-4 bg-gray-50 rounded-xl border border-gray-100 overflow-x-auto">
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

        {/* Clear */}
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

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="border-b border-gray-100 text-left">
                <th className="px-5 py-3.5 font-medium text-gray-500">Order #</th>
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
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))}
              {isError && (
                <tr><td colSpan={8} className="px-5 py-10 text-center text-sm text-red-500">Failed to load. Please refresh.</td></tr>
              )}
              {!isLoading && !isError && data?.data.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <Package size={32} className="mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-400">No orders match your filters.</p>
                  </td>
                </tr>
              )}
              {!isLoading && data?.data.map((order) => (
                <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4 font-medium text-gray-900">{order.orderNumber}</td>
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
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 ring-1 ring-amber-200">By Admin</span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">Self</span>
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
