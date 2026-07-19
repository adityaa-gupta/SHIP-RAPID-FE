'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { InternationalOrderWizard } from '@/components/orders/InternationalOrderWizard';
import { ROUTES } from '@/constants/routes';

export default function ClientInternationalOrderPage() {
  const router = useRouter();

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => router.push(ROUTES.CLIENT_ORDERS)}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ChevronLeft size={14} /> Back to orders
      </button>

      <div>
        <h1 className="text-2xl font-semibold text-gray-900">New International Booking</h1>
        <p className="mt-1 text-sm text-gray-500">Capture shipper, consignee, products, invoice and required documents.</p>
      </div>

      <InternationalOrderWizard />
    </div>
  );
}
