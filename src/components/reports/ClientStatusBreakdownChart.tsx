'use client';

import { useQuery } from '@tanstack/react-query';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { fetchClientStatusBreakdown } from '@/services/reportService';
import { ChartCard } from './ChartCard';

const STATUS_COLORS: Record<string, string> = {
  approved: '#16a34a',
  invited:  '#f59e0b',
  pending:  '#9ca3af',
  on_hold:  '#d97706',
  rejected: '#dc2626',
  inactive: '#e5e7eb',
};

const STATUS_LABELS: Record<string, string> = {
  approved: 'Approved',
  invited:  'Invited',
  pending:  'Pending',
  on_hold:  'On Hold',
  rejected: 'Rejected',
  inactive: 'Inactive',
};

export function ClientStatusBreakdownChart() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['report-client-status'],
    queryFn:  fetchClientStatusBreakdown,
    staleTime: 60_000,
  });

  const total = data.reduce((s, d) => s + d.count, 0);
  const chartData = data.map((d) => ({ name: STATUS_LABELS[d.status] ?? d.status, value: d.count, status: d.status }));

  return (
    <ChartCard title="Client Status Breakdown" loading={isLoading} empty={!isLoading && total === 0}>
      <ResponsiveContainer width="100%" height={210}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            dataKey="value"
            label={false}
          >
            {chartData.map((entry, i) => (
              <Cell key={i} fill={STATUS_COLORS[entry.status] ?? '#e5e7eb'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
            formatter={(v, name) => [
              `${v} (${total ? Math.round(((v as number) / total) * 100) : 0}%)`,
              name,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
      <p className="text-center text-xs text-gray-400 -mt-2">{total} total clients</p>
    </ChartCard>
  );
}
