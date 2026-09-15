'use client';

import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { X, Download, Upload, Loader2, CheckCircle2, AlertCircle, Globe } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { bulkUploadInternationalOrders, type IntlBulkResult } from '@/services/orderService';
import { listClients } from '@/services/clientService';
import { extractApiError } from '@/utils/apiError';

// Must match BULK_INTERNATIONAL_COLUMNS on the backend.
const COLUMNS = [
  'payment_mode', 'cod_amount', 'subtype',
  'shipper_name', 'shipper_line1', 'shipper_line2', 'shipper_city', 'shipper_state',
  'shipper_pincode', 'shipper_mobile', 'shipper_email', 'shipper_aadhaar',
  'consignee_name', 'consignee_line1', 'consignee_line2', 'consignee_city', 'consignee_state',
  'consignee_postal_code', 'consignee_country_iso2', 'consignee_mobile', 'consignee_email',
  'product_description', 'hsn_code', 'no_of_boxes', 'units', 'unit_price', 'weight_grams',
  'length_cm', 'width_cm', 'height_cm',
  'invoice_number', 'invoice_date', 'invoice_description', 'is_gst_invoice', 'lut_number',
  'has_dangerous_goods', 'sku', 'channel_name', 'notes',
];

const SAMPLE_ROW: Record<string, string | number> = {
  payment_mode: 'prepaid', cod_amount: 0, subtype: 'CSB-IV',
  shipper_name: 'Acme Exports', shipper_line1: '12 Industrial Area', shipper_line2: '', shipper_city: 'New Delhi',
  shipper_state: 'Delhi', shipper_pincode: '110001', shipper_mobile: '9999999999', shipper_email: 'ops@acme.com',
  shipper_aadhaar: '123456789012',
  consignee_name: 'John Buyer', consignee_line1: '5 Market St', consignee_line2: '', consignee_city: 'Berlin',
  consignee_state: '', consignee_postal_code: '10115', consignee_country_iso2: 'DE', consignee_mobile: '+49 30 1234567',
  consignee_email: 'john@buyer.com',
  product_description: 'Cotton scarves', hsn_code: '6214', no_of_boxes: 1, units: 10, unit_price: 250, weight_grams: 800,
  length_cm: 30, width_cm: 20, height_cm: 15,
  invoice_number: 'INV-1001', invoice_date: '2026-09-13', invoice_description: 'Apparel', is_gst_invoice: 'yes',
  lut_number: '', has_dangerous_goods: 'no', sku: 'SKU-1', channel_name: 'Web', notes: '',
};

function downloadSample() {
  const ws = XLSX.utils.json_to_sheet([SAMPLE_ROW], { header: COLUMNS });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'International Orders');
  XLSX.writeFile(wb, 'international_orders_sample.xlsx');
}

interface Props {
  mode: 'client' | 'admin';
  onClose: () => void;
}

export function IntlBulkUploadModal({ mode, onClose }: Props) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [clientId, setClientId] = useState('');
  const [result, setResult] = useState<IntlBulkResult | null>(null);

  const { data: clients } = useQuery({
    queryKey: ['clients-for-intl-bulk'],
    queryFn: () => listClients({ limit: 100 }),
    enabled: mode === 'admin',
  });

  const mutation = useMutation({
    mutationFn: () => bulkUploadInternationalOrders(file!, mode === 'admin' ? clientId : undefined),
    onSuccess: (res) => {
      setResult(res);
      queryClient.invalidateQueries({ queryKey: mode === 'admin' ? ['admin-orders'] : ['my-orders'] });
      if (res.successCount) toast.success(`${res.successCount} draft order(s) created`);
      else if (res.failedCount) toast.error(`${res.failedCount} row(s) failed`);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const canSubmit = !!file && (mode === 'client' || !!clientId) && !mutation.isPending;

  function chooseFile(f: File | null) {
    if (f && !/\.(xlsx|xls|csv|numbers)$/i.test(f.name)) {
      toast.error('Please choose an .xlsx, .xls, .csv or .numbers file');
      return;
    }
    setFile(f);
    setResult(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <Globe size={16} className="text-brand" /> Bulk International Orders
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>

        <div className="space-y-5 p-5">
          <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            Each row creates one <b>draft</b> international order (single product). Documents, rate comparison and
            final submit are done per order afterward from the order&apos;s detail page.
          </p>

          {mode === 'admin' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Client *</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
                <option value="">Select a client…</option>
                {clients?.data?.map((c) => <option key={c.id} value={c.id}>{c.name || c.email}</option>)}
              </select>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-800">1. Download the template</p>
            <p className="mt-0.5 text-xs text-gray-500">39 columns, one sample row. Fill one order per row.</p>
            <Button variant="outline" onClick={downloadSample} className="mt-3 flex items-center gap-2">
              <Download size={15} /> Download sample (XLSX)
            </Button>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-800">2. Upload the filled file</p>
            <p className="mt-0.5 text-xs text-gray-500">Max 1,000 rows. .xlsx / .xls / .csv / .numbers</p>
            <div className="mt-3 flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:border-brand hover:text-brand">
                <Upload size={15} />
                {file ? file.name : 'Choose file'}
                <input type="file" className="hidden" onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} />
              </label>
              <Button onClick={() => mutation.mutate()} disabled={!canSubmit} className="flex items-center gap-2">
                {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                Create drafts
              </Button>
            </div>
          </div>

          {result && (
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="flex-1 rounded-lg bg-green-50 px-4 py-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-green-700"><CheckCircle2 size={14} /> Created</p>
                  <p className="mt-0.5 text-2xl font-semibold text-green-800">{result.successCount}</p>
                </div>
                <div className="flex-1 rounded-lg bg-red-50 px-4 py-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-red-700"><AlertCircle size={14} /> Failed</p>
                  <p className="mt-0.5 text-2xl font-semibold text-red-800">{result.failedCount}</p>
                </div>
              </div>

              {result.created.length > 0 && (
                <div className="rounded-lg border border-gray-200">
                  <p className="border-b border-gray-100 px-3 py-2 text-xs font-medium text-gray-500">Created drafts</p>
                  <ul className="max-h-40 overflow-y-auto divide-y divide-gray-50 text-xs">
                    {result.created.map((c) => (
                      <li key={c.row} className="flex justify-between px-3 py-1.5">
                        <span className="font-medium text-gray-700">{c.orderNumber}</span>
                        <span className="text-gray-500">{c.recipientName} · {c.country}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.failed.length > 0 && (
                <div className="rounded-lg border border-red-200">
                  <p className="border-b border-red-100 px-3 py-2 text-xs font-medium text-red-600">Failed rows</p>
                  <ul className="max-h-40 overflow-y-auto divide-y divide-red-50 text-xs">
                    {result.failed.map((f) => (
                      <li key={f.row} className="px-3 py-1.5">
                        <span className="font-medium text-gray-700">Row {f.row}</span>
                        <span className="text-red-600"> — {f.errors.join('; ')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-gray-100 px-5 py-3">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}
