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
  NEW_ORDER:                 { label: 'New Order',            color: '#94a3b8' },
  PENDING_COD_CONFIRMATION:  { label: 'Pending COD',          color: '#f59e0b' },
  COD_ORDER_CONFIRMED:       { label: 'COD Confirmed',        color: '#38bdf8' },
  VERIFICATION_PENDING:      { label: 'Verification Pending', color: '#fbbf24' },
  QC_ACCEPTED:               { label: 'QC Accepted',          color: '#0ea5e9' },
  ORDER_PACKED:              { label: 'Packed',               color: '#0284c7' },
  INVOICES_PRINTED:          { label: 'Invoices Printed',     color: '#0369a1' },
  MANIFEST_GENERATED:        { label: 'Manifest Generated',   color: '#6366f1' },
  ORDER_SHIPPED:             { label: 'Shipped',              color: '#2563eb' },
  AWB_ACTIVATED:             { label: 'AWB Activated',        color: '#1d4ed8' },
  DELIVERY_ATTEMPTED:        { label: 'Delivery Attempted',   color: '#14b8a6' },
  DELIVERED:                 { label: 'Delivered',            color: '#16a34a' },
  FAILED_DELIVERY_ATTEMPTED: { label: 'Failed Delivery',      color: '#dc2626' },
  RTO_IN_TRANSIT:            { label: 'RTO In Transit',       color: '#ea580c' },
  RETURNED_TO_ORIGIN:        { label: 'Returned to Origin',   color: '#c2410c' },
  CANCELLED:                 { label: 'Cancelled',            color: '#991b1b' },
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
