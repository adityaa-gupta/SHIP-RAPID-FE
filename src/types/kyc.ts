export type BusinessType =
  | "domestic_individual"
  | "domestic_company"
  | "international_individual"
  | "international_company";

export type KycStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "rejected"
  | "on_hold";

export interface KycDocument {
  type: string;
  label: string;
  filePath: string;
  originalName: string;
  mimeType: string;
  uploadedAt: string;
}

export interface Kyc {
  _id: string;
  endClientId: string;
  email: string;
  name: string;
  mobile: string;
  alternateEmails: string[];
  alternateMobiles: string[];
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  businessName: string;
  businessType: BusinessType;
  gstin?: string;
  pan: string;
  aadhaarLast4: string;
  tan?: string;
  iec?: string;
  adCode?: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankName: string;
  documents: KycDocument[];
  documentUrls?: Record<string, string>;
  status: KycStatus;
  reviewNote?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface KycListItem {
  _id: string;
  endClientId: string;
  email: string;
  name: string;
  businessName: string;
  businessType: BusinessType;
  status: KycStatus;
  submittedAt: string;
}

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  domestic_individual: "Domestic · Individual",
  domestic_company: "Domestic · Company",
  international_individual: "International · Individual",
  international_company: "International · Company",
};

export const REQUIRED_DOCS: Record<BusinessType, string[]> = {
  domestic_individual:     ["pan", "aadhaar", "gst", "cancelled_cheque"],
  domestic_company:        ["pan", "aadhaar", "gst", "tan", "certificate_of_incorporation", "cancelled_cheque"],
  international_individual:["aadhaar", "gst", "pan"],
  international_company:   ["aadhaar", "gst", "pan", "iec", "ad_code", "tan"],
};

// Optional extras — not required but can be uploaded
export const OPTIONAL_DOCS: Partial<Record<BusinessType, string[]>> = {
  domestic_company: ["msme_certificate", "non_msme_declaration"],
};

export const DOC_LABELS: Record<string, string> = {
  pan:                          "PAN Card",
  aadhaar:                      "Aadhaar (Front & Back)",
  gst:                          "GST Certificate",
  cancelled_cheque:             "Cancelled Cheque",
  tan:                          "TAN Certificate",
  certificate_of_incorporation: "Certificate of Incorporation",
  msme_certificate:             "MSME Certificate",
  non_msme_declaration:         "NON-MSME Declaration",
  iec:                          "IEC Certificate",
  ad_code:                      "AD Code Letter",
};
