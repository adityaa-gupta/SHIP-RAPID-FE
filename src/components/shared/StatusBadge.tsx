import type { KycStatus } from "@/types/kyc";
import type { UserStatus } from "@/types/auth";

type Status = KycStatus | UserStatus;

const CONFIG: Record<string, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-gray-50 text-gray-700" },
  submitted: { label: "Submitted", className: "bg-blue-50 text-blue-700" },
  approved: { label: "Approved", className: "bg-green-50 text-green-700" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-700" },
  on_hold: { label: "On Hold", className: "bg-amber-50 text-amber-700" },
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700" },
  inactive: { label: "Inactive", className: "bg-gray-100 text-gray-600" },
};

export function StatusBadge({ status }: { status: Status }) {
  const cfg = CONFIG[status] ?? {
    label: status,
    className: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
