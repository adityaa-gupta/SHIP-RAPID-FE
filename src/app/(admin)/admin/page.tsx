'use client';

import { useState } from 'react';
import type { ReportFiltersState } from '@/types/reports';
import { ReportFilters }              from '@/components/reports/ReportFilters';
import { KpiCards }                   from '@/components/reports/KpiCards';
import { OrdersOverTimeChart }        from '@/components/reports/OrdersOverTimeChart';
import { ClientActivityChart }        from '@/components/reports/ClientActivityChart';
import { ClientGrowthChart }          from '@/components/reports/ClientGrowthChart';
import { ClientStatusBreakdownChart } from '@/components/reports/ClientStatusBreakdownChart';
import { DeliveryRateTrendChart }     from '@/components/reports/DeliveryRateTrendChart';
import { StatePerformanceTable }      from '@/components/reports/StatePerformanceTable';
import { StatusFunnelChart }          from '@/components/reports/StatusFunnelChart';
import { WeeklyPatternChart }         from '@/components/reports/WeeklyPatternChart';
import { AdminVsClientChart }         from '@/components/reports/AdminVsClientChart';

const toISO = (d: Date) => d.toISOString().slice(0, 10);

const defaultFilters: ReportFiltersState = {
  from:     toISO(new Date(Date.now() - 30 * 86_400_000)),
  to:       toISO(new Date()),
  clientId: 'all',
};

export default function AdminDashboardPage() {
  const [filters, setFilters] = useState<ReportFiltersState>(defaultFilters);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">Business analytics across orders, revenue, and clients.</p>
        </div>
        <ReportFilters filters={filters} onChange={setFilters} />
      </div>

      <KpiCards filters={filters} />

      <DeliveryRateTrendChart filters={filters} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OrdersOverTimeChart filters={filters} />
        <StatusFunnelChart   filters={filters} />
      </div>

      <StatePerformanceTable filters={filters} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WeeklyPatternChart filters={filters} />
        <AdminVsClientChart filters={filters} />
      </div>

      <ClientActivityChart filters={filters} />

      <ClientGrowthChart filters={filters} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ClientStatusBreakdownChart />
        <div />
      </div>
    </div>
  );
}
