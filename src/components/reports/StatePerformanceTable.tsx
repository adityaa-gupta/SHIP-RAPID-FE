'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchStatePerformance } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

function RateBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${Math.min(value, 100)}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-medium w-10 text-right" style={{ color }}>
        {value}%
      </span>
    </div>
  );
}

function deliveryColor(rate: number) {
  if (rate >= 80) return '#16a34a';
  if (rate >= 60) return '#f59e0b';
  return '#dc2626';
}

export function StatePerformanceTable({ filters }: { filters: ReportFiltersState }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['report-state-performance', filters],
    queryFn:  () => fetchStatePerformance(filters),
  });

  return (
    <ChartCard title="State-wise Delivery Performance" loading={isLoading} empty={!isLoading && data.length === 0}>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left py-2 pr-3 font-medium text-gray-500">State</th>
              <th className="text-right py-2 px-3 font-medium text-gray-500">Orders</th>
              <th className="py-2 px-3 font-medium text-gray-500 w-36">Delivery Rate</th>
              <th className="py-2 pl-3 font-medium text-gray-500 w-32">RTO Rate</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.state} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-2.5 pr-3 font-medium text-gray-700 whitespace-nowrap">
                  {row.state || '—'}
                </td>
                <td className="py-2.5 px-3 text-right text-gray-600">
                  {row.total.toLocaleString('en-IN')}
                </td>
                <td className="py-2.5 px-3">
                  <RateBar value={row.deliveryRate} color={deliveryColor(row.deliveryRate)} />
                </td>
                <td className="py-2.5 pl-3">
                  <RateBar value={row.rtoRate} color={row.rtoRate > 20 ? '#dc2626' : '#f59e0b'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}
