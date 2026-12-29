'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, ExternalLink, Download, X, FileText, CheckCircle2, XCircle, Clock, Send, History } from 'lucide-react';
import { kycService } from '@/services/kycService';
import { getClient, updateDeliveryType, assignRateCard } from '@/services/clientService';
import { rateCardService } from '@/services/rateCardService';
import { DELIVERY_TYPES, DELIVERY_TYPE_LABELS } from '@/types/rateCard';
import { listClientAuditLogs } from '@/services/auditLogService';
import { extractApiError } from '@/utils/apiError';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/Button';
import { BUSINESS_TYPE_LABELS, DOC_LABELS, type KycStatus } from '@/types/kyc';
import { ROUTES } from '@/constants/routes';
import { useCan } from '@/hooks/useCan';

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:gap-2 text-sm py-2 border-b border-gray-50 last:border-0">
      <span className="text-gray-400 text-xs sm:text-sm sm:text-gray-500 sm:w-44 sm:shrink-0">{label}</span>
      <span className="text-gray-900">{value}</span>
    </div>
  );
}

function ReviewModal({
  action,
  onConfirm,
  onClose,
  loading,
}: {
  action: 'approved' | 'rejected' | 'on_hold';
  onConfirm: (note: string) => void;
  onClose: () => void;
  loading: boolean;
}) {
  const [note, setNote] = useState('');
  const labels = { approved: 'Approve', rejected: 'Reject', on_hold: 'Put On Hold' };
  const colors = {
    approved: 'bg-green-600 hover:bg-green-700',
    rejected: 'bg-red-600 hover:bg-red-700',
    on_hold: 'bg-amber-500 hover:bg-amber-600',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">{labels[action]} KYC</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Note for end-client {action !== 'approved' ? '(required)' : '(optional)'}
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              action === 'approved'
                ? 'Congratulations message or additional info...'
                : 'Reason for rejection / what needs to be corrected...'
            }
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand resize-none"
          />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(note)}
            disabled={loading || (action !== 'approved' && !note.trim())}
            className={`px-4 py-2 text-sm text-white rounded-lg transition-colors disabled:opacity-50 ${colors[action]}`}
          >
            {loading ? 'Saving...' : `Confirm ${labels[action]}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatDate(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const STATUS_COLORS: Record<string, string> = {
  invited:  'bg-amber-100 text-amber-700',
  pending:  'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-600',
  on_hold:  'bg-orange-100 text-orange-700',
  inactive: 'bg-gray-100 text-gray-500',
};

const KYC_ACTIVITY_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  KYC_SUBMITTED: { icon: Send,          color: 'text-blue-600',  bg: 'bg-blue-100',   label: 'KYC Submitted' },
  KYC_APPROVED:  { icon: CheckCircle2,  color: 'text-green-600', bg: 'bg-green-100',  label: 'KYC Approved' },
  KYC_REJECTED:  { icon: XCircle,       color: 'text-red-600',   bg: 'bg-red-100',    label: 'KYC Rejected' },
  KYC_ON_HOLD:   { icon: Clock,         color: 'text-amber-600', bg: 'bg-amber-100',  label: 'KYC Put On Hold' },
  KYC_REVIEWED:  { icon: History,       color: 'text-gray-500',  bg: 'bg-gray-100',   label: 'KYC Reviewed' },
};

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const can = useCan();
  const [modalAction, setModalAction] = useState<'approved' | 'rejected' | 'on_hold' | null>(null);

  const { data: client, isLoading: clientLoading, isError: clientError } = useQuery({
    queryKey: ['admin-client', id],
    queryFn: () => getClient(id),
  });

  const { data: rateCards = [] } = useQuery({
    queryKey: ['rate-cards'],
    queryFn: () => rateCardService.list(),
    enabled: can('rate_cards.view'),
  });

  const { data: kyc, isLoading: kycLoading } = useQuery({
    queryKey: ['kyc-by-client', id],
    queryFn: () => kycService.getKycByClientId(id),
    enabled: can('kyc.view'),
    retry: false,
  });

  const { data: activityData } = useQuery({
    queryKey: ['kyc-activity', id],
    queryFn: () => listClientAuditLogs(id, { limit: 50 }),
    enabled: !!kyc && can('audit_logs.view'),
  });
  const kycActivity = (activityData?.data ?? []).filter((l) =>
    ['KYC_SUBMITTED', 'KYC_APPROVED', 'KYC_REJECTED', 'KYC_ON_HOLD', 'KYC_REVIEWED'].includes(l.action),
  );

  const { mutate: changeDeliveryType, isPending: changingDelivery } = useMutation({
    mutationFn: (deliveryType: 'manual' | 'auto') => updateDeliveryType(id, deliveryType),
    onSuccess: () => {
      toast.success('Delivery type updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-client', id] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const { mutate: changeRateCard, isPending: changingRateCard, variables: changingVars } = useMutation({
    mutationFn: ({ deliveryType, rateCardId }: { deliveryType: string; rateCardId: string | null }) =>
      assignRateCard(id, deliveryType, rateCardId),
    onSuccess: () => {
      toast.success('Rate card updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-client', id] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const { mutate: review, isPending } = useMutation({
    mutationFn: ({ status, reviewNote }: { status: KycStatus; reviewNote?: string }) =>
      kycService.reviewKyc(kyc!._id, { status, reviewNote }),
    onSuccess: () => {
      toast.success('KYC review saved.');
      queryClient.invalidateQueries({ queryKey: ['kyc-by-client', id] });
      queryClient.invalidateQueries({ queryKey: ['admin-client', id] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setModalAction(null);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const downloadDoc = async (doc: { filePath: string; type: string; label: string; originalName: string }) => {
    const url = doc.filePath;
    const ext = doc.originalName.includes('.') ? doc.originalName.slice(doc.originalName.lastIndexOf('.')) : '';
    const docLabel = DOC_LABELS[doc.type] || doc.label;
    const filename = `${kyc?.name ?? 'client'}-${docLabel}${ext}`;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      toast.error('Failed to download document');
    }
  };

  if (clientLoading) {
    return (
      <div className="space-y-4 w-full">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (clientError || !client) {
    return (
      <div className="text-center py-20 text-sm text-gray-500">
        Failed to load client.{' '}
        <button onClick={() => router.back()} className="text-brand underline">Go back</button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push(ROUTES.ADMIN_END_CLIENTS)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-gray-900">{client.name ?? client.email}</h1>
            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[client.status] ?? 'bg-gray-100 text-gray-600'}`}>
              {client.status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">{client.email}</p>
        </div>
      </div>

      {/* Client profile */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Profile</p>
        <InfoRow label="Name" value={client.name} />
        <InfoRow label="Email" value={client.email} />
        <InfoRow label="Joined" value={formatDate(client.createdAt)} />
        <InfoRow label="Status" value={client.status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} />

        {/* Delivery type toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2 text-sm py-2 border-t border-gray-50 mt-1">
          <span className="text-gray-500 sm:w-44 sm:shrink-0">Delivery Type</span>
          <div className="flex items-center gap-2 mt-1.5 sm:mt-0">
            {(['manual', 'auto'] as const).map((type) => (
              <button
                key={type}
                disabled={changingDelivery || !can('clients.update')}
                onClick={() => { if (client.deliveryType !== type) changeDeliveryType(type); }}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-60 ${
                  client.deliveryType === type
                    ? 'bg-brand text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
            {changingDelivery && <span className="text-xs text-gray-400">Saving…</span>}
          </div>
        </div>

        {/* Rate card assignments — one per delivery type */}
        {can('rate_cards.view') && (<div className="border-t border-gray-50 pt-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Rate Card Assignments</p>
          <div className="space-y-2">
            {DELIVERY_TYPES.map((dt) => {
              const assigned = client.rateCardAssignments?.[dt] ?? '';
              const isSaving = changingRateCard && changingVars?.deliveryType === dt;
              const options = rateCards.filter((rc) => rc.rateCardType === dt && !rc.isDefault);
              return (
                <div key={dt} className="flex items-center gap-3">
                  <span className="text-xs text-gray-600 w-40 shrink-0">{DELIVERY_TYPE_LABELS[dt]}</span>
                  <select
                    disabled={changingRateCard || !can('clients.assign_rate_card')}
                    value={assigned}
                    onChange={(e) => changeRateCard({ deliveryType: dt, rateCardId: e.target.value || null })}
                    className="flex-1 max-w-xs px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
                  >
                    <option value="">Default</option>
                    {options.map((rc) => (
                      <option key={rc.id} value={rc.id}>{rc.name}</option>
                    ))}
                  </select>
                  {isSaving && <span className="text-xs text-gray-400">Saving…</span>}
                </div>
              );
            })}
          </div>
        </div>)}
      </div>

      {/* KYC section */}
      {!can('kyc.view') ? null : kycLoading ? (
        <div className="h-32 bg-gray-100 rounded-xl animate-pulse" />
      ) : !kyc ? (
        <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
          <FileText size={32} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-500">No KYC submitted yet</p>
          <p className="text-xs text-gray-400 mt-1">This client hasn't submitted their KYC documents.</p>
        </div>
      ) : (
        <>
          {/* KYC review note */}
          {kyc.reviewNote && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
              <p className="font-medium mb-1">Review note</p>
              <p>{kyc.reviewNote}</p>
              {kyc.reviewedAt && <p className="text-xs mt-2 text-amber-600">Reviewed {formatDate(kyc.reviewedAt)}</p>}
            </div>
          )}

          {/* KYC status bar */}
          <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 px-5 py-3.5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">KYC Status</p>
              <p className="text-sm text-gray-500 mt-0.5">Submitted {formatDate(kyc.submittedAt)}</p>
            </div>
            <StatusBadge status={kyc.status} />
          </div>

          {/* Contact */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Contact</p>
            <InfoRow label="Name" value={kyc.name} />
            <InfoRow label="Email" value={kyc.email} />
            <InfoRow label="Mobile" value={kyc.mobile} />
            {kyc.alternateEmails?.length > 0 && (
              <InfoRow label="Alternate Emails" value={kyc.alternateEmails.join(', ')} />
            )}
            {kyc.alternateMobiles?.length > 0 && (
              <InfoRow label="Alternate Mobiles" value={kyc.alternateMobiles.join(', ')} />
            )}
            <InfoRow label="Address" value={[kyc.address.line1, kyc.address.line2, kyc.address.city, kyc.address.state, kyc.address.pincode, kyc.address.country].filter(Boolean).join(', ')} />
          </div>

          {/* Business */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Business</p>
            <InfoRow label="Type" value={BUSINESS_TYPE_LABELS[kyc.businessType]} />
            <InfoRow label="Business Name" value={kyc.businessName} />
            <InfoRow label="PAN" value={kyc.pan} />
            <InfoRow label="GSTIN" value={kyc.gstin} />
            <InfoRow label="Aadhaar Last 4" value={kyc.aadhaarLast4} />
            <InfoRow label="TAN" value={kyc.tan} />
            <InfoRow label="IEC" value={kyc.iec} />
            <InfoRow label="Ad Code" value={kyc.adCode} />
          </div>

          {/* Bank */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Bank Details</p>
            <InfoRow label="Account Number" value={kyc.bankAccountNumber} />
            <InfoRow label="IFSC" value={kyc.bankIfsc} />
            <InfoRow label="Bank Name" value={kyc.bankName} />
          </div>

          {/* Documents */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Documents</p>
            {kyc.documents.length === 0 ? (
              <p className="text-sm text-gray-400">No documents uploaded.</p>
            ) : (
              <div className="space-y-2">
                {kyc.documents.map((doc, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm py-2 border-b border-gray-50 last:border-0">
                    <span className="font-medium text-gray-700 w-44 shrink-0">{DOC_LABELS[doc.type] || doc.label}</span>
                    <span className="text-gray-500 truncate flex-1">{doc.originalName}</span>
                    <a
                      href={doc.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="View"
                      className="shrink-0 text-gray-400 hover:text-brand transition-colors"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <button
                      type="button"
                      title={`Download ${DOC_LABELS[doc.type] || doc.label}`}
                      onClick={() => downloadDoc(doc)}
                      className="shrink-0 text-gray-400 hover:text-brand transition-colors"
                    >
                      <Download size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Review actions */}
          {can('kyc.review') && kyc.status !== 'approved' && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-4">Review Action</p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setModalAction('approved')}
                  className="flex-1 sm:flex-none px-4 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-center"
                >
                  Approve
                </button>
                <button
                  onClick={() => setModalAction('on_hold')}
                  className="flex-1 sm:flex-none px-4 py-2.5 text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition-colors text-center"
                >
                  On Hold
                </button>
                <button
                  onClick={() => setModalAction('rejected')}
                  className="flex-1 sm:flex-none px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors text-center"
                >
                  Reject
                </button>
              </div>
            </div>
          )}

          {/* KYC Activity Timeline */}
          {kycActivity.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-4">
                <History size={14} className="text-gray-400" />
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">KYC Activity</p>
              </div>
              <div className="relative">
                <div className="absolute left-[7px] top-2 bottom-2 w-px bg-gray-100" />
                <div className="space-y-4">
                  {kycActivity.map((log) => {
                    const cfg = KYC_ACTIVITY_CONFIG[log.action] ?? {
                      icon: History,
                      color: 'text-gray-400',
                      bg: 'bg-gray-100',
                      label: log.action.replace(/_/g, ' '),
                    };
                    const Icon = cfg.icon;
                    return (
                      <div key={log.id} className="flex gap-3 pl-1">
                        <div className={`h-4 w-4 mt-0.5 rounded-full ${cfg.bg} flex items-center justify-center shrink-0`}>
                          <Icon size={10} className={cfg.color} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{cfg.label}</p>
                          {!!log.details?.reviewNote && (
                            <p className="mt-0.5 text-xs text-gray-500 italic">&ldquo;{String(log.details.reviewNote)}&rdquo;</p>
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
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {modalAction && (
        <ReviewModal
          action={modalAction}
          loading={isPending}
          onClose={() => setModalAction(null)}
          onConfirm={(note) => review({ status: modalAction, reviewNote: note })}
        />
      )}
    </div>
  );
}
