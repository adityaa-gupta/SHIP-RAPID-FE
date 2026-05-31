"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  X,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { usePincodeAutofill } from "@/hooks/usePincodeAutofill";
import { useAuthStore } from "@/store/authStore";
import { kycService } from "@/services/kycService";
import { extractApiError } from "@/utils/apiError";
import { ROUTES } from "@/constants/routes";
import {
  REQUIRED_DOCS,
  OPTIONAL_DOCS,
  DOC_LABELS,
  BUSINESS_TYPE_LABELS,
  type BusinessType,
  type Kyc,
} from "@/types/kyc";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/shared/StatusBadge";

// ─── Zod schema for text fields ──────────────────────────────────────────────
const kycSchema = z.object({
  addressLine1: z.string().min(1, "Address is required"),
  addressLine2: z.string().optional(),
  addressCity: z.string().min(1, "City is required"),
  addressState: z.string().min(1, "State is required"),
  addressPincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
  addressCountry: z.string().min(1, "Country is required"),
  businessName: z.string().min(2, "Business name is required"),
  businessType: z.enum([
    "domestic_individual",
    "domestic_company",
    "international_individual",
    "international_company",
  ]),
  gstin: z.string().optional(),
  pan: z
    .string()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN (e.g. ABCDE1234F)"),
  aadhaarLast4: z.string().regex(/^\d{4}$/, "Enter last 4 digits of Aadhaar"),
  tan: z.string().optional(),
  iec: z.string().optional(),
  adCode: z.string().optional(),
  bankAccountNumber: z.string().min(9, "Enter a valid account number").max(18),
  bankIfsc: z
    .string()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC (e.g. SBIN0123456)"),
  bankName: z.string().min(2, "Bank name is required"),
});
type KycFormValues = z.infer<typeof kycSchema>;

// ─── Sub-components ──────────────────────────────────────────────────────────

