"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  Search, ChevronLeft, ChevronRight, ChevronUp, ChevronDown,
  UserPlus, ShoppingBag, Download,
  MoreHorizontal, Mail, Activity, Users, Eye, ClipboardCheck,
} from "lucide-react";
import { MultiSelectDropdown } from "@/components/ui/MultiSelectDropdown";
import type { MultiSelectOption } from "@/components/ui/MultiSelectDropdown";
import { toast } from "sonner";
import { listClients, resendInvite, updateClientStatus } from "@/services/clientService";
import { downloadCsv } from "@/utils/downloadCsv";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { ROUTES } from "@/constants/routes";
import { InviteClientModal } from "./InviteClientModal";
import { CreateClientModal } from "./CreateClientModal";
import { PlaceOrderModal } from "../orders/PlaceOrderModal";
import { ClientActivityModal } from "./ClientActivityModal";
import { useCan } from '@/hooks/useCan';
import { extractApiError } from '@/utils/apiError';

const STATUS_COLORS: Record<string, string> = {
  invited:  "bg-amber-100 text-amber-700",
  pending:  "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-600",
  on_hold:  "bg-orange-100 text-orange-700",
  inactive: "bg-gray-100 text-gray-500",
};

const STATUS_LABELS: Record<string, string> = {
  pending:  'KYC Under Review',
  invited:  'Invited',
  approved: 'Approved',
  rejected: 'Rejected',
  on_hold:  'On Hold',
  inactive: 'Inactive',
};

