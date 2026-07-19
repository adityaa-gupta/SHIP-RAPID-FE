'use client';

import { RateComparisonPanel } from '@/components/orders/international/RateComparisonPanel';

export default function ClientIntlRatesPage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">International Rates</h1>
        <p className="mt-1 text-sm text-gray-500">
          Enter your shipment details to compare live rates across all available courier partners.
        </p>
      </div>
      <RateComparisonPanel />
    </div>
  );
}
