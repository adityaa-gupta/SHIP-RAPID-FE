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

export default function AdminReportsPage() {
  const [filters, setFilters] = useState<ReportFiltersState>(defaultFilters);

  return (
    <div className="space-y-6">
      {/* Header + filters */}
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
          <p className="mt-1 text-sm text-gray-500">Business analytics across orders, revenue, and clients.</p>
        </div>
        <ReportFilters filters={filters} onChange={setFilters} />
      </div>

      {/* Section 1 — KPI cards */}
      <KpiCards filters={filters} />

      {/* Section 11 — Delivery quality (full width, most important operational chart) */}
      <DeliveryRateTrendChart filters={filters} />

      {/* Section 2 + 13 — Volume over time / status funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OrdersOverTimeChart  filters={filters} />
        <StatusFunnelChart    filters={filters} />
      </div>

      {/* Section 12 — State performance table (full width, actionable) */}
      <StatePerformanceTable filters={filters} />

      {/* Section 14 + admin-vs-client — Weekly pattern / order source split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WeeklyPatternChart   filters={filters} />
        <AdminVsClientChart   filters={filters} />
      </div>

      {/* Top clients by volume */}
      <ClientActivityChart filters={filters} />

      {/* Section 9 — Client growth full width */}
      <ClientGrowthChart filters={filters} />

      {/* Section 10 — Client status snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ClientStatusBreakdownChart />
        <div /> {/* placeholder for a future chart */}
      </div>
    </div>
  );
}