function formatStatus(s: string) {
  return STATUS_LABELS[s] ?? s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface ActionsMenuProps {
  clientId: string;
  clientName: string;
  status: string;
  kycStatus: string | null;
  onPlaceOrder: () => void;
  onViewActivity: () => void;
  onResendInvite: () => void;
  onViewDetails: () => void;
  onToggleDisable: () => void;
}

function ActionsMenu({ clientId, clientName, status, kycStatus, onPlaceOrder, onViewActivity, onResendInvite, onViewDetails, onToggleDisable }: ActionsMenuProps) {
  const can = useCan();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function handleToggle() {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
    setOpen((o) => !o);
  }

  return (
    <>
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
      >
        <MoreHorizontal size={16} />
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          style={{ position: "fixed", top: pos.top, right: pos.right }}
          className="z-50 w-44 bg-white border border-gray-200 rounded-lg shadow-lg py-1"
        >
          <button
            onClick={() => { onViewDetails(); setOpen(false); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <Eye size={14} />
            View Details
          </button>
          {can('kyc.review') && kycStatus === "submitted" && (
            <button
              onClick={() => { onViewDetails(); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 font-medium"
            >
              <ClipboardCheck size={14} />
              Review KYC
            </button>
          )}
          {can('orders.create') && (<button
            onClick={() => { onPlaceOrder(); setOpen(false); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <ShoppingBag size={14} />
            Place Order
          </button>)}
          {can('clients.create') && status === "invited" && (
            <button
              onClick={() => { onResendInvite(); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <Mail size={14} />
              Resend Invite
            </button>
          )}
          {can('audit_logs.view') && (<button
            onClick={() => { onViewActivity(); setOpen(false); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <Activity size={14} />
            View Activity
          </button>)}
          {can('clients.update') && status !== 'invited' && (
            <>
              <div className="my-1 border-t border-gray-100" />
              <button
                onClick={() => { onToggleDisable(); setOpen(false); }}
                className={`flex items-center gap-2 w-full px-3 py-2 text-sm ${status === 'inactive' ? 'text-green-700 hover:bg-green-50' : 'text-red-600 hover:bg-red-50'}`}
              >
                {status === 'inactive' ? 'Enable Account' : 'Disable Account'}
              </button>
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

export default function AdminEndClientsPage() {
  const router = useRouter();
  const can = useCan();
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [deliveryTypes, setDeliveryTypes] = useState<string[]>([]);
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [orderTarget, setOrderTarget] = useState<{ id: string; name: string; status: string } | null>(null);
  const [activityTarget, setActivityTarget] = useState<{ id: string; name: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  const queryClient = useQueryClient();

  const DELIVERY_TYPE_OPTIONS: MultiSelectOption[] = [
    { value: "manual", label: "Manual" },
    { value: "auto",   label: "Auto" },
  ];

  const clientParams = {
    page,
    limit:        10,
    status:       statusFilter || undefined,
    deliveryType: deliveryTypes.length > 0 && deliveryTypes.length < DELIVERY_TYPE_OPTIONS.length
      ? deliveryTypes.join(',')
      : undefined,
    search:       search || undefined,
    sort:         sort === "asc" ? "createdAt" : "-createdAt",
  };

  const { data, isLoading, isError } = useQuery({
    queryKey:        ["clients", clientParams],
    queryFn:         () => listClients(clientParams),
    placeholderData: keepPreviousData,
  });

  // Prefetch next page so clicking "Next" is instant
  useEffect(() => {
    if (data && page < data.meta.totalPages) {
      const nextParams = { ...clientParams, page: page + 1 };
      queryClient.prefetchQuery({
        queryKey: ["clients", nextParams],
        queryFn:  () => listClients(nextParams),
      });
    }
  }, [data, page, queryClient]);

  const resendMutation = useMutation({
    mutationFn: (clientId: string) => resendInvite(clientId),
    onSuccess: () => toast.success("Invite resent successfully"),
    onError: () => toast.error("Failed to resend invite"),
  });

  const disableMutation = useMutation({
    mutationFn: ({ clientId, currentStatus, kycStatus }: { clientId: string; currentStatus: string; kycStatus: string | null }) =>
      updateClientStatus(clientId, currentStatus === 'inactive'
        ? (kycStatus === 'approved' ? 'approved' : 'pending')
        : 'inactive'),
    onSuccess: (_, { currentStatus }) => {
      toast.success(currentStatus === 'inactive' ? 'Account enabled' : 'Account disabled');
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  async function handleExport() {
    setExporting(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await downloadCsv(API_ENDPOINTS.ADMIN_CLIENTS.EXPORT, `clients-${date}.csv`, {
        status:       statusFilter || undefined,
        deliveryType: deliveryTypes.length > 0 && deliveryTypes.length < DELIVERY_TYPE_OPTIONS.length
          ? deliveryTypes.join(',')
          : undefined,
        search:       search       || undefined,
      });
    } catch {
      toast.error("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const STATUS_TABS = [
    { label: "All", value: "" },
    { label: "Invited", value: "invited" },
    { label: "KYC Under Review", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "On Hold", value: "on_hold" },
    { label: "Rejected", value: "rejected" },
    { label: "Inactive", value: "inactive" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">End-Clients</h1>
          <p className="mt-1 text-sm text-gray-500">
            Invite and manage end-clients, review KYC submissions.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {can('clients.export') && (<button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-2 px-4 h-9 text-sm font-medium border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-60"
          >
            <Download size={15} />
            {exporting ? "Exporting…" : "Export CSV"}
          </button>)}
          {can('clients.create') && (<button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 h-9 text-sm font-medium border border-brand text-brand bg-white rounded-lg hover:bg-orange-50 transition-colors"
          >
            <UserPlus size={15} />
            Create Account
          </button>)}
          {can('clients.create') && (<button
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 px-4 h-9 text-sm font-medium bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors"
          >
            <UserPlus size={15} />
            Invite Client
          </button>)}
        </div>
      </div>

      {showInviteModal && (
        <InviteClientModal onClose={() => setShowInviteModal(false)} />
      )}
      {showCreateModal && (
        <CreateClientModal onClose={() => setShowCreateModal(false)} />
      )}
      {orderTarget && (
        <PlaceOrderModal
          preselectedClientId={orderTarget.id}
          preselectedClientName={orderTarget.name}
          preselectedClientStatus={orderTarget.status}
          onClose={() => setOrderTarget(null)}
        />
      )}
      {activityTarget && (
        <ClientActivityModal
          clientId={activityTarget.id}
          clientName={activityTarget.name}
          onClose={() => setActivityTarget(null)}
        />
      )}

      {/* Status filter tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}
            className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              statusFilter === tab.value
                ? "border-brand text-brand"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Delivery type filter + Search row */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-gray-500">Delivery Type:</span>
          <MultiSelectDropdown
            options={DELIVERY_TYPE_OPTIONS}
            selected={deliveryTypes}
            onChange={(v) => { setDeliveryTypes(v); setPage(1); }}
            placeholder="All"
          />
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 w-full sm:max-w-sm flex-1">
        <div className="flex-1 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <button type="submit" className="px-4 h-9 text-sm bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors">
          Search
        </button>
        {search && (
          <button
            type="button"
            onClick={() => { setSearch(""); setSearchInput(""); setPage(1); }}
            className="px-3 h-9 text-sm text-gray-500 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Clear
          </button>
        )}
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-gray-100 text-left">
                <th className="px-5 py-3.5 font-medium text-gray-500">Name</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Email</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Delivery Type</th>
                <th className="px-5 py-3.5">
                  <button
                    onClick={() => { setSort((s) => s === "desc" ? "asc" : "desc"); setPage(1); }}
                    className="flex items-center gap-1 font-medium text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    Joined
                    {sort === "desc" ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
                  </button>
                </th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Status</th>
                <th className="px-5 py-3.5"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-5 py-4">
                      <div className="h-4 bg-gray-100 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))}
              {isError && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-red-500">
                    Failed to load. Please refresh.
                  </td>
                </tr>
              )}
              {!isLoading && !isError && data?.data.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <Users size={32} className="mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-400">No clients found.</p>
                  </td>
                </tr>
              )}
              {!isLoading && data?.data.map((client) => (
                <tr key={client.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4 font-medium text-gray-900">
                    {client.name ?? <span className="text-gray-400 italic">Not set</span>}
                  </td>
                  <td className="px-5 py-4 text-gray-600">{client.email}</td>
                  <td className="px-5 py-4 text-gray-600 capitalize">{client.deliveryType}</td>
                  <td className="px-5 py-4 text-gray-500">{formatDate(client.createdAt)}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[client.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {formatStatus(client.status)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <ActionsMenu
                      clientId={client.id}
                      clientName={client.name ?? client.email}
                      status={client.status}
                      kycStatus={client.kycStatus}
                      onViewDetails={() => router.push(ROUTES.ADMIN_END_CLIENT_DETAIL(client.id))}
                      onPlaceOrder={() => setOrderTarget({ id: client.id, name: client.name ?? client.email, status: client.status })}
                      onViewActivity={() => setActivityTarget({ id: client.id, name: client.name ?? client.email })}
                      onResendInvite={() => resendMutation.mutate(client.id)}
                      onToggleDisable={() => disableMutation.mutate({ clientId: client.id, currentStatus: client.status, kycStatus: client.kycStatus })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && data.meta.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <span>
              {(page - 1) * data.meta.limit + 1}–{Math.min(page * data.meta.limit, data.meta.total)} of {data.meta.total}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-3">Page {page} of {data.meta.totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                disabled={page === data.meta.totalPages}
                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
