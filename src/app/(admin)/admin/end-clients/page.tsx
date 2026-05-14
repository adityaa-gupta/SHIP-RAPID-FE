"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { kycService } from "@/services/kycService";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { BUSINESS_TYPE_LABELS, type KycStatus } from "@/types/kyc";
import { ROUTES } from "@/constants/routes";

const FILTER_TABS: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Submitted", value: "submitted" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "On Hold", value: "on_hold" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminEndClientsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["kyc-list", statusFilter, search, page],
    queryFn: () =>
      kycService.listKyc({
        status: statusFilter || undefined,
        search: search || undefined,
        page,
        limit: 20,
      }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleTabChange = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">End-Clients</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review KYC submissions and manage end-client status.
          </p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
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

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-sm">
        <div className="flex-1 relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search by email or business..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <button
          type="submit"
          className="px-4 h-9 text-sm bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors"
        >
          Search
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSearchInput("");
              setPage(1);
            }}
            className="px-3 h-9 text-sm text-gray-500 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Clear
          </button>
        )}
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-gray-100 text-left">
                <th className="px-5 py-3.5 font-medium text-gray-500">
                  Business
                </th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Email</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">Type</th>
                <th className="px-5 py-3.5 font-medium text-gray-500">
                  Submitted
                </th>
                <th className="px-5 py-3.5 font-medium text-gray-500">
                  Status
                </th>
                <th className="px-5 py-3.5"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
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
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-red-500"
                  >
                    Failed to load. Please refresh.
                  </td>
                </tr>
              )}
              {!isLoading && !isError && data?.data.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-gray-400"
                  >
                    No end-clients found.
                  </td>
                </tr>
              )}
              {!isLoading &&
                data?.data.map((item) => (
                  <tr
                    key={item._id}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {item.businessName}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{item.email}</td>
                    <td className="px-5 py-4 text-gray-600">
                      {BUSINESS_TYPE_LABELS[item.businessType]}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(item.submittedAt)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={item.status as KycStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      {item.status !== "draft" && (
                        <Link
                          href={`${ROUTES.ADMIN_END_CLIENTS}/${item._id}`}
                          className="text-xs font-medium text-brand hover:underline"
                        >
                          Review →
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {/* end overflow-x-auto */}
        {/* Pagination */}
        {data && data.meta.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <span>
              {(page - 1) * data.meta.limit + 1}–
              {Math.min(page * data.meta.limit, data.meta.total)} of{" "}
              {data.meta.total}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-3">
                Page {page} of {data.meta.totalPages}
              </span>
              <button
                onClick={() =>
                  setPage((p) => Math.min(data.meta.totalPages, p + 1))
                }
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
