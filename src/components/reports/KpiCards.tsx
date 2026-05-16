'use client';

import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { fetchSummary } from '@/services/reportService';
import type { ReportFiltersState, ReportSummary } from '@/types/reports';

const fmt = (n: number) =>
  new Intl.NumberFormat('en-IN').format(n);

const fmtCurrency = (n: number) =>
  '₹' + new Intl.NumberFormat('en-IN').format(n);

function delta(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function DeltaBadge({ pct }: { pct: number | null }) {
  if (pct === null) return null;
  if (pct === 0) return (
    <span className="flex items-center gap-0.5 text-xs text-gray-400">
      <Minus size={11} /> 0%
    </span>
  );
  const positive = pct > 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs font-medium ${positive ? 'text-green-600' : 'text-red-500'}`}>
      {positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {Math.abs(pct)}%
    </span>
  );
}

function Card({
  label,
  value,
  sub,
  pct,
  loading,
  accent,
}: {
  label:   string;
  value:   string;
  sub?:    string;
  pct?:    number | null;
  loading: boolean;
  accent?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 flex flex-col gap-2">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      {loading ? (
        <div className="space-y-2">
          <div className="h-7 w-24 bg-gray-100 rounded animate-pulse" />
          <div className="h-3 w-16 bg-gray-100 rounded animate-pulse" />
        </div>
      ) : (
        <>
          <p className={`text-2xl font-semibold ${accent ?? 'text-gray-900'}`}>{value}</p>
          <div className="flex items-center justify-between">
            {sub && <p className="text-xs text-gray-400">{sub}</p>}
            {pct !== undefined && <DeltaBadge pct={pct ?? null} />}
          </div>
        </>
      )}
    </div>
  );
}

export function KpiCards({ filters }: { filters: ReportFiltersState }) {
  const { data, isLoading } = useQuery<ReportSummary>({
    queryKey: ['report-summary', filters],
    queryFn:  () => fetchSummary(filters),
  });

  const d = data;
  const loading = isLoading || !d;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card
        label="Total Orders" loading={loading}
        value={loading ? '—' : fmt(d!.totalOrders)}
        pct={loading ? undefined : delta(d!.totalOrders, d!.totalOrdersPrev)}
        sub="vs prev period"
      />
      <Card
        label="Delivered" loading={loading}
        value={loading ? '—' : fmt(d!.delivered)}
        sub={loading ? undefined : `${d!.deliveryRate}% rate`}
        accent="text-green-600"
      />
      <Card
        label="RTO" loading={loading}
        value={loading ? '—' : fmt(d!.rto)}
        sub={loading ? undefined : `${d!.rtoRate}% rate`}
        accent={loading ? undefined : d!.rtoRate > 15 ? 'text-red-600' : 'text-orange-600'}
      />
      <Card
        label="In Transit" loading={loading}
        value={loading ? '—' : fmt(d!.inTransit)}
        sub="active shipments"
        accent="text-blue-600"
      />
      <Card
        label="Total Revenue" loading={loading}
        value={loading ? '—' : fmtCurrency(d!.revenue)}
        sub="order amount sum"
      />
      <Card
        label="COD Pending" loading={loading}
        value={loading ? '—' : fmtCurrency(d!.codPending)}
        sub="yet to collect"
        accent={loading ? undefined : d!.codPending > 0 ? 'text-orange-600' : undefined}
      />
      <Card
        label="Total Clients" loading={loading}
        value={loading ? '—' : fmt(d!.totalClients)}
        sub={loading ? undefined : `${d!.activeClients} active · ${d!.invitedClients} invited`}
      />
      <Card
        label="New Clients" loading={loading}
        value={loading ? '—' : fmt(d!.newClients)}
        pct={loading ? undefined : delta(d!.newClients, d!.newClientsPrev)}
        sub="joined this period"
        accent={loading ? undefined : d!.newClients > 0 ? 'text-brand' : undefined}
      />
    </div>
  );
}
