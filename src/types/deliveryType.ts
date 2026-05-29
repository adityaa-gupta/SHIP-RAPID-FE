export interface DeliveryTypeConfig {
  maxWeightKg: number | null;
  minWeightKg: number | null;
}

export interface DeliveryTypeRecord {
  key:         string;
  name:        string;
  description: string;
  isActive:    boolean;
  config:      DeliveryTypeConfig;
  createdAt:   string;
  updatedAt:   string;
}

export type ServiceabilityType = 'FM + LM' | 'FM Only' | 'LM Only';

export interface ServiceablePincode {
  pincode:        string;
  state:          string;
  city:           string;
  district:       string;
  isActive:       boolean;
  serviceability: ServiceabilityType;
  prepaid:        boolean;
  cod:            boolean;
  fmCenter:       string;
  lmCenter:       string;
}
