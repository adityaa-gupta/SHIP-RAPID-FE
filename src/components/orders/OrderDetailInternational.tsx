'use client';

import { FileText, AlertTriangle, Globe, Receipt, Box, Truck } from 'lucide-react';
import type { Order } from '@/types/order';
import { SUBTYPE_LABELS, DOCUMENT_LABELS } from '@/constants/internationalShipment';
import { COUNTRY_BY_ISO } from '@/constants/countries';

interface Props {
  order: Order;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function OrderDetailInternational({ order }: Props) {
  const subtype           = order.internationalSubtype ?? null;
  const invoice           = order.invoice ?? null;
  const lineItems         = order.lineItems ?? [];
  const documents         = order.documents ?? [];
  const consignee         = order.consignee ?? null;
  const consigneeCountry  = consignee ? COUNTRY_BY_ISO[consignee.countryIso2]?.name ?? consignee.countryIso2 : '—';

  return (
    <div className="space-y-4">
      {/* Subtype + DG badges */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Globe size={14} className="text-brand" />
          <span className="text-sm font-medium text-gray-800">
            {subtype ? SUBTYPE_LABELS[subtype] : 'International Booking'}
          </span>
          {order.hasDangerousGoods && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] uppercase font-medium bg-red-50 text-red-700 ring-1 ring-red-200">
              <AlertTriangle size={10} /> Dangerous Goods
            </span>
          )}
          {invoice && (
            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] uppercase font-medium bg-gray-100 text-gray-600">
              {invoice.isGstInvoice ? 'GST Invoice' : 'Non-GST'}
            </span>
          )}
        </div>
      </div>

      {/* Selected shipping rate — shown to both admin and end-client */}
      {(order.selectedPartner || order.estimatedFreight != null) && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-3">
            <Truck size={12} /> Shipping Rate
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-400">Courier Partner</p>
              <p className="text-gray-800 font-medium">{order.selectedPartner ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Service</p>
              <p className="text-gray-800 font-medium">{order.selectedProduct ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Estimated Freight</p>
              <p className="text-gray-900 font-semibold">
                {order.estimatedFreight != null ? `₹${order.estimatedFreight.toLocaleString('en-IN')}` : '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Consignee detail */}
      {consignee && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-500 mb-2">Consignee</p>
          <p className="text-sm font-medium text-gray-800">{consignee.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">{consignee.email} · {consignee.mobile}</p>
          <p className="text-xs text-gray-500 mt-1">
            {consignee.line1}{consignee.line2 ? `, ${consignee.line2}` : ''}, {consignee.city}{consignee.state ? `, ${consignee.state}` : ''} {consignee.postalCode}
          </p>
          <p className="text-xs text-gray-700 mt-1 font-medium">{consigneeCountry}</p>
        </div>
      )}

      {/* Invoice */}
      {invoice && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-3">
            <Receipt size={12} /> Invoice
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-400">Number</p>
              <p className="text-gray-800 font-medium">{invoice.number}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Date</p>
              <p className="text-gray-800 font-medium">{formatDate(invoice.date)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Total Boxes</p>
              <p className="text-gray-800 font-medium">{invoice.totalBoxes}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Total Amount</p>
              <p className="text-gray-800 font-medium">₹{invoice.totalAmount.toFixed(2)}</p>
            </div>
            {!invoice.isGstInvoice && (
              <div>
                <p className="text-xs text-gray-400">LUT Number</p>
                <p className="text-gray-800 font-medium">{invoice.lutNumber || '—'}</p>
              </div>
            )}
          </div>
          {invoice.description && (
            <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-100">{invoice.description}</p>
          )}
        </div>
      )}

      {/* Line items */}
      {lineItems.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-3">
            <Box size={12} /> Products ({lineItems.length})
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-gray-500">
                <tr className="border-b border-gray-100">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3">HSN</th>
                  <th className="py-2 pr-3 text-right">Units</th>
                  <th className="py-2 pr-3 text-right">Unit ₹</th>
                  <th className="py-2 pr-3 text-right">Boxes</th>
                  <th className="py-2 pr-3 text-right">Weight (g)</th>
                  <th className="py-2 pr-3">L × W × H (cm)</th>
                  <th className="py-2 pr-3 text-right">Value ₹</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((li, idx) => (
                  <tr key={idx} className="border-b border-gray-50 last:border-0">
                    <td className="py-2 pr-3 text-gray-500">{idx + 1}</td>
                    <td className="py-2 pr-3 text-gray-800">{li.description}</td>
                    <td className="py-2 pr-3 text-gray-600 font-mono">{li.hsnCode}</td>
                    <td className="py-2 pr-3 text-gray-700 text-right">{li.units}</td>
                    <td className="py-2 pr-3 text-gray-700 text-right">{li.unitPrice}</td>
                    <td className="py-2 pr-3 text-gray-700 text-right">{li.noOfBoxes}</td>
                    <td className="py-2 pr-3 text-gray-700 text-right">{li.weightGrams}</td>
                    <td className="py-2 pr-3 text-gray-600">
                      {li.dimensions.length} × {li.dimensions.width} × {li.dimensions.height}
                    </td>
                    <td className="py-2 pr-3 text-gray-800 text-right font-medium">{li.productValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Documents */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-3">
          <FileText size={12} /> Documents ({documents.length})
        </p>
        {documents.length === 0 ? (
          <p className="text-xs text-gray-400">No documents uploaded yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {documents.map((doc) => (
              <li
                key={doc.type}
                className="flex items-center justify-between gap-3 px-3 py-2 bg-gray-50/60 rounded-lg text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-gray-800 font-medium">{DOCUMENT_LABELS[doc.type] ?? doc.type}</p>
                  <p className="text-gray-500 truncate">{doc.fileName} · {(doc.fileSize / 1024).toFixed(0)} KB</p>
                </div>
                <a
                  href={doc.filePath}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand hover:underline shrink-0"
                >
                  View
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
