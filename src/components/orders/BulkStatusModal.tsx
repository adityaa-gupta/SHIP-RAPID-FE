'use client';

import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { X, Download, Upload, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { adminBulkUpdateStatus, adminListOrders, type BulkStatusResult } from '@/services/orderService';
import { ORDER_STATUSES, formatStatus } from '@/constants/orderStatus';
import { extractApiError } from '@/utils/apiError';

const HEADERS = ['order_number', 'status', 'note'];

export function BulkStatusModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [result, setResult] = useState<BulkStatusResult | null>(null);

  // Download the current orders as an editable template (order_number + current status).
  async function handleDownload() {
    setDownloading(true);
    try {
      const { data } = await adminListOrders({ page: 1, limit: 1000, sort: 'desc' });
      const rows = data.map((o) => ({
        order_number: o.orderNumber,
        status:       o.status,
        note:         '',
      }));
      const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ order_number: '', status: '', note: '' }], { header: HEADERS });
      const wb = XLSX.utils.book_new();
      // A second sheet listing the allowed status values for reference.
      const ref = XLSX.utils.aoa_to_sheet([['Allowed status values'], ...ORDER_STATUSES.map((s) => [s])]);
      XLSX.utils.book_append_sheet(wb, ws, 'Orders');
      XLSX.utils.book_append_sheet(wb, ref, 'Status values');
      XLSX.writeFile(wb, `order_status_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setDownloading(false);
    }
  }

  const mutation = useMutation({
    mutationFn: () => adminBulkUpdateStatus(file!),
    onSuccess: (res) => {
      setResult(res);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      if (res.successCount) toast.success(`${res.successCount} order(s) updated`);
      else if (res.failedCount) toast.error(`${res.failedCount} row(s) failed`);
      else toast.info('No status changes to apply');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">Bulk Update Order Status</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>

        <div className="space-y-5 p-5">
          {/* Step 1 — download */}
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-800">1. Download your orders</p>
            <p className="mt-0.5 text-xs text-gray-500">
              Exports up to 1,000 orders with their current status. Edit the <code className="text-gray-700">status</code> column
              (and an optional <code className="text-gray-700">note</code>), then re-upload.
            </p>
            <Button variant="outline" onClick={handleDownload} loading={downloading} className="mt-3 flex items-center gap-2">
              <Download size={15} /> Download orders (XLSX)
            </Button>
          </div>

          {/* Step 2 — upload */}
          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-800">2. Upload the edited file</p>
            <p className="mt-0.5 text-xs text-gray-500">
              Columns: <code className="text-gray-700">order_number</code>, <code className="text-gray-700">status</code>, <code className="text-gray-700">note</code> (optional). Max 1,000 rows.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:border-brand hover:text-brand">
                <Upload size={15} />
                {file ? file.name : 'Choose file'}
                {/* No `accept` filter — macOS greys out valid .xlsx/.csv files
                    with extension/MIME filters, so we validate in JS instead. */}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (f && !/\.(xlsx|xls|csv|numbers)$/i.test(f.name)) {
                      toast.error('Please choose an .xlsx, .xls, .csv or .numbers file');
                      e.target.value = '';
                      return;
                    }
                    setFile(f);
                    setResult(null);
                  }}
                />
              </label>
              <Button onClick={() => mutation.mutate()} disabled={!file || mutation.isPending} className="flex items-center gap-2">
                {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                Update
              </Button>
            </div>
          </div>

          {/* Results */}
          {result && (
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="flex-1 rounded-lg bg-green-50 px-4 py-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-green-700"><CheckCircle2 size={14} /> Updated</p>
                  <p className="mt-0.5 text-2xl font-semibold text-green-800">{result.successCount}</p>
                </div>
                <div className="flex-1 rounded-lg bg-gray-50 px-4 py-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-gray-600">Unchanged</p>
                  <p className="mt-0.5 text-2xl font-semibold text-gray-700">{result.skippedCount}</p>
                </div>
                <div className="flex-1 rounded-lg bg-red-50 px-4 py-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-red-700"><AlertCircle size={14} /> Failed</p>
                  <p className="mt-0.5 text-2xl font-semibold text-red-800">{result.failedCount}</p>
                </div>
              </div>

              {result.updated.length > 0 && (
                <div className="rounded-lg border border-gray-200">
                  <p className="border-b border-gray-100 px-3 py-2 text-xs font-medium text-gray-500">Updated</p>
                  <ul className="max-h-40 overflow-y-auto divide-y divide-gray-50 text-xs">
                    {result.updated.map((u) => (
                      <li key={u.row} className="flex justify-between px-3 py-1.5">
                        <span className="font-medium text-gray-700">{u.orderNumber}</span>
                        <span className="text-gray-500">→ {formatStatus(u.status)}</span>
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
