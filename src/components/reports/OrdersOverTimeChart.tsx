'use client';

import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { fetchOrdersOverTime } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

export function OrdersOverTimeChart({ filters }: { filters: ReportFiltersState }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-orders-over-time', filters],
    queryFn:  () => fetchOrdersOverTime(filters),
  });

  const series = data?.series ?? [];

  return (
    <ChartCard title="Orders Over Time" loading={isLoading} empty={!isLoading && series.length === 0}>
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
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
            formatter={(v) => [v, 'Orders']}
          />
          <Line
            type="monotone"
            dataKey="count"
            stroke="#1A472A"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
