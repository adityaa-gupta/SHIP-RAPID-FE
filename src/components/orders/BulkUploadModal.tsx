'use client';

import { useState, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { X, Upload, Download, CheckCircle, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listClients } from '@/services/clientService';
import { bulkUploadOrders, adminBulkUploadOrders, type BulkUploadResult, type BulkCreatedEntry } from '@/services/orderService';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';

type ColDef = { key: string; label: string; required: boolean };
type BulkVertical = 'b2b' | 'b2c' | 'international';

const COMMON_PICKUP: ColDef[] = [
  { key: 'pickup_company_name', label: 'Company Name',    required: false },
  { key: 'pickup_phone',        label: 'Contact No.',     required: false },
  { key: 'pickup_email',        label: 'Email ID',        required: false },
  { key: 'pickup_line1',        label: 'Pickup Address',  required: true  },
  { key: 'pickup_line2',        label: 'Pickup Addr. 2',  required: false },
  { key: 'pickup_pincode',      label: 'Origin Pincode',  required: true  },
  { key: 'pickup_city',         label: 'Origin City',     required: true  },
  { key: 'pickup_state',        label: 'Origin State',    required: true  },
  { key: 'pickup_country',      label: 'Origin Country',  required: false },
];

const COMMON_DELIVERY: ColDef[] = [
  { key: 'recipient_name',  label: 'Consignee Name',    required: true  },
  { key: 'recipient_phone', label: 'Consignee Contact', required: true  },
  { key: 'address_line1',   label: 'Delivery Address',  required: true  },
  { key: 'address_line2',   label: 'Delivery Addr. 2',  required: false },
  { key: 'pincode',         label: 'Dest. Zipcode',     required: true  },
  { key: 'city',            label: 'Dest. City',        required: true  },
  { key: 'state',           label: 'Dest. State',       required: true  },
  { key: 'country',         label: 'Dest. Country',     required: false },
];

const COMMON_PACKAGE: ColDef[] = [
  { key: 'weight_grams', label: 'Dead Wt (g)',   required: true  },
  { key: 'length_cm',    label: 'Length (cm)',   required: true  },
  { key: 'width_cm',     label: 'Width (cm)',    required: true  },
  { key: 'height_cm',    label: 'Height (cm)',   required: true  },
  { key: 'no_of_boxes',  label: 'No. of Boxes',  required: false },
];

const COMMON_PAYMENT: ColDef[] = [
  { key: 'payment_mode',   label: 'Mode of Payment',   required: true  },
  { key: 'product_value',  label: 'Product Value (₹)', required: true  },
  { key: 'cod_amount',     label: 'COD Value (₹)',     required: false },
];

const COMMON_PRODUCT: ColDef[] = [
  { key: 'description',      label: 'Product Desc.',    required: false },
  { key: 'description2',     label: 'Product Desc. 2',  required: false },
  { key: 'hsn_code',         label: 'HSN Code',         required: false },
  { key: 'product_category', label: 'Product Category', required: false },
  { key: 'unit_of_product',  label: 'Unit of Product',  required: false },
];

// For international, country fields are required — override the shared defaults.
const INTL_PICKUP: ColDef[] = COMMON_PICKUP.map(c =>
  c.key === 'pickup_country' ? { ...c, required: true } : c,
);
const INTL_DELIVERY: ColDef[] = COMMON_DELIVERY.map(c =>
  c.key === 'country' ? { ...c, required: true } : c,
);

const COLUMNS_BY_VERTICAL: Record<BulkVertical, ColDef[]> = {
  b2b: [
    { key: 'delivery_type', label: 'Delivery Type', required: true  },
    { key: 'sku',           label: 'SKU',           required: false },
    { key: 'channel_name',  label: 'Channel Name',  required: false },
    // shipment_type omitted — B2B is forward-only
    ...COMMON_PICKUP,
    ...COMMON_DELIVERY,
    ...COMMON_PACKAGE,
    ...COMMON_PAYMENT,
    ...COMMON_PRODUCT,
  ],
  b2c: [
    { key: 'delivery_type', label: 'Delivery Type', required: true  },
    { key: 'sku',           label: 'SKU',           required: false },
    { key: 'channel_name',  label: 'Channel Name',  required: false },
    { key: 'shipment_type', label: 'Shipment Type', required: false },
    ...COMMON_PICKUP,
    ...COMMON_DELIVERY,
    ...COMMON_PACKAGE,
    ...COMMON_PAYMENT,
    ...COMMON_PRODUCT,
  ],
  international: [
    { key: 'delivery_type', label: 'Delivery Type', required: true  },
    { key: 'sku',           label: 'SKU',           required: false },
    { key: 'channel_name',  label: 'Channel Name',  required: false },
    { key: 'shipment_type', label: 'Shipment Type', required: false },
    ...INTL_PICKUP,
    ...INTL_DELIVERY,
    ...COMMON_PACKAGE,
    ...COMMON_PAYMENT,
    ...COMMON_PRODUCT,
    { key: 'csb_type', label: 'CSB Type', required: true },
  ],
};

const SAMPLE_ROW_BY_VERTICAL: Record<BulkVertical, Record<string, unknown>> = {
  b2b: {
    delivery_type: 'b2b',
    sku: 'MOB-001', channel_name: 'Shopify',
    pickup_company_name: 'ABC Traders', pickup_phone: '9988776655', pickup_email: 'dispatch@abctraders.com',
    pickup_line1: '10, Warehouse Road', pickup_line2: 'Industrial Area',
    pickup_pincode: '400001', pickup_city: 'Mumbai', pickup_state: 'Maharashtra', pickup_country: 'India',
    recipient_name: 'Rahul Sharma', recipient_phone: '9876543210',
    address_line1: 'Flat 4B, Sunflower Apartments', address_line2: 'Near City Mall',
    pincode: '560001', city: 'Bengaluru', state: 'Karnataka', country: 'India',
    weight_grams: 500, length_cm: 20, width_cm: 15, height_cm: 10, no_of_boxes: 1,
    payment_mode: 'prepaid', product_value: 1299, cod_amount: 0,
    description: 'Mobile phone', description2: '', hsn_code: '8517',
    product_category: 'Electronics', unit_of_product: 1,
  },
  b2c: {
    delivery_type: 'b2c',
    sku: 'CLT-202', channel_name: 'Manual', shipment_type: 'forward',
    pickup_company_name: 'XYZ Fashion', pickup_phone: '9911223344', pickup_email: '',
    pickup_line1: '5, Andheri East', pickup_line2: '',
    pickup_pincode: '400069', pickup_city: 'Mumbai', pickup_state: 'Maharashtra', pickup_country: 'India',
    recipient_name: 'Priya Gupta', recipient_phone: '9123456789',
    address_line1: '12, Lajpat Nagar Market', address_line2: 'Block C, 2nd Floor',
    pincode: '110024', city: 'New Delhi', state: 'Delhi', country: 'India',
    weight_grams: 1200, length_cm: 30, width_cm: 20, height_cm: 5, no_of_boxes: 2,
    payment_mode: 'cod', product_value: 850, cod_amount: 850,
    description: 'Clothing', description2: '', hsn_code: '6204',
    product_category: 'Apparel', unit_of_product: 3,
  },
  international: {
    delivery_type: 'international',
    sku: 'EXP-101', channel_name: 'Website', shipment_type: 'forward',
    pickup_company_name: 'Global Exports Pvt Ltd', pickup_phone: '9800011122', pickup_email: 'exports@globalco.com',
    pickup_line1: '42, Export Zone', pickup_line2: 'SEEPZ',
    pickup_pincode: '400096', pickup_city: 'Mumbai', pickup_state: 'Maharashtra', pickup_country: 'India',
    recipient_name: 'John Smith', recipient_phone: '+14155551234',
    address_line1: '350 5th Avenue', address_line2: 'Suite 100',
    pincode: '10118', city: 'New York', state: 'New York', country: 'US',
    weight_grams: 800, length_cm: 25, width_cm: 15, height_cm: 10, no_of_boxes: 1,
    payment_mode: 'prepaid', product_value: 4500, cod_amount: 0,
    description: 'Handicraft item', description2: '', hsn_code: '4420',
    product_category: 'Handicrafts', unit_of_product: 1,
    csb_type: 'CSB-4',
  },
};

const VERTICAL_LABELS: Record<BulkVertical, string> = {
  b2b:           'B2B',
  b2c:           'B2C',
  international: 'International',
};

function downloadSample(vertical: BulkVertical) {
  const cols = COLUMNS_BY_VERTICAL[vertical];
  const headers = cols.map((c) => c.key);
  const rows = [SAMPLE_ROW_BY_VERTICAL[vertical]];
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });
  ws['!cols'] = headers.map(() => ({ wch: 22 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Orders');
  XLSX.writeFile(wb, `bulk_orders_${vertical}_sample.xlsx`);
}

const INVOICE_HEADERS = [
  'Row #', 'Order Number', 'Recipient Name', 'Delivery Pincode',
  'Delivery City', 'Delivery State', 'Delivery Type', 'Payment Mode',
  'COD Amount (₹)', 'Weight (g)', 'Origin Zone', 'Dest Zone', 'Estimated Freight (₹)',
];

function downloadInvoice(entries: BulkCreatedEntry[]) {
  const rows = entries.map((e) => ({
    'Row #':                  e.row,
    'Order Number':           e.orderNumber,
    'Recipient Name':         e.recipientName,
    'Delivery Pincode':       e.deliveryPincode,
    'Delivery City':          e.deliveryCity,
    'Delivery State':         e.deliveryState,
    'Delivery Type':          e.deliveryType.toUpperCase(),
    'Payment Mode':           e.paymentMode === 'cod' ? 'COD' : 'Prepaid',
    'COD Amount (₹)':         e.codAmount,
    'Weight (g)':             e.weightGrams,
    'Origin Zone':            e.originZone ?? '—',
    'Dest Zone':              e.destZone ?? '—',
    'Estimated Freight (₹)':  e.estimatedFreight ?? 'N/A',
  }));

  const ws = XLSX.utils.json_to_sheet(rows, { header: INVOICE_HEADERS });
  ws['!cols'] = INVOICE_HEADERS.map((h) => ({ wch: Math.max(h.length + 2, 18) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Freight Invoice');
  XLSX.writeFile(wb, `bulk_freight_invoice_${new Date().toISOString().slice(0, 10)}.xlsx`);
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
  const [selectedVertical, setSelectedVertical] = useState<BulkVertical>('b2b');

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

  const handleFile = useCallback((f: File, vertical: BulkVertical) => {
    if (!f.name.match(/\.(xlsx|xls|csv|numbers)$/i)) {
      toast.error('Only .xlsx, .xls, .csv or .numbers files are allowed');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error('File must not exceed 10 MB');
      return;
    }
    setFile(f);
    setResult(null);
    // Warn if the first data row's delivery_type doesn't match the selected vertical
    if (f.name.match(/\.(xlsx|xls)$/i)) {
      f.arrayBuffer().then(buf => {
        try {
          const wb = XLSX.read(buf);
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
          if (rows.length > 0) {
            const dt = String(rows[0]['delivery_type'] ?? '');
            if (dt && dt !== vertical) {
              toast.warning(`File rows have delivery_type "${dt}" but the "${VERTICAL_LABELS[vertical]}" tab is selected — make sure this is intentional.`);
            }
          }
        } catch { /* ignore parse errors — backend validates */ }
      });
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped, selectedVertical);
  }, [handleFile, selectedVertical]);

  const canSubmit = file && (mode === 'client' || selectedClientId);

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute right-0 inset-y-0 w-full max-w-xl bg-white shadow-xl flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Bulk Upload Orders</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="flex-1 px-6 py-5 space-y-5">
          {/* Vertical selector */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Delivery Type</p>
            <div className="flex gap-2">
              {(Object.keys(VERTICAL_LABELS) as BulkVertical[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => { setSelectedVertical(v); setFile(null); setResult(null); }}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
                    selectedVertical === v
                      ? 'bg-brand text-white border-brand'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-brand hover:text-brand'
                  }`}
                >
                  {VERTICAL_LABELS[v]}
                </button>
              ))}
            </div>
          </div>

          {/* Sample download */}
          <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-100 rounded-lg">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <FileSpreadsheet size={16} className="flex-shrink-0" />
              <span>Download the {VERTICAL_LABELS[selectedVertical]} sample template.</span>
            </div>
            <button
              onClick={() => downloadSample(selectedVertical)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors flex-shrink-0"
            >
              <Download size={13} />
              Sample
            </button>
          </div>

          {/* Column reference */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Columns — {VERTICAL_LABELS[selectedVertical]}</p>
            <div className="flex flex-wrap gap-1.5">
              {COLUMNS_BY_VERTICAL[selectedVertical].map((col) => (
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
              {/* No `accept` filter — macOS greys out valid .xlsx/.csv files;
                  handleFile() validates the extension instead. */}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f, selectedVertical); }}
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
              <div className="flex items-center justify-between">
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
                {result.successCount > 0 && (
                  <button
                    onClick={() => downloadInvoice(result.created)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 bg-white border border-green-200 rounded-lg hover:bg-green-50 transition-colors"
                  >
                    <Download size={13} />
                    Freight Invoice
                  </button>
                )}
              </div>

              {result.successCount > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-gray-50">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-gray-100">
                      <tr className="border-b border-gray-200 text-left">
                        <th className="px-3 py-2 font-medium text-gray-600">Order #</th>
                        <th className="px-3 py-2 font-medium text-gray-600">Recipient</th>
                        <th className="px-3 py-2 font-medium text-gray-600">Route</th>
                        <th className="px-3 py-2 font-medium text-gray-600 text-right">Freight (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.created.map((e) => (
                        <tr key={e.orderNumber} className="border-b border-gray-100">
                          <td className="px-3 py-2 font-medium text-gray-800">{e.orderNumber}</td>
                          <td className="px-3 py-2 text-gray-600">{e.recipientName}</td>
                          <td className="px-3 py-2 text-gray-500">
                            {e.originZone && e.destZone ? `${e.originZone} → ${e.destZone}` : `${e.deliveryCity}, ${e.deliveryState}`}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-gray-800">
                            {e.estimatedFreight != null ? `₹${e.estimatedFreight.toLocaleString('en-IN')}` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {result.failed.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-lg border border-red-100 bg-red-50">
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
