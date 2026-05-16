'use client';

import { useQuery } from '@tanstack/react-query';
import { Calendar, ChevronDown } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { ReportFiltersState } from '@/types/reports';

interface ClientOption { id: string; name: string | null; email: string }

const PRESETS = [
  { label: 'Today',        days: 0   },
  { label: 'Last 7 days',  days: 7   },
  { label: 'Last 30 days', days: 30  },
  { label: '3 months',     days: 90  },
  { label: 'This year',    days: 365 },
] as const;

const toISO = (d: Date) => d.toISOString().slice(0, 10);

interface Props {
  filters:  ReportFiltersState;
  onChange: (f: ReportFiltersState) => void;
}

export function ReportFilters({ filters, onChange }: Props) {
  const { data: clients = [] } = useQuery({
    queryKey: ['report-clients-dropdown'],
    queryFn:  async () => {
      const res = await apiClient.get(API_ENDPOINTS.ADMIN_CLIENTS.LIST, { params: { limit: 100 } });
      return res.data.data as ClientOption[];
    },
    staleTime: 5 * 60 * 1000,
  });

  function applyPreset(days: number) {
    const to   = new Date();
    const from = days === 0 ? new Date() : new Date(Date.now() - days * 86_400_000);
    onChange({ ...filters, from: toISO(from), to: toISO(to) });
  }

  const activePreset = PRESETS.find((p) => {
    const to   = toISO(new Date());
    const from = toISO(p.days === 0 ? new Date() : new Date(Date.now() - p.days * 86_400_000));
    return from === filters.from && to === filters.to;
  });

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Presets */}
      <div className="flex items-center gap-0.5 bg-gray-100 p-1 rounded-lg">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => applyPreset(p.days)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activePreset?.label === p.label
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Custom range */}
      <div className="flex items-center gap-1.5">
        <Calendar size={14} className="text-gray-400 shrink-0" />
        <input
          type="date"
          value={filters.from}
          onChange={(e) => onChange({ ...filters, from: e.target.value })}
          className="h-8 px-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white"
        />
        <span className="text-gray-400 text-xs">–</span>
        <input
          type="date"
          value={filters.to}
          onChange={(e) => onChange({ ...filters, to: e.target.value })}
          className="h-8 px-2.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white"
        />
      </div>

      {/* Client selector */}
      <div className="relative">
        <select
          value={filters.clientId}
          onChange={(e) => onChange({ ...filters, clientId: e.target.value })}
          className="h-8 pl-3 pr-7 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand bg-white appearance-none text-gray-700"
        >
          <option value="all">All clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name ?? c.email}</option>
          ))}
        </select>
        <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}
