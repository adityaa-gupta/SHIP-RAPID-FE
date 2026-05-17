'use client';

import { useQuery } from '@tanstack/react-query';
import { X, Activity } from 'lucide-react';
import { listClientAuditLogs } from '@/services/auditLogService';

interface Props {
  clientId: string;
  clientName: string;
  onClose: () => void;
}

const ACTION_LABELS: Record<string, string> = {
  CLIENT_INVITED:                   'Client invited',
  CLIENT_INVITE_RESENT:             'Invite resent',
  CLIENT_ONBOARDED:                 'Client onboarded (set password)',
  KYC_SUBMITTED:                    'KYC submitted',
  KYC_APPROVED:                     'KYC approved',
  KYC_REJECTED:                     'KYC rejected',
  KYC_ON_HOLD:                      'KYC put on hold',
  KYC_REVIEWED:                     'KYC reviewed',
  END_CLIENT_STATUS_CHANGED:        'Account status changed',
  END_CLIENT_DELIVERY_TYPE_CHANGED: 'Delivery type changed',
  ORDER_PLACED_FOR_CLIENT:          'Order placed by admin',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function actionColor(action: string) {
  if (action === 'KYC_APPROVED')  return 'bg-green-100 text-green-700';
  if (action === 'KYC_REJECTED')  return 'bg-red-100 text-red-700';
  if (action === 'KYC_ON_HOLD')   return 'bg-amber-100 text-amber-700';
  if (action.includes('KYC'))     return 'bg-purple-100 text-purple-700';
  if (action.includes('INVITED') || action.includes('ONBOARDED')) return 'bg-blue-100 text-blue-700';
  if (action.includes('ORDER'))   return 'bg-green-100 text-green-700';
  return 'bg-gray-100 text-gray-600';
}

export function ClientActivityModal({ clientId, clientName, onClose }: Props) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['client-activity', clientId],
    queryFn: () => listClientAuditLogs(clientId, { limit: 50 }),
  });

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="w-full max-w-md bg-white shadow-xl flex flex-col h-full">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Activity Log</h2>
            <p className="text-sm text-gray-500">{clientName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isLoading && (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-2 h-2 mt-1.5 rounded-full bg-gray-200 flex-shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="h-4 bg-gray-100 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {isError && (
            <p className="text-sm text-red-500 text-center py-10">Failed to load activity.</p>
          )}

          {!isLoading && !isError && data?.data.length === 0 && (
            <div className="text-center py-16">
              <Activity size={32} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-400">No activity recorded yet.</p>
            </div>
          )}

          {!isLoading && data?.data && data.data.length > 0 && (
            <div className="relative">
              <div className="absolute left-[5px] top-2 bottom-2 w-px bg-gray-100" />
              <div className="space-y-5">
                {data.data.map((log) => (
                  <div key={log.id} className="flex gap-3 pl-1">
                    <div className="w-2.5 h-2.5 mt-1 rounded-full bg-brand flex-shrink-0 ring-2 ring-white" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${actionColor(log.action)}`}>
                          {ACTION_LABELS[log.action] ?? log.action.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {!!log.details?.reviewNote && (
                        <p className="mt-0.5 text-xs text-gray-500 italic truncate">
                          &ldquo;{String(log.details.reviewNote)}&rdquo;
                        </p>
                      )}
                      {!!log.details?.businessName && !log.details?.reviewNote && (
                        <p className="mt-0.5 text-xs text-gray-500 truncate">
                          {String(log.details.businessName)}
                        </p>
                      )}
                      <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                        <span>{formatDate(log.createdAt)}</span>
                        {log.performedBy && (
                          <>
                            <span>·</span>
                            <span>{log.performedBy.name ?? log.performedBy.email}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
