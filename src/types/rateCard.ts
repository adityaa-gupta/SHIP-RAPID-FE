export const DELIVERY_TYPES = ['b2b', 'b2c', 'sdd', 'ndd', 'hyperlocal', 'international'] as const;
export type DeliveryType = (typeof DELIVERY_TYPES)[number];
export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  b2b:           'B2B (Business to Business)',
  b2c:           'B2C (Business to Consumer)',
  sdd:           'SDD (Same Day Delivery)',
  ndd:           'NDD (Next Day Delivery)',
  hyperlocal:    'Hyperlocal',
  international: 'International',
};

export const B2B_ZONES = ['C1', 'C2', 'E1', 'E2', 'N1', 'N2', 'N3', 'NE1', 'NE2', 'S1', 'S2', 'S3', 'W1', 'W2'] as const;
export type B2bZone = (typeof B2B_ZONES)[number];

export interface RateCardZone {
  name:             string;
  label:            string;
  states:           string[];
  cityOverrides:    string[];
  pincodeOverrides: string[];
  surcharge:        boolean;
  greenTax?:        boolean;
}

export interface RateCard {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  rateCardType: DeliveryType;
  zones: RateCardZone[];
  zoneMatrix: Record<string, Record<string, number>>;

  codChargeType: 'flat' | 'percent';
  codChargeValue: number;
  codChargeMin?: number;
  codChargeMax?: number;
  rtoPercent: number;

  hpJkNeSurcharge?: number;
  minFreightPerDocket?: number;
  docketCharges?: number;
  fovPercent?: number;
  fovMin?: number;
  greenTaxPerKg?: number;
  greenTaxMin?: number;
  fuelSurchargePercent?: number;
  oda1PerKg?: number;
  oda1Min?: number;
  oda2PerKg?: number;
  oda2Min?: number;
  handlingPerKg?: number;
  mallDeliveryPerKg?: number;
  mallDeliveryMin?: number;
  csdDeliveryPerKg?: number;
  csdMin?: number;
  higherFloorPerKg?: number;
  higherFloorFlat?: number;
  reAttemptPerKg?: number;
  reAttemptFlat?: number;
  demurragePerKg?: number;
  demurrageMin?: number;