function Section({
  title,
  children,
  subtitle,
}: {
  title: string;
  children: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden h-fit">
      <div className="px-4 py-3.5 border-b border-gray-100">
        <h2 className="text-xs font-semibold text-gray-900 uppercase tracking-wide">
          {title}
        </h2>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}

function ReadOnlyField({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
      </label>
      <div className="flex items-center h-10 px-3 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500 select-none">
        {value}
      </div>
      {note && <p className="mt-1 text-xs text-gray-400">{note}</p>}
    </div>
  );
}

function DocSlot({
  docType,
  label,
  existingDoc,
  onFileChange,
  selectedFile,
  optional = false,
}: {
  docType: string;
  label: string;
  existingDoc?: { originalName: string; filePath: string };
  onFileChange: (type: string, file: File | null) => void;
  selectedFile: File | null;
  optional?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const displayName = selectedFile
    ? selectedFile.name
    : existingDoc
      ? existingDoc.originalName
      : null;

  return (
    <div className={`rounded-lg border p-3 space-y-2 ${optional ? 'border-dashed border-gray-200 bg-white' : 'border-gray-200 bg-gray-50'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-700">
          {label}{optional ? <span className="ml-1 text-gray-400">(optional)</span> : <span className="ml-0.5 text-red-500"> *</span>}
        </span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="shrink-0 text-xs px-2.5 py-1 rounded-md border border-gray-300 hover:border-brand hover:text-brand transition-colors"
        >
          {existingDoc && !selectedFile ? "Replace" : "Choose file"}
        </button>
      </div>
      {displayName ? (
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded truncate flex-1">
            {displayName}
          </span>
          {existingDoc && !selectedFile && (
            <a
              href={existingDoc.filePath}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand shrink-0"
            >
              <ExternalLink size={12} />
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              onFileChange(docType, null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="text-gray-400 hover:text-red-500 transition-colors shrink-0"
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        <p className="text-xs text-gray-400">No file selected</p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf"
        className="hidden"
        onChange={(e) => onFileChange(docType, e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

// ─── Read-only view after approval ───────────────────────────────────────────
function ApprovedView({ kyc }: { kyc: Kyc }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm">
        <CheckCircle size={18} className="shrink-0" />
        <span>Your KYC is verified. You can now place orders.</span>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-3 text-sm">
        <p>
          <span className="font-medium text-gray-700 w-40 inline-block">
            Business:
          </span>{" "}
          {kyc.businessName}
        </p>
        <p>
          <span className="font-medium text-gray-700 w-40 inline-block">
            Type:
          </span>{" "}
          {BUSINESS_TYPE_LABELS[kyc.businessType]}
        </p>
        <p>
          <span className="font-medium text-gray-700 w-40 inline-block">
            PAN:
          </span>{" "}
          {kyc.pan}
        </p>
        {kyc.gstin && (
          <p>
            <span className="font-medium text-gray-700 w-40 inline-block">
              GSTIN:
            </span>{" "}
            {kyc.gstin}
          </p>
        )}
        <p>
          <span className="font-medium text-gray-700 w-40 inline-block">
            Address:
          </span>{" "}
          {kyc.address.line1}, {kyc.address.city}, {kyc.address.state} —{" "}
          {kyc.address.pincode}
        </p>
        <p>
          <span className="font-medium text-gray-700 w-40 inline-block">
            Bank:
          </span>{" "}
          {kyc.bankName} · {kyc.bankIfsc}
        </p>
      </div>
      {kyc.documents.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <p className="text-sm font-semibold text-gray-700 mb-3">Documents</p>
          <div className="space-y-2">
            {kyc.documents.map((doc, i) => (
              <a
                key={i}
                href={doc.filePath}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-brand hover:underline"
              >
                <ExternalLink size={13} /> {doc.label} — {doc.originalName}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function KycPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: kyc, isLoading } = useQuery({
    queryKey: ["kyc-me"],
    queryFn: kycService.getMyKyc,
    enabled: !!user,
  });

  // File state
  const [docFiles, setDocFiles] = useState<Record<string, File | null>>({});
  const [extraDocs, setExtraDocs] = useState<
    { id: string; label: string; file: File | null }[]
  >([]);

  // Alternate contacts
  const [alternateEmails, setAlternateEmails] = useState<string[]>([]);
  const [alternateMobiles, setAlternateMobiles] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const form = useForm<KycFormValues>({
    resolver: zodResolver(kycSchema),
    defaultValues: {
      addressCountry: "India",
      businessType: "domestic_individual",
    },
    values: kyc
      ? {
          addressLine1: kyc.address.line1,
          addressLine2: kyc.address.line2 ?? "",
          addressCity: kyc.address.city,
          addressState: kyc.address.state,
          addressPincode: kyc.address.pincode,
          addressCountry: kyc.address.country,
          businessName: kyc.businessName,
          businessType: kyc.businessType,
          gstin: kyc.gstin ?? "",
          pan: kyc.pan,
          aadhaarLast4: kyc.aadhaarLast4,
          tan: kyc.tan ?? "",
          iec: kyc.iec ?? "",
          adCode: kyc.adCode ?? "",
          bankAccountNumber: kyc.bankAccountNumber,
          bankIfsc: kyc.bankIfsc,
          bankName: kyc.bankName,
        }
      : undefined,
  });

  const { register, handleSubmit, watch, getValues, formState: { errors }, reset } = form;

  const { loading: pincodeLoading, notFound: pincodeNotFound } = usePincodeAutofill(
    form,
    'addressPincode',
    'addressCity',
    'addressState',
  );

  const businessType = watch("businessType") as BusinessType;
  const requiredDocTypes = REQUIRED_DOCS[businessType] ?? [];
  const optionalDocTypes = OPTIONAL_DOCS[businessType] ?? [];

  const handleDocFile = (type: string, file: File | null) => {
    setDocFiles((prev) => ({ ...prev, [type]: file }));
  };

  const addExtraDoc = () => {
    setExtraDocs((prev) => [
      ...prev,
      { id: crypto.randomUUID(), label: "", file: null },
    ]);
  };

  const removeExtraDoc = (id: string) => {
    setExtraDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSaveDraft = async () => {
    // Get all form values without validation
    const data = getValues();
    await onSubmit(data, true);
  };

  const onSubmit = async (data: KycFormValues, isDraft: boolean = false) => {
    if (!isDraft && (!user?.name || !user?.mobile)) {
      toast.error("Please set your name and mobile number in Profile first.");
      router.push(ROUTES.CLIENT_PROFILE);
      return;
    }

    if (isDraft) setSavingDraft(true);
    else setSubmitting(true);

    try {
      const fd = new FormData();

      // Text fields
      (Object.entries(data) as [string, string][]).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });

      // Alternate contacts
      alternateEmails.forEach((e) => fd.append("alternateEmails", e));
      alternateMobiles.forEach((m) => fd.append("alternateMobiles", m));

      // Required doc files (only for submit, not draft)
      if (!isDraft) {
        requiredDocTypes.forEach((type) => {
          const file = docFiles[type];
          if (file) fd.append(type, file);
        });
      } else {
        // For draft, include only the files that are selected
        Object.entries(docFiles).forEach(([type, file]) => {
          if (file) fd.append(type, file);
        });
      }

      // Extra docs
      extraDocs.forEach((doc, i) => {
        if (doc.file) {
          fd.append(`extra_${i}`, doc.file);
          fd.append(`extraLabel_${i}`, doc.label || doc.file.name);
        }
      });

      if (isDraft) {
        await kycService.saveKycDraft(fd);
        await queryClient.invalidateQueries({ queryKey: ["kyc-me"] });
        toast.success("KYC draft saved — you can complete it anytime.");
        // Refresh page after draft is saved
        setTimeout(() => window.location.reload(), 500);
      } else {
        await kycService.submitKyc(fd);
        await queryClient.invalidateQueries({ queryKey: ["kyc-me"] });
        toast.success("KYC submitted — we'll review within 24 hours.");
        setEditMode(false);
        setDocFiles({});
        setExtraDocs([]);
      }
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingDraft(false);
      setSubmitting(false);
    }
  };

  if (!user) return null;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const showForm =
    !kyc ||
    kyc.status === "draft" ||
    kyc.status === "rejected" ||
    kyc.status === "on_hold" ||
    editMode;
  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            KYC Verification
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Submit your business and identity documents for verification.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {kyc && <StatusBadge status={kyc.status} />}
          {showForm && (
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                form="kyc-form"
                loading={submitting}
                disabled={submitting || savingDraft}
                className="whitespace-nowrap"
              >
                {kyc ? "Update KYC" : "Submit KYC"}
              </Button>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={submitting || savingDraft}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
              >
                {savingDraft ? "Saving..." : "Save Draft"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Profile incomplete warning */}
      {(!user.name || !user.mobile) && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm">
          <AlertCircle size={16} className="shrink-0" />
          <span>
            Please set your name and mobile number in{" "}
            <button
              onClick={() => router.push(ROUTES.CLIENT_PROFILE)}
              className="font-medium underline"
            >
              Profile
            </button>{" "}
            before submitting KYC.
          </span>
        </div>
      )}

      {/* Review note for rejected/on_hold */}
      {kyc?.reviewNote &&
        (kyc.status === "rejected" || kyc.status === "on_hold") && (
          <div
            className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${
              kyc.status === "rejected"
                ? "bg-red-50 border-red-200 text-red-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-medium mb-1">Admin note:</p>
              <p>{kyc.reviewNote}</p>
            </div>
          </div>
        )}

      {/* Submitted — read-only with update option */}
      {kyc?.status === "submitted" && !editMode && (
        <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-sm">
          <Clock size={16} className="shrink-0" />
          <span className="flex-1">Your KYC is under review.</span>
          <button
            onClick={() => setEditMode(true)}
            className="text-xs font-medium underline shrink-0"
          >
            Update submission
          </button>
        </div>
      )}

      {/* Draft — allow editing */}
      {kyc?.status === "draft" && !editMode && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm">
          <Clock size={16} className="shrink-0" />
          <span className="flex-1">
            You have a draft KYC. Complete it and submit for review.
          </span>
          <button
            onClick={() => setEditMode(true)}
            className="text-xs font-medium underline shrink-0"
          >
            Continue editing
          </button>
        </div>
      )}

      {/* Approved — read-only view */}
      {kyc?.status === "approved" && <ApprovedView kyc={kyc} />}
      {/* KYC Form */}
      {showForm && (
        <form
          id="kyc-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit((data) => onSubmit(data, false))();
          }}
          className="space-y-4"
        >
          {/* 3-column grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            {/* ── Col 1: Contact Info ── */}
            <Section title="Contact Info">
              <ReadOnlyField
                label="Email"
                value={user.email}
                note="Cannot be changed here."
              />
              {alternateEmails.map((email, i) => (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label={i === 0 ? "Alternate Email" : ""}
                      type="email"
                      placeholder="alternate@email.com"
                      value={email}
                      onChange={(e) => {
                        const c = [...alternateEmails];
                        c[i] = e.target.value;
                        setAlternateEmails(c);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAlternateEmails((p) => p.filter((_, j) => j !== i))
                    }
                    className="mb-0.5 text-gray-400 hover:text-red-500"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setAlternateEmails((p) => [...p, ""])}
                className="flex items-center gap-1.5 text-xs text-brand hover:underline w-fit"
              >
                <Plus size={13} /> Add alternate email
              </button>
              <ReadOnlyField
                label="Name"
                value={user.name || "Not set — go to Profile"}
                note="Managed in Profile."
              />
              <ReadOnlyField
                label="Mobile"
                value={user.mobile || "Not set — go to Profile"}
                note="Managed in Profile."
              />
              {alternateMobiles.map((mob, i) => (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label={i === 0 ? "Alternate Mobile" : ""}
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit mobile"
                      value={mob}
                      onChange={(e) => {
                        const c = [...alternateMobiles];
                        c[i] = e.target.value;
                        setAlternateMobiles(c);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAlternateMobiles((p) => p.filter((_, j) => j !== i))
                    }
                    className="mb-0.5 text-gray-400 hover:text-red-500"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setAlternateMobiles((p) => [...p, ""])}
                className="flex items-center gap-1.5 text-xs text-brand hover:underline w-fit"
              >
                <Plus size={13} /> Add alternate mobile
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Pincode"
                  placeholder="6-digit — city & state auto-fill"
                  inputMode="numeric"
                  maxLength={6}
                  error={errors.addressPincode?.message}
                  endIcon={pincodeLoading ? <Loader2 size={14} className="animate-spin" /> : undefined}
                  {...register("addressPincode")}
                />
                <Input
                  label="Country"
                  placeholder="Country"
                  error={errors.addressCountry?.message}
                  {...register("addressCountry")}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="City"
                  placeholder="Auto-filled from pincode"
                  error={errors.addressCity?.message}
                  {...register("addressCity")}
                />
                <Input
                  label="State"
                  placeholder="Auto-filled from pincode"
                  error={errors.addressState?.message}
                  {...register("addressState")}
                />
              </div>
              <Input
                label="Address Line 1"
                placeholder="House / Flat / Street"
                error={errors.addressLine1?.message}
                {...register("addressLine1")}
              />
              <Input
                label="Address Line 2"
                placeholder="Area / Landmark (optional)"
                {...register("addressLine2")}
              />
            </Section>

            {/* ── Col 2: Business Details ── */}
            <Section title="Business Details">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Business Type *
                </label>
                <select
                  {...register("businessType")}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  {(
                    Object.entries(BUSINESS_TYPE_LABELS) as [
                      BusinessType,
                      string,
                    ][]
                  ).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Business Name"
                placeholder="Registered business name"
                error={errors.businessName?.message}
                {...register("businessName")}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="PAN"
                  placeholder="ABCDE1234F"
                  className="uppercase"
                  error={errors.pan?.message}
                  {...register("pan")}
                />
                <Input
                  label="Aadhaar Last 4"
                  placeholder="1234"
                  inputMode="numeric"
                  maxLength={4}
                  error={errors.aadhaarLast4?.message}
                  {...register("aadhaarLast4")}
                />
              </div>
              <Input
                label="GSTIN"
                placeholder="22AAAAA0000A1Z5 (optional)"
                error={errors.gstin?.message}
                {...register("gstin")}
              />
              {(businessType === "domestic_company" ||
                businessType === "international_company") && (
                <Input
                  label="TAN"
                  placeholder="TAN number"
                  error={errors.tan?.message}
                  {...register("tan")}
                />
              )}
              {businessType === "international_company" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="IEC"
                    placeholder="IEC number"
                    error={errors.iec?.message}
                    {...register("iec")}
                  />
                  <Input
                    label="Ad Code"
                    placeholder="Ad code"
                    error={errors.adCode?.message}
                    {...register("adCode")}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Bank Account No."
                  placeholder="Account number"
                  error={errors.bankAccountNumber?.message}
                  {...register("bankAccountNumber")}
                />
                <Input
                  label="Bank IFSC"
                  placeholder="SBIN0123456"
                  className="uppercase"
                  error={errors.bankIfsc?.message}
                  {...register("bankIfsc")}
                />
              </div>
              <Input
                label="Bank Name"
                placeholder="Bank name"
                error={errors.bankName?.message}
                {...register("bankName")}
              />
            </Section>

            {/* ── Col 3: Documents ── */}
            <Section
              title="Documents"
              subtitle="JPG, PNG or PDF · max 5 MB each"
            >
              {requiredDocTypes.map((type) => (
                <DocSlot
                  key={type}
                  docType={type}
                  label={DOC_LABELS[type] || type}
                  existingDoc={kyc?.documents.find((d) => d.type === type)}
                  selectedFile={docFiles[type] ?? null}
                  onFileChange={handleDocFile}
                />
              ))}
              {optionalDocTypes.length > 0 && (
                <div className="pt-1">
                  <p className="text-xs text-gray-400 mb-2">Upload whichever applies:</p>
                  {optionalDocTypes.map((type) => (
                    <DocSlot
                      key={type}
                      docType={type}
                      label={DOC_LABELS[type] || type}
                      existingDoc={kyc?.documents.find((d) => d.type === type)}
                      selectedFile={docFiles[type] ?? null}
                      onFileChange={handleDocFile}
                      optional
                    />
                  ))}
                </div>
              )}
              {extraDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-lg border border-dashed border-gray-300 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Document label"
                      value={doc.label}
                      onChange={(e) =>
                        setExtraDocs((prev) =>
                          prev.map((d) =>
                            d.id === doc.id
                              ? { ...d, label: e.target.value }
                              : d,
                          ),
                        )
                      }
                      className="flex-1 h-8 px-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand"
                    />
                    <button
                      type="button"
                      onClick={() => removeExtraDoc(doc.id)}
                      className="text-gray-400 hover:text-red-500 shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-xs text-gray-400 flex-1 truncate">
                      {doc.file ? doc.file.name : "No file selected"}
                    </span>
                    <span className="shrink-0 text-xs px-2.5 py-1 rounded-md border border-gray-300 hover:border-brand hover:text-brand transition-colors">
                      Choose file
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        setExtraDocs((prev) =>
                          prev.map((d) =>
                            d.id === doc.id
                              ? { ...d, file: e.target.files?.[0] ?? null }
                              : d,
                          ),
                        )
                      }
                    />
                  </label>
                </div>
              ))}
              <button
                type="button"
                onClick={addExtraDoc}
                className="flex items-center gap-1.5 text-xs text-brand hover:underline"
              >
                <Plus size={13} /> Add more document
              </button>
            </Section>
          </div>
          {/* end 3-col grid */}

          {/* Cancel button at bottom */}
          {editMode && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditMode(false);
                  reset();
                  setDocFiles({});
                  setExtraDocs([]);
                }}
                className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
