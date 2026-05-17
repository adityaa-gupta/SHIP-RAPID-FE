'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { fetchWeeklyPattern } from '@/services/reportService';
import type { ReportFiltersState } from '@/types/reports';
import { ChartCard } from './ChartCard';

export function WeeklyPatternChart({ filters }: { filters: ReportFiltersState }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['report-weekly-pattern', filters],
    queryFn:  () => fetchWeeklyPattern(filters),
  });

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <ChartCard title="Orders by Day of Week" loading={isLoading} empty={!isLoading && data.every((d) => d.count === 0)}>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 12, fill: '#6b7280' }}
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
          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={48}>
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.count === maxCount ? '#1A472A' : '#C9A843'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-xs text-center text-gray-400 -mt-1">
        Peak day highlighted in orange
      </p>
    </ChartCard>
  );
}
