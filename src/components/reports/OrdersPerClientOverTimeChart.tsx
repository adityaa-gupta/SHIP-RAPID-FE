'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { fetchOrdersPerClientOverTime } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

const PALETTE = ['#E8920A', '#2563eb', '#16a34a', '#9333ea', '#dc2626'];

export function OrdersPerClientOverTimeChart({ filters }: { filters: ReportFiltersState }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-orders-per-client-over-time', filters],
    queryFn:  () => fetchOrdersPerClientOverTime(filters),
  });

  // Pivot flat series [{date, clientId, count}] into [{date, <clientName>: count, ...}]
  const { chartData, clients } = useMemo(() => {
    if (!data) return { chartData: [], clients: [] };

    const { clients, series } = data;
    const clientMap = new Map(clients.map((c) => [c.clientId, c.clientName ?? c.clientId]));

    const byDate = new Map<string, Record<string, number>>();
    for (const point of series) {
      if (!byDate.has(point.date)) byDate.set(point.date, { date: point.date as unknown as number });
      const row = byDate.get(point.date)!;
      const name = clientMap.get(point.clientId) ?? point.clientId;
      row[name] = point.count;
    }

    return {
      chartData: Array.from(byDate.values()).sort((a, b) => String(a.date) < String(b.date) ? -1 : 1),
      clients,
    };
  }, [data]);

  const empty = !isLoading && chartData.length === 0;

  return (
    <ChartCard title="Orders per Client Over Time" loading={isLoading} empty={empty}>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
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
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }} />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
          {clients.map((c, i) => (
            <Bar
              key={c.clientId}
              dataKey={c.clientName ?? c.clientId}
              stackId="clients"
              fill={PALETTE[i % PALETTE.length]}
              maxBarSize={40}
              radius={i === clients.length - 1 ? [4, 4, 0, 0] : undefined}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
