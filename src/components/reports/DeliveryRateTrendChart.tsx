'use client';

import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { fetchDeliveryRateTrend } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

export function DeliveryRateTrendChart({ filters }: { filters: ReportFiltersState }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-delivery-rate-trend', filters],
    queryFn:  () => fetchDeliveryRateTrend(filters),
  });

  const series = data?.series ?? [];

  return (
    <ChartCard title="Delivery Rate vs RTO Rate" loading={isLoading} empty={!isLoading && series.length === 0}>
      <ResponsiveContainer width="100%" height={210}>
        <LineChart data={series} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
            formatter={(v, name) => [`${v}%`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
          <ReferenceLine y={80} stroke="#dcfce7" strokeDasharray="4 2" label={{ value: '80%', fontSize: 10, fill: '#16a34a' }} />
          <Line
            type="monotone"
            dataKey="deliveryRate"
            name="Delivery Rate"
            stroke="#16a34a"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="rtoRate"
            name="RTO Rate"
            stroke="#ea580c"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
