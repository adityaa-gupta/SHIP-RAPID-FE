'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { fetchStatusFunnel } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

const STATUS_META: Record<string, { label: string; color: string }> = {
  created:          { label: 'Created',          color: '#9ca3af' },
  manifested:       { label: 'Manifested',        color: '#6b7280' },
  picked_up:        { label: 'Picked Up',         color: '#60a5fa' },
  in_transit:       { label: 'In Transit',        color: '#2563eb' },
  out_for_delivery: { label: 'Out for Delivery',  color: '#7c3aed' },
  delivered:        { label: 'Delivered',         color: '#16a34a' },
  rto_initiated:    { label: 'RTO Initiated',     color: '#f97316' },
  rto_in_transit:   { label: 'RTO In Transit',    color: '#ea580c' },
  rto_delivered:    { label: 'RTO Delivered',     color: '#c2410c' },
  cancelled:        { label: 'Cancelled',         color: '#dc2626' },
  lost:             { label: 'Lost',              color: '#991b1b' },
  exception:        { label: 'Exception',         color: '#b91c1c' },
};

export function StatusFunnelChart({ filters }: { filters: ReportFiltersState }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['report-status-funnel', filters],
    queryFn:  () => fetchStatusFunnel(filters),
  });

  const chartData = data.map((d) => ({
    status: STATUS_META[d.status]?.label ?? d.status,
    count:  d.count,
    color:  STATUS_META[d.status]?.color ?? '#9ca3af',
    raw:    d.status,
  }));

  return (
    <ChartCard title="Order Status Funnel" loading={isLoading} empty={!isLoading && chartData.length === 0}>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 4, right: 48, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="status"
            width={110}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
            formatter={(v) => [v, 'Orders']}
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={18} label={{ position: 'right', fontSize: 10, fill: '#9ca3af' }}>
            {chartData.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
