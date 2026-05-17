'use client';

import { useState, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { X, Upload, Download, CheckCircle, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listClients } from '@/services/clientService';
import { bulkUploadOrders, adminBulkUploadOrders, type BulkUploadResult } from '@/services/orderService';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';

// Column definitions (used for the column reference chips in the UI)
const COLUMNS = [
  { key: 'recipient_name',  label: 'Recipient Name',   required: true  },
  { key: 'recipient_phone', label: 'Phone',            required: true  },
  { key: 'address_line1',   label: 'Address Line 1',   required: true  },
  { key: 'address_line2',   label: 'Address Line 2',   required: false },
  { key: 'city',            label: 'City',             required: true  },
  { key: 'state',           label: 'State',            required: true  },
  { key: 'pincode',         label: 'Pincode',          required: true  },
  { key: 'weight_grams',    label: 'Weight (g)',       required: true  },
  { key: 'order_type',      label: 'Order Type',       required: true  },
  { key: 'order_amount',    label: 'Order Amount (₹)', required: true  },
  { key: 'description',     label: 'Description',      required: false },
  { key: 'cod_amount',      label: 'COD Amount (₹)',   required: false },
  { key: 'notes',           label: 'Notes',            required: false },
];

const HEADERS = COLUMNS.map((c) => c.key);

// Three sample rows covering prepaid, COD, and a minimal order
const SAMPLE_ROWS = [
  {
    recipient_name:  'Rahul Sharma',
    recipient_phone: '9876543210',
    address_line1:   'Flat 4B, Sunflower Apartments',
    address_line2:   'Near City Mall',
    city:            'Bengaluru',
    state:           'Karnataka',
    pincode:         '560001',
    weight_grams:    500,
    order_type:      'prepaid',
    order_amount:    1299,
    description:     'Mobile phone',
    cod_amount:      0,
    notes:           'Handle with care',
  },
  {
    recipient_name:  'Priya Gupta',
    recipient_phone: '9123456789',
    address_line1:   '12, Lajpat Nagar Market',
    address_line2:   'Block C, 2nd Floor',
    city:            'New Delhi',
    state:           'Delhi',
    pincode:         '110024',
    weight_grams:    1200,
    order_type:      'cod',
    order_amount:    850,
    description:     'Clothing',
    cod_amount:      850,
    notes:           '',
  },
  {
    recipient_name:  'Amit Verma',
    recipient_phone: '8765432109',
    address_line1:   '7, Saraswati Nagar',
    address_line2:   '',
    city:            'Jaipur',
    state:           'Rajasthan',
    pincode:         '302001',
    weight_grams:    300,
    order_type:      'prepaid',
    order_amount:    499,
    description:     'Books',
    cod_amount:      0,
    notes:           'Leave at door if not home',
  },
];

function downloadSample() {
  const ws = XLSX.utils.json_to_sheet(SAMPLE_ROWS, { header: HEADERS });

  // Set column widths
  ws['!cols'] = HEADERS.map(() => ({ wch: 22 }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Orders');
  XLSX.writeFile(wb, 'bulk_orders_sample.xlsx');
}

interface Props {
  mode: 'client' | 'admin';
  preselectedClientId?: string;
  preselectedClientName?: string;
  onClose: () => void;
}

export function BulkUploadModal({ mode, preselectedClientId, preselectedClientName, onClose }: Props) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState(preselectedClientId ?? '');
  const [result, setResult] = useState<BulkUploadResult | null>(null);

  const { data: clientsData } = useQuery({
    queryKey: ['clients-for-bulk'],
    queryFn: () => listClients({ limit: 100 }),
    enabled: mode === 'admin' && !preselectedClientId,
  });

  const filteredClients = (clientsData?.data ?? []).filter((c) =>
    clientSearch === '' ||
    c.name?.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.email.toLowerCase().includes(clientSearch.toLowerCase()),
  );

  const mutation = useMutation({
    mutationFn: (f: File) =>
      mode === 'admin'
        ? adminBulkUploadOrders(selectedClientId, f)
        : bulkUploadOrders(f),
    onSuccess: (data) => {
      setResult(data);
      if (data.successCount > 0) {
        queryClient.invalidateQueries({ queryKey: mode === 'admin' ? ['admin-orders'] : ['my-orders'] });
        toast.success(`${data.successCount} order${data.successCount > 1 ? 's' : ''} created successfully`);
      }
      if (data.failedCount > 0) {
        toast.error(`${data.failedCount} row${data.failedCount > 1 ? 's' : ''} had errors`);
      }
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const handleFile = useCallback((f: File) => {
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) {
      toast.error('Only .xlsx, .xls, or .csv files are allowed');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error('File must not exceed 10 MB');
      return;
    }
    setFile(f);
    setResult(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  }, [handleFile]);

  const canSubmit = file && (mode === 'client' || selectedClientId);

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="w-full max-w-xl bg-white shadow-xl flex flex-col h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Bulk Upload Orders</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="flex-1 px-6 py-5 space-y-5">
          {/* Sample download */}
          <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-100 rounded-lg">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <FileSpreadsheet size={16} className="flex-shrink-0" />
              <span>Download the sample file to see the required column format.</span>
            </div>
            <button
              onClick={downloadSample}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors flex-shrink-0"
            >
              <Download size={13} />
              Sample
            </button>
          </div>

          {/* Column reference */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Required columns</p>
            <div className="flex flex-wrap gap-1.5">
              {COLUMNS.map((col) => (
                <span
                  key={col.key}
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-xs font-medium ${
                    col.required ? 'bg-gray-100 text-gray-700' : 'bg-gray-50 text-gray-400'
                  }`}
                >
                  {col.label}
                  {col.required && <span className="text-red-400 ml-0.5">*</span>}
                </span>
              ))}
            </div>
          </div>

          {/* Admin: client selector */}
          {mode === 'admin' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
              {preselectedClientId ? (
                <div className="px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                  {preselectedClientName}
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand mb-2"
                  />
                  <select
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                  >
                    <option value="">— Select a client —</option>
                    {filteredClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name ?? c.email} ({c.email})
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}

          {/* File drop zone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload File</label>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center gap-2 h-36 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                dragging ? 'border-brand bg-orange-50' : 'border-gray-300 hover:border-gray-400 bg-gray-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />
              {file ? (
                <>
                  <FileSpreadsheet size={28} className="text-brand" />
                  <p className="text-sm font-medium text-gray-700">{file.name}</p>
                  <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(0)} KB · Click to change</p>
                </>
              ) : (
                <>
                  <Upload size={28} className="text-gray-400" />
                  <p className="text-sm text-gray-600">Drag & drop or <span className="text-brand font-medium">browse</span></p>
                  <p className="text-xs text-gray-400">.xlsx, .xls, .csv — max 10 MB, 1,000 rows</p>
                </>
              )}
            </div>
          </div>

          {/* Results */}
          {result && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-sm text-green-700">
                  <CheckCircle size={16} />
                  <span><span className="font-semibold">{result.successCount}</span> created</span>
                </div>
                {result.failedCount > 0 && (
                  <div className="flex items-center gap-1.5 text-sm text-red-600">
                    <AlertCircle size={16} />
                    <span><span className="font-semibold">{result.failedCount}</span> failed</span>
                  </div>
                )}
              </div>

              {result.failed.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-red-100 bg-red-50">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-red-100 text-left">
                        <th className="px-3 py-2 font-medium text-red-700 w-16">Row</th>
                        <th className="px-3 py-2 font-medium text-red-700">Errors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.failed.map((f) => (
                        <tr key={f.row} className="border-b border-red-50">
                          <td className="px-3 py-2 text-red-600 font-medium">{f.row}</td>
                          <td className="px-3 py-2 text-red-600">{f.errors.join('; ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            {result ? 'Close' : 'Cancel'}
          </Button>
          {!result && (
            <Button
              type="button"
              className="flex-1"
              loading={mutation.isPending}
              disabled={!canSubmit || mutation.isPending}
              onClick={() => { if (file && canSubmit) mutation.mutate(file); }}
            >
              Upload & Process
            </Button>
          )}
          {result && result.failedCount > 0 && (
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => { setFile(null); setResult(null); }}
            >
              Upload Another
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
