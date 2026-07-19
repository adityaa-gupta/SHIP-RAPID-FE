export const INTL_PARTNERS = ['UPS', 'FEDEX', 'DHL', 'ARAMEX', 'GPX'] as const;
export type IntlPartner = (typeof INTL_PARTNERS)[number];

export type IntlBillingType = 'fixed' | 'per_kg';
export type IntlChargeBasis = 'flat' | 'per_kg' | 'per_shipment';
export type IntlShipmentType = 'CSB-IV' | 'CSB-V' | 'COMMERCIAL_CARGO';

export interface IntlZone {
  code: string;
  label: string;
  countries: string[];
  isFallback: boolean;
}

export interface IntlWeightSlab {
  weightFromKg: number;
  weightToKg: number;
  billingType: IntlBillingType;
}

export interface SurchargeRule {
  enabled: boolean;
  basis: IntlChargeBasis;
  value: number;
  min: number | null;
}

export type IntlRateMatrix = Record<string, Record<string, Record<string, number>>>;

// List/summary shape returned by the list endpoint.
export interface IntlRateCardSummary {
  id: string;
  name: string;
  partner: IntlPartner;
  currency: string;
  isActive: boolean;
  isDefault: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  products: string[];
  zoneCount: number;
  createdAt: string;
  updatedAt: string;
}

// Full card returned by the detail endpoint.
export interface IntlRateCard {
  id: string;
  name: string;
  partner: IntlPartner;
  courierId: string | null;
  description: string | null;
  currency: string;
  isActive: boolean;
  isDefault: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  volumetricDivisor: number;
  zones: IntlZone[];
  products: string[];
  weightSlabs: IntlWeightSlab[];
  rateMatrix: IntlRateMatrix;
  allInclusive: boolean;
  fuelSurchargePercent: number | null;
  gstPercent: number | null;
  pss: SurchargeRule | null;
  goGreen: SurchargeRule | null;
  commercialClearance: SurchargeRule | null;
  csbVCharge: SurchargeRule | null;
  oddDimension: SurchargeRule | null;
  usInboundFee: SurchargeRule | null;
  addressCorrection: SurchargeRule | null;
  createdAt: string;
  updatedAt: string;
}

// Payload for create/update (id/timestamps omitted).
export type IntlRateCardFormData = Omit<IntlRateCard, 'id' | 'courierId' | 'createdAt' | 'updatedAt'>;

// Quotes (compare-then-select)
export interface IntlQuoteRequest {
  destinationCountry: string;
  destinationPostcode?: string | null;
  product?: string | null;
  partner?: IntlPartner | null;
  weightGrams: number;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  isCommercial?: boolean;
  shipmentType?: IntlShipmentType | null;
  hasOddDimension?: boolean;
  addressCorrectionRequired?: boolean;
}

export interface IntlQuote {
  rateCardId: string;
  name: string;
  partner: string;
  product: string;
  zone: string;
  deadWeightKg: number;
  volWeightKg: number;
  chargeableKg: number;
  slab: string;
  baseRate: number;
  baseFreight: number;
  fuelSurcharge: number;
  pss: number;
  goGreen: number;
  commercialClearance: number;
  csbV: number;
  oddDimension: number;
  oda: number;
  usInbound: number;
  addressCorrection: number;
  subtotalBeforeGst: number;
  gst: number;
  total: number;
  currency: string;
}

export interface IntlQuotesResponse {
  quotes: IntlQuote[];
  unpriced: { partner: string; rateCardId: string; name: string; reason: string }[];
}

// ODA master
export interface OdaPincode {
  id: string;
  partner: IntlPartner;
  country: string;
  postalCode: string;
  charge: number;
  isActive: boolean;
  createdAt: string;
}