  rvpBaseFee?: number;
  qcChargeFlat?: number;
  isDefault?: boolean;
  courierId?: string | null;
  endClientId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RateCardFormData = Omit<RateCard, 'id' | 'isDefault' | 'createdAt' | 'updatedAt'>;

// Default B2B values from the client Rate Card Calculator B2B sheet
export const DEFAULT_ZONE_MATRIX: Record<B2bZone, Record<B2bZone, number>> = {
  C1:  { C1: 7,    C2: 7,    E1: 11.5, E2: 11.5, N1: 11.5, N2: 11.5, N3: 11.5, NE1: 21,   NE2: 21,   S1: 11.5, S2: 11.5, S3: 15.5, W1: 11.5, W2: 11.5 },
  C2:  { C1: 7,    C2: 7,    E1: 11.5, E2: 11.5, N1: 11.5, N2: 11.5, N3: 11.5, NE1: 21,   NE2: 21,   S1: 11.5, S2: 11.5, S3: 11.5, W1: 11.5, W2: 11.5 },
  E1:  { C1: 11.5, C2: 11.5, E1: 7,    E2: 7,    N1: 11.5, N2: 11.5, N3: 15.5, NE1: 11.5, NE2: 11.5, S1: 11.5, S2: 11.5, S3: 15.5, W1: 15.5, W2: 15.5 },
  E2:  { C1: 11.5, C2: 11.5, E1: 7,    E2: 7,    N1: 11.5, N2: 11.5, N3: 15.5, NE1: 11.5, NE2: 11.5, S1: 11.5, S2: 11.5, S3: 15.5, W1: 11.5, W2: 11.5 },
  N1:  { C1: 11.5, C2: 11.5, E1: 11.5, E2: 11.5, N1: 7,    N2: 7,    N3: 11.5, NE1: 21,   NE2: 21,   S1: 15.5, S2: 15.5, S3: 21,   W1: 11.5, W2: 11.5 },
  N2:  { C1: 11.5, C2: 11.5, E1: 11.5, E2: 11.5, N1: 7,    N2: 7,    N3: 11.5, NE1: 21,   NE2: 21,   S1: 15.5, S2: 15.5, S3: 21,   W1: 11.5, W2: 11.5 },
  N3:  { C1: 11.5, C2: 11.5, E1: 15.5, E2: 15.5, N1: 11.5, N2: 11.5, N3: 11.5, NE1: 21,   NE2: 21,   S1: 21,   S2: 21,   S3: 21,   W1: 15.5, W2: 15.5 },
  NE1: { C1: 21,   C2: 21,   E1: 11.5, E2: 11.5, N1: 21,   N2: 21,   N3: 21,   NE1: 11.5, NE2: 11.5, S1: 21,   S2: 21,   S3: 21,   W1: 21,   W2: 21   },
  NE2: { C1: 21,   C2: 21,   E1: 11.5, E2: 11.5, N1: 21,   N2: 21,   N3: 21,   NE1: 11.5, NE2: 11.5, S1: 21,   S2: 21,   S3: 21,   W1: 21,   W2: 21   },
  S1:  { C1: 11.5, C2: 11.5, E1: 11.5, E2: 11.5, N1: 15.5, N2: 15.5, N3: 21,   NE1: 21,   NE2: 21,   S1: 7,    S2: 7,    S3: 11.5, W1: 11.5, W2: 11.5 },
  S2:  { C1: 11.5, C2: 11.5, E1: 11.5, E2: 11.5, N1: 15.5, N2: 15.5, N3: 21,   NE1: 21,   NE2: 21,   S1: 7,    S2: 11.5, S3: 11.5, W1: 11.5, W2: 11.5 },
  S3:  { C1: 15.5, C2: 11.5, E1: 15.5, E2: 15.5, N1: 21,   N2: 21,   N3: 21,   NE1: 21,   NE2: 21,   S1: 11.5, S2: 11.5, S3: 7,    W1: 11.5, W2: 11.5 },
  W1:  { C1: 11.5, C2: 11.5, E1: 15.5, E2: 11.5, N1: 11.5, N2: 11.5, N3: 15.5, NE1: 21,   NE2: 21,   S1: 11.5, S2: 11.5, S3: 11.5, W1: 7,    W2: 7    },
  W2:  { C1: 11.5, C2: 11.5, E1: 15.5, E2: 11.5, N1: 11.5, N2: 11.5, N3: 15.5, NE1: 21,   NE2: 21,   S1: 11.5, S2: 11.5, S3: 11.5, W1: 7,    W2: 7    },
};

export const B2C_SLAB_COLS = [
  { key: 'base_0_500',    label: '0–500g\nBase (₹)',    short: '0–500g' },
  { key: 'per_500g',      label: '+500g\n(₹)',           short: '+500g'  },
  { key: 'base_2kg',      label: '2kg\nBase (₹)',        short: '2kg'    },
  { key: 'per_kg_2to5',   label: '+kg\n2–5kg (₹)',       short: '2–5kg'  },
  { key: 'base_5kg',      label: '5kg\nBase (₹)',        short: '5kg'    },
  { key: 'per_kg_5to10',  label: '+kg\n5–10kg (₹)',      short: '5–10kg' },
  { key: 'base_10kg',     label: '10kg\nBase (₹)',       short: '10kg'   },
  { key: 'per_kg_10plus', label: '+kg\n>10kg (₹)',       short: '>10kg'  },
] as const;

export const DEFAULT_B2C_ZONE_MATRIX: Record<string, Record<string, number>> = {
  A: { base_0_500: 22, per_500g: 23, base_2kg: 95,  per_kg_2to5: 15, base_5kg: 100, per_kg_5to10: 20, base_10kg: 200, per_kg_10plus: 20 },
  B: { base_0_500: 33, per_500g: 20, base_2kg: 92,  per_kg_2to5: 15, base_5kg: 115, per_kg_5to10: 24, base_10kg: 230, per_kg_10plus: 24 },
  C: { base_0_500: 39, per_500g: 22, base_2kg: 102, per_kg_2to5: 15, base_5kg: 132, per_kg_5to10: 27, base_10kg: 262, per_kg_10plus: 27 },
  D: { base_0_500: 43, per_500g: 29, base_2kg: 127, per_kg_2to5: 15, base_5kg: 147, per_kg_5to10: 30, base_10kg: 292, per_kg_10plus: 30 },
  E: { base_0_500: 53, per_500g: 32, base_2kg: 144, per_kg_2to5: 15, base_5kg: 154, per_kg_5to10: 32, base_10kg: 307, per_kg_10plus: 32 },
};

export const DEFAULT_CHARGES: Partial<RateCardFormData> = {
  codChargeType:       'percent',
  codChargeValue:      2,
  codChargeMin:        400,
  rtoPercent:          75,
  minFreightPerDocket: 350,
  docketCharges:       75,
  fovPercent:          0.1,
  fovMin:              75,
  oda1PerKg:           2,
  oda1Min:             1000,
  demurragePerKg:      1,
};

export const DEFAULT_CHARGES_BY_TYPE: Record<DeliveryType, Partial<RateCardFormData>> = {
  b2b: {
    codChargeType:       'percent',
    codChargeValue:      2,
    codChargeMin:        400,
    rtoPercent:          75,
    minFreightPerDocket: 350,
    docketCharges:       75,
    fovPercent:          0.1,
    fovMin:              75,
    oda1PerKg:           2,
    oda1Min:             1000,
    demurragePerKg:      1,
  },
  b2c: {
    codChargeType:  'percent',
    codChargeValue: 1.5,
    codChargeMin:   25,
    rtoPercent:     150,
  },
  sdd: {
    codChargeType:  'percent',
    codChargeValue: 2,
    codChargeMin:   35,
    rtoPercent:     75,
  },
  ndd: {
    codChargeType:  'percent',
    codChargeValue: 2,
    codChargeMin:   35,
    rtoPercent:     75,
  },
  hyperlocal: {
    codChargeType:  'percent',
    codChargeValue: 2,
    codChargeMin:   35,
    rtoPercent:     100,
  },
  international: {
    codChargeType:  'percent',
    codChargeValue: 3,
    codChargeMin:   100,
    rtoPercent:     100,
  },
};
