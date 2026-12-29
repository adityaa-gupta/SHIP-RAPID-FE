'use client';

import { use, useState, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Save, Search, Plus, ToggleLeft, ToggleRight, Trash2, X, Pencil } from 'lucide-react';
import { deliveryTypeService } from '@/services/deliveryTypeService';
import type { UpdatePincodeData } from '@/services/deliveryTypeService';
import { extractApiError } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import type { DeliveryTypeRecord, ServiceablePincode, ServiceabilityType } from '@/types/deliveryType';
import { useCan } from '@/hooks/useCan';

type Tab = 'configuration' | 'delivery-codes';

// ── Configuration tab ─────────────────────────────────────────────────────────

function ConfigTab({ dt }: { dt: DeliveryTypeRecord }) {
  const queryClient = useQueryClient();
  const canUpdate = useCan()('delivery_types.update');
  const [maxWeight, setMaxWeight] = useState<string>(String(dt.config.maxWeightKg ?? ''));
  const [minWeight, setMinWeight] = useState<string>(String(dt.config.minWeightKg ?? ''));

  const saveMutation = useMutation({
    mutationFn: () => deliveryTypeService.updateConfig(dt.key, {
      maxWeightKg: maxWeight !== '' ? parseFloat(maxWeight) : null,
      minWeightKg: minWeight !== '' ? parseFloat(minWeight) : null,
    }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['delivery-type', dt.key], updated);
      queryClient.invalidateQueries({ queryKey: ['delivery-types'] });
      toast.success('Configuration saved');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-700">Weight Limits</h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Minimum Weight (kg)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={minWeight}
              onChange={e => setMinWeight(e.target.value)}
              disabled={!canUpdate}
              placeholder="e.g. 0.1"
              className="w-full h-10 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Maximum Weight (kg)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={maxWeight}
              onChange={e => setMaxWeight(e.target.value)}
              disabled={!canUpdate}
              placeholder="e.g. 30"
              className="w-full h-10 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
        </div>

        {canUpdate && (<button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-brand text-white rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity"
        >
          <Save size={14} />
          {saveMutation.isPending ? 'Saving…' : 'Save Configuration'}
        </button>)}
      </div>
    </div>
  );
}

// ── Delivery codes tab ─────────────────────────────────────────────────────────

function AddPincodeRow({ dtKey, onAdded }: { dtKey: string; onAdded: () => void }) {
  const [pincode, setPincode] = useState('');
  const [open, setOpen] = useState(false);

  const addMutation = useMutation({
    mutationFn: () => deliveryTypeService.addPincode(dtKey, pincode.trim()),
    onSuccess: () => {
      toast.success(`Pincode ${pincode} added`);
      setPincode('');
      setOpen(false);
      onAdded();
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-brand border border-dashed border-brand/40 rounded-lg hover:bg-orange-50 transition-colors"
      >
        <Plus size={14} /> Add Pincode
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="text"
        value={pincode}
        onChange={e => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        placeholder="6-digit pincode"
        maxLength={6}
        autoFocus
        onKeyDown={e => { if (e.key === 'Enter' && pincode.length === 6) addMutation.mutate(); if (e.key === 'Escape') setOpen(false); }}
        className="w-40 h-9 px-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
      />
      <button
        onClick={() => addMutation.mutate()}
        disabled={pincode.length !== 6 || addMutation.isPending}
        className="h-9 px-3 text-sm font-medium bg-brand text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {addMutation.isPending ? '…' : 'Add'}
      </button>
      <button onClick={() => setOpen(false)} className="h-9 w-9 flex items-center justify-center text-gray-400 hover:text-gray-600">
        <X size={14} />
      </button>
    </div>
  );
}

// ── Edit slide-in panel ────────────────────────────────────────────────────────

function EditPincodePanel({
  dtKey,
  record,
  onClose,
  onSaved,
}: {
  dtKey: string;
  record: ServiceablePincode;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [serviceability, setServiceability] = useState<ServiceabilityType>(record.serviceability ?? 'FM + LM');
  const [prepaid, setPrepaid]               = useState(record.prepaid ?? true);
  const [cod, setCod]                       = useState(record.cod ?? false);
  const [fmCenter, setFmCenter]             = useState(record.fmCenter ?? '');
  const [lmCenter, setLmCenter]             = useState(record.lmCenter ?? '');
  const [isActive, setIsActive]             = useState(record.isActive);

  const canDelete = useCan()('pincodes.delete');
  const saveMutation = useMutation({
    mutationFn: (data: UpdatePincodeData) => deliveryTypeService.updatePincode(dtKey, record.pincode, data),
    onSuccess: () => { toast.success(`Pincode ${record.pincode} updated`); onSaved(); onClose(); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const removeMutation = useMutation({
    mutationFn: () => deliveryTypeService.removePincode(dtKey, record.pincode),
    onSuccess: () => { toast.success(`Pincode ${record.pincode} removed`); onSaved(); onClose(); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/20" />
      {/* Panel */}
      <div
        className="relative z-50 w-full max-w-sm bg-white shadow-2xl flex flex-col h-full overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <p className="font-semibold text-gray-900 font-mono">{record.pincode}</p>
            <p className="text-xs text-gray-500 mt-0.5">{record.district || record.city || '—'}, {record.state}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-5 py-5 space-y-5">
          {/* Active toggle */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Active</span>
            <button
              type="button"
              onClick={() => setIsActive(v => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${isActive ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${isActive ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* Serviceability */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Serviceability</label>
            <select
              value={serviceability}
              onChange={e => setServiceability(e.target.value as ServiceabilityType)}
              className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand bg-white"
            >
              <option value="FM + LM">FM + LM (Pickup &amp; Delivery)</option>
              <option value="FM Only">FM Only (Pickup only)</option>
              <option value="LM Only">LM Only (Delivery only)</option>
            </select>
          </div>

          {/* Payment modes */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Payment Modes</label>
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={prepaid} onChange={e => setPrepaid(e.target.checked)} className="w-4 h-4 rounded accent-brand" />
                <span className="text-sm text-gray-700">Prepaid</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={cod} onChange={e => setCod(e.target.checked)} className="w-4 h-4 rounded accent-brand" />
                <span className="text-sm text-gray-700">COD (Cash on Delivery)</span>
              </label>
            </div>
          </div>

          {/* Hub centers */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">FM Hub (First Mile)</label>
              <input
                type="text"
                value={fmCenter}
                onChange={e => setFmCenter(e.target.value)}
                placeholder="e.g. Mumbai Hub"
                className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">LM Hub (Last Mile)</label>
              <input
                type="text"
                value={lmCenter}
                onChange={e => setLmCenter(e.target.value)}
                placeholder="e.g. Delhi Hub"
                className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex items-center gap-2">
          <button
            onClick={() => saveMutation.mutate({ isActive, serviceability, prepaid, cod, fmCenter, lmCenter })}
            disabled={saveMutation.isPending}
            className="flex-1 h-9 text-sm font-medium bg-brand text-white rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {saveMutation.isPending ? 'Saving…' : 'Save Changes'}
          </button>
          {canDelete && (<button
            onClick={() => removeMutation.mutate()}
            disabled={removeMutation.isPending}
            className="h-9 px-3 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-60 transition-colors"
            title="Remove from serviceability"
          >
            <Trash2 size={14} />
          </button>)}
        </div>
      </div>
    </div>
  );
}

// ── Pincode row ────────────────────────────────────────────────────────────────

const SERVICEABILITY_STYLES: Record<string, string> = {
  'FM + LM': 'bg-blue-50 text-blue-700',
  'FM Only': 'bg-amber-50 text-amber-700',
  'LM Only': 'bg-purple-50 text-purple-700',
};

function PincodeRow({
  dtKey,
  record,
  onChanged,
  onEdit,
}: {
  dtKey: string;
  record: ServiceablePincode;
  onChanged: () => void;
  onEdit: (r: ServiceablePincode) => void;
}) {
  const can = useCan();
  const toggleMutation = useMutation({
    mutationFn: () => deliveryTypeService.togglePincode(dtKey, record.pincode, !record.isActive),
    onSuccess:  () => { toast.success(`Pincode ${record.pincode} ${record.isActive ? 'deactivated' : 'activated'}`); onChanged(); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const removeMutation = useMutation({
    mutationFn: () => deliveryTypeService.removePincode(dtKey, record.pincode),
    onSuccess:  () => { toast.success(`Pincode ${record.pincode} removed`); onChanged(); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const svcLabel = record.serviceability ?? 'FM + LM';

  return (
    <tr
      className="border-b border-gray-50 hover:bg-gray-50/50 group cursor-pointer"
      onClick={() => { if (can('pincodes.update')) onEdit(record); }}
    >
      <td className="px-4 py-2.5 font-mono text-sm font-medium text-gray-900">{record.pincode}</td>
      <td className="px-4 py-2.5 text-sm text-gray-700">{record.district || record.city || '—'}</td>
      <td className="px-4 py-2.5 text-sm text-gray-500">{record.state || '—'}</td>
      <td className="px-4 py-2.5">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${SERVICEABILITY_STYLES[svcLabel] ?? 'bg-gray-100 text-gray-500'}`}>
          {svcLabel}
        </span>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1 text-xs">
          {record.prepaid && <span className="px-1.5 py-0.5 bg-green-50 text-green-700 rounded">Prepaid</span>}
          {record.cod     && <span className="px-1.5 py-0.5 bg-orange-50 text-orange-700 rounded">COD</span>}
          {!record.prepaid && !record.cod && <span className="text-gray-400">—</span>}
        </div>
      </td>
      <td className="px-4 py-2.5">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
          record.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
        }`}>
          {record.isActive ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {can('pincodes.update') && (<button
            onClick={() => onEdit(record)}
            className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
            title="Edit serviceability"
          >
            <Pencil size={13} />
          </button>)}
          {can('pincodes.update') && (<button
            onClick={() => toggleMutation.mutate()}
            disabled={toggleMutation.isPending}
            className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
            title={record.isActive ? 'Deactivate' : 'Activate'}
          >
            {record.isActive ? <ToggleRight size={15} className="text-green-600" /> : <ToggleLeft size={15} />}
          </button>)}
          {can('pincodes.delete') && (<button
            onClick={() => removeMutation.mutate()}
            disabled={removeMutation.isPending}
            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
            title="Remove from serviceability"
          >
            <Trash2 size={13} />
          </button>)}
        </div>
      </td>
    </tr>
  );
}

function DeliveryCodesTab({ dt }: { dt: DeliveryTypeRecord }) {
  const can = useCan();
  const [search, setSearch]         = useState('');
  const [statusFilter, setStatus]   = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage]             = useState(1);
  const searchDebounce              = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [editingRecord, setEditingRecord] = useState<ServiceablePincode | null>(null);

  const handleSearch = useCallback((val: string) => {
    setSearch(val);
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 350);
  }, []);

  const queryParams = {
    page,
    limit: 50,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['delivery-type-pincodes', dt.key, queryParams],
    queryFn:  () => deliveryTypeService.listPincodes(dt.key, queryParams),
  });

  const pincodes  = data?.data ?? [];
  const meta      = data?.meta;

  return (
    <div className="space-y-4">
      {/* Edit slide-in panel */}
      {editingRecord && (
        <EditPincodePanel
          dtKey={dt.key}
          record={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSaved={() => refetch()}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-wrap">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search pincode, city, state…"
            className="pl-9 pr-3 h-9 w-full sm:w-64 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => { setStatus(e.target.value as typeof statusFilter); setPage(1); }}
          className="h-9 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand bg-white"
        >
          <option value="all">All status</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>

        <div className="ml-auto">
          {can('pincodes.create') && <AddPincodeRow dtKey={dt.key} onAdded={() => { refetch(); }} />}
        </div>
      </div>

      {/* Count */}
      {meta && (
        <p className="text-xs text-gray-400">{meta.total.toLocaleString()} pincodes</p>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-gray-50">
            {[1,2,3,4,5].map(i => <div key={i} className="h-11 bg-gray-50 animate-pulse" />)}
          </div>
        ) : pincodes.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-gray-400">
              {debouncedSearch ? 'No pincodes match your search.' : 'No serviceable pincodes yet. Add one above.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Pincode</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">City</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">State</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Serviceability</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Payment</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {pincodes.map(p => (
                  <PincodeRow key={p.pincode} dtKey={dt.key} record={p} onChanged={() => refetch()} onEdit={setEditingRecord} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium hover:bg-gray-50 disabled:opacity-40 disabled:pointer-events-none"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))}
              disabled={page === meta.totalPages}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium hover:bg-gray-50 disabled:opacity-40 disabled:pointer-events-none"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DeliveryTypeDetailPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = use(params);
  const router  = useRouter();
  const [tab, setTab] = useState<Tab>('configuration');

  const { data: dt, isLoading } = useQuery({
    queryKey: ['delivery-type', key],
    queryFn:  () => deliveryTypeService.getByKey(key),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-gray-100 rounded-lg animate-pulse" />
        <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!dt) return null;

  const TABS: { id: Tab; label: string }[] = [
    { id: 'configuration', label: 'Configuration' },
    { id: 'delivery-codes', label: `Delivery Codes` },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push(ROUTES.ADMIN_DELIVERY_TYPES)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-gray-900">{dt.name}</h1>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${dt.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
              {dt.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">{dt.description}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-brand text-brand'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {tab === 'configuration' && <ConfigTab dt={dt} />}
      {tab === 'delivery-codes' && <DeliveryCodesTab dt={dt} />}
    </div>
  );
}
