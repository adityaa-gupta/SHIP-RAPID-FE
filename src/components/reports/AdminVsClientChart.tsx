'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { fetchAdminVsClient } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

export function AdminVsClientChart({ filters }: { filters: ReportFiltersState }) {
  const { data, isLoading } = useQuery({
    queryKey: ['report-admin-vs-client', filters],
    queryFn:  () => fetchAdminVsClient(filters),
  });

  const series = data?.series ?? [];

  const total     = series.reduce((s, d) => s + d.byClient + d.byAdmin, 0);
  const adminTotal = series.reduce((s, d) => s + d.byAdmin, 0);
  const adminPct  = total ? Math.round((adminTotal / total) * 100) : 0;

  return (
    <ChartCard
      title="Client-placed vs Admin-placed Orders"
      loading={isLoading}
      empty={!isLoading && series.length === 0}
      action={
        !isLoading && total > 0 ? (
          <span className="text-xs text-gray-400">
            {adminPct}% placed by admin
          </span>
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={series} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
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
          <Bar dataKey="byClient" name="Client"  stackId="a" fill="#E8920A" />
          <Bar dataKey="byAdmin"  name="Admin"   stackId="a" fill="#7c3aed" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
