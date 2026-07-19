import { INTERNATIONAL_SUBTYPES, DOCUMENT_TYPES, InternationalSubtype, DocumentType } from '@/constants/internationalShipment';

interface RequirementInput {
  subtype:           InternationalSubtype;
  isGstInvoice:      boolean;
  hasDangerousGoods: boolean;
}

/**
 * Mirror of the BE helper. Single source of truth for which document types
 * are required for a given international order shape. Wizard renders an
 * upload tile for each entry; submit endpoint re-validates server-side.
 */
export function requiredDocumentsFor(input: RequirementInput): DocumentType[] {
  const docs: DocumentType[] = [];

  if (input.subtype === INTERNATIONAL_SUBTYPES.CSB_IV) {
    docs.push(DOCUMENT_TYPES.AADHAAR);
  } else {
    docs.push(
      DOCUMENT_TYPES.PAN,
      DOCUMENT_TYPES.GST_CERTIFICATE,
      DOCUMENT_TYPES.IEC_CERTIFICATE,
      DOCUMENT_TYPES.AD_CODE,
      DOCUMENT_TYPES.COMMERCIAL_INVOICE,
    );
  }

  if (!input.isGstInvoice) docs.push(DOCUMENT_TYPES.LUT);
  if (input.hasDangerousGoods) docs.push(DOCUMENT_TYPES.MSDS);

  return docs;
}
