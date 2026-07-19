export const INTERNATIONAL_SUBTYPES = {
  CSB_IV:           'CSB-IV',
  CSB_V:            'CSB-V',
  COMMERCIAL_CARGO: 'COMMERCIAL_CARGO',
} as const;

export const DOCUMENT_TYPES = {
  AADHAAR:            'aadhaar',
  PAN:                'pan',
  GST_CERTIFICATE:    'gst_certificate',
  IEC_CERTIFICATE:    'iec_certificate',
  AD_CODE:            'ad_code',
  COMMERCIAL_INVOICE: 'commercial_invoice',
  LUT:                'lut',
  MSDS:               'msds',
} as const;

export type InternationalSubtype = (typeof INTERNATIONAL_SUBTYPES)[keyof typeof INTERNATIONAL_SUBTYPES];
export type DocumentType         = (typeof DOCUMENT_TYPES)[keyof typeof DOCUMENT_TYPES];

export const SUBTYPE_LABELS: Record<InternationalSubtype, string> = {
  'CSB-IV':           'CSB-IV — Personal Shipment',
  'CSB-V':            'CSB-V — Business Export',
  'COMMERCIAL_CARGO': 'Commercial / Cargo Shipment',
};

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  aadhaar:            'Aadhaar Card',
  pan:                'PAN Card',
  gst_certificate:    'GST Certificate',
  iec_certificate:    'IEC Certificate',
  ad_code:            'AD Code',
  commercial_invoice: 'Commercial Invoice',
  lut:                'LUT (Letter of Undertaking)',
  msds:               'MSDS (Material Safety Data Sheet)',
};
