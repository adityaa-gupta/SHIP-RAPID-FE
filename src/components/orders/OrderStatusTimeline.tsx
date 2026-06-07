'use client';

import { Clock, User, Server, Truck, Globe } from 'lucide-react';
import type { OrderTrackingEvent, TrackingSource } from '@/types/order';

const STATUS_COLORS: Record<string, string> = {
  created:          'bg-slate-100 text-slate-600 ring-slate-200',
  manifested:       'bg-slate-100 text-slate-600 ring-slate-200',
  picked_up:        'bg-sky-100 text-sky-700 ring-sky-200',
  in_transit:       'bg-sky-100 text-sky-700 ring-sky-200',
  out_for_delivery: 'bg-amber-100 text-amber-700 ring-amber-200',
  delivered:        'bg-green-100 text-green-700 ring-green-200',
  rto_initiated:    'bg-orange-100 text-orange-700 ring-orange-200',
  rto_in_transit:   'bg-orange-100 text-orange-700 ring-orange-200',
  rto_delivered:    'bg-orange-100 text-orange-700 ring-orange-200',
  cancelled:        'bg-red-100 text-red-600 ring-red-200',
  lost:             'bg-red-100 text-red-600 ring-red-200',
  exception:        'bg-red-100 text-red-600 ring-red-200',
};

const STATUS_DOT: Record<string, string> = {
  created:          'bg-slate-400',
  manifested:       'bg-slate-400',
  picked_up:        'bg-sky-500',
  in_transit:       'bg-sky-500',
  out_for_delivery: 'bg-amber-500',
  delivered:        'bg-green-500',
  rto_initiated:    'bg-orange-500',
  rto_in_transit:   'bg-orange-500',
  rto_delivered:    'bg-orange-500',
  cancelled:        'bg-red-500',
  lost:             'bg-red-500',
  exception:        'bg-red-500',
};

const SOURCE_META: Record<TrackingSource, { label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  system:       { label: 'System',         icon: Server },
  partner_sync: { label: 'Courier update', icon: Truck },
  admin:        { label: 'Admin update',   icon: User },
  webhook:      { label: 'Partner webhook', icon: Globe },
};

function formatStatus(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatRelative(iso: string) {
  const then = new Date(iso).getTime();
  const now  = Date.now();
  const diff = Math.max(0, now - then);
  const sec  = Math.floor(diff / 1000);
  if (sec < 60)        return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60)        return `${min} min${min === 1 ? '' : 's'} ago`;
  const hr  = Math.floor(min / 60);
  if (hr  < 24)        return `${hr} hour${hr === 1 ? '' : 's'} ago`;
  const day = Math.floor(hr / 24);
  if (day < 30)        return `${day} day${day === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatAbsolute(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day:    '2-digit',
    month:  'short',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  });
}

interface Props {
  events:   OrderTrackingEvent[];
  isAdmin?: boolean;
}

export function OrderStatusTimeline({ events, isAdmin = false }: Props) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-gray-100 bg-gray-50/40 p-6 text-center">
        <Clock size={20} className="mx-auto text-gray-300 mb-2" />
        <p className="text-sm text-gray-500">No tracking events yet.</p>
      </div>
    );
  }

  return (
    <ol className="relative border-l-2 border-gray-100 pl-5 space-y-5">
      {events.map((event) => {
        const SourceIcon = SOURCE_META[event.source].icon;
        return (
          <li key={event.id} className="relative">
            <span
              className={`absolute -left-[27px] top-1.5 w-3 h-3 rounded-full ring-4 ring-white ${STATUS_DOT[event.status] ?? 'bg-gray-400'}`}
            />
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span
                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_COLORS[event.status] ?? 'bg-gray-100 text-gray-600 ring-gray-200'}`}
              >
                {formatStatus(event.status)}
              </span>
              <span
                title={formatAbsolute(event.createdAt)}
                className="text-xs text-gray-500"
              >
                {formatRelative(event.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                <SourceIcon size={11} />
                {SOURCE_META[event.source].label}
              </span>
            </div>

            {isAdmin && event.source === 'admin' && event.changedBy && (
              <p className="text-xs text-gray-500">
                by <span className="font-medium text-gray-700">{event.changedBy.name ?? event.changedBy.email}</span>
              </p>
            )}

            {event.partnerStatus && (
              <p className="text-xs text-gray-400 mt-0.5">
                Partner: <span className="font-mono text-gray-600">{event.partnerStatus}</span>
              </p>
            )}

            {event.note && (
              <p className="text-xs text-gray-600 mt-1 italic">&ldquo;{event.note}&rdquo;</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
