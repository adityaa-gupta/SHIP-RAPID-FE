import { z } from 'zod';
import { DELIVERY_TYPES } from '@/types/rateCard';
import { INTERNATIONAL_SUBTYPES, DOCUMENT_TYPES, type InternationalSubtype, type DocumentType } from '@/constants/internationalShipment';

export type OrderStatus =
  | 'NEW_ORDER' | 'PENDING_COD_CONFIRMATION' | 'COD_ORDER_CONFIRMED' | 'VERIFICATION_PENDING'
  | 'QC_ACCEPTED' | 'ORDER_PACKED' | 'INVOICES_PRINTED' | 'MANIFEST_GENERATED'
  | 'ORDER_SHIPPED' | 'AWB_ACTIVATED' | 'DELIVERY_ATTEMPTED' | 'DELIVERED'
  | 'FAILED_DELIVERY_ATTEMPTED' | 'RTO_IN_TRANSIT' | 'RETURNED_TO_ORIGIN' | 'CANCELLED';

export type TrackingSource = 'system' | 'partner_sync' | 'admin' | 'webhook';

export interface OrderLineItem {
  description:  string;
  hsnCode:      string;
  noOfBoxes:    number;
  units:        number;
  unitPrice:    number;
  productValue: number;
  weightGrams:  number;
  dimensions: {
    length: number;
    width:  number;
    height: number;
  };
}

export interface OrderDocument {
  type:       DocumentType;
  fileName:   string;
  filePath:   string;
  fileSize:   number;
  mimeType:   string;
  uploadedAt: string;
}

export interface OrderTrackingEvent {
  id:            string;
  orderId:       string;
  status:        OrderStatus;
  partnerStatus: string | null;
  source:        TrackingSource;
  changedBy:     { id: string; name: string | null; email: string } | null;
  note:          string | null;
  createdAt:     string;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderType: string;
  status: string;
  paymentMode: 'cod' | 'prepaid';
  orderAmount: number;
  codAmount: number;

  pickup: {
    companyName?: string | null;
    phone?: string | null;
    email?: string | null;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
    country?: string | null;
  };

  recipient: {
    name: string;
    phone: string;
    address: {
      line1: string;
      line2?: string | null;
      city: string;
      state: string;
      pincode: string;
      country?: string | null;
    };
  };

  package: {
    weightGrams: number;
    dimensions?: {
      length?: number | null;
      width?: number | null;
      height?: number | null;
    } | null;
    description?: string | null;
    description2?: string | null;
  };

  sku?: string | null;
  channelName?: string | null;
  shipmentType?: 'forward' | 'reverse';
  noOfBoxes?: number;

  productValue?: number | null;
  hsnCode?: string | null;
  productCategory?: string | null;
  unitOfProduct?: number | null;

  csbType?: 'CSB-4' | 'CSB-5' | null;
  commercialShipment?: boolean | null;

  estimatedFreight?: number | null;
  originZone?: string | null;
  destZone?: string | null;
  selectedRateCardId?: string | null;
  selectedPartner?: string | null;
  selectedProduct?: string | null;

  // International booking — null/empty for domestic orders
  internationalSubtype?: InternationalSubtype | null;
  shipper?: { aadhaarNumber: string } | null;
  consignee?: {
    name:        string;
    line1:       string;
    line2?:      string | null;
    city:        string;
    state?:      string | null;
    postalCode:  string;
    countryIso2: string;
    mobile:      string;
    email:       string;
  } | null;
  lineItems?: OrderLineItem[];
  invoice?: {
    number:       string;
    date:         string;
    description:  string;
    totalBoxes:   number;
    totalAmount:  number;
    isGstInvoice: boolean;
    lutNumber?:   string | null;
  } | null;
  hasDangerousGoods?: boolean;
  documents?: OrderDocument[];

  // Dispatch / courier fields (set after partner dispatch)
  awb?: string | null;
  partnerOrderId?: string | null;
  partnerShipmentId?: string | null;
  partnerCourierName?: string | null;
  partnerCourierKeyword?: string | null;
  routeCode?: string | null;
  partnerCharges?: { freight: number; cod: number; total: number } | null;
  dispatchError?: string | null;
  leftoverBoxdOrderId?: string | null;

  placedByAdmin: boolean;
  notes?: string | null;
  client?: { name: string | null; email: string };
  clientDeliveryType?: 'auto' | 'manual' | null;
  createdAt: string;
}

const addressSchema = z.object({
  line1:   z.string().min(1, 'Address is required'),
  line2:   z.string().optional(),
  city:    z.string().min(1, 'City is required'),
  state:   z.string().min(1, 'State is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Must be 6 digits'),
  country: z.string().optional(),
});

const pickupSchema = z.object({
  companyName: z.string().optional(),
  phone:       z.string().regex(/^\d{10}$/, 'Must be 10 digits').optional().or(z.literal('')),
  email:       z.string().email('Invalid email').optional().or(z.literal('')),
  line1:       z.string().min(1, 'Pickup address is required'),
  line2:       z.string().optional(),
  city:        z.string().min(1, 'Pickup city is required'),
  state:       z.string().min(1, 'Pickup state is required'),
  pincode:     z.string().regex(/^\d{6}$/, 'Must be 6 digits'),
  country:     z.string().optional(),
});

const dimensionsSchema = z.object({
  length: z.number({ error: 'Length is required' }).positive('Length must be > 0'),
  width:  z.number({ error: 'Width is required' }).positive('Width must be > 0'),
  height: z.number({ error: 'Height is required' }).positive('Height must be > 0'),
});

export const createOrderSchema = z.object({
  orderType: z.enum(DELIVERY_TYPES, { error: 'Delivery type is required' }),
  paymentMode: z.enum(['cod', 'prepaid']),
  orderAmount: z.number().min(1, 'Order amount is required'),
  codAmount:   z.number().min(0).default(0),

  pickup: pickupSchema,

  recipient: z.object({
    name:    z.string().min(1, 'Recipient name is required'),
    phone:   z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit number'),
    address: addressSchema,
  }),

  package: z.object({
    weightGrams:  z.number().min(1, 'Weight must be at least 1g'),
    dimensions:   dimensionsSchema,
    description:  z.string().optional(),
    description2: z.string().optional(),
  }),

  sku:          z.string().optional(),
  channelName:  z.string().optional(),
  shipmentType: z.enum(['forward', 'reverse']).default('forward'),
  qcRequired:   z.boolean().optional().default(false),
  noOfBoxes:    z.number().int().min(1).default(1),

  hsnCode:         z.string().optional(),
  productCategory: z.string().optional(),
  unitOfProduct:   z.number().int().min(1).optional(),

  csbType: z.enum(['CSB-4', 'CSB-5']).optional(),
});

export const adminCreateOrderSchema = createOrderSchema.extend({
  endClientId: z.string().min(1, 'Please select a client'),
});

export type CreateOrderFormValues      = z.infer<typeof createOrderSchema>;
export type AdminCreateOrderFormValues = z.infer<typeof adminCreateOrderSchema>;

// ── International booking ──────────────────────────────────────────────────

const intDimensionsSchema = z.object({
  length: z.number({ error: 'Length is required' }).positive('Length must be > 0'),
  width:  z.number({ error: 'Width is required' }).positive('Width must be > 0'),
  height: z.number({ error: 'Height is required' }).positive('Height must be > 0'),
});

const lineItemSchema = z.object({
  description:  z.string().min(1, 'Description is required'),
  hsnCode:      z.string().min(1, 'HSN code is required'),
  noOfBoxes:    z.number().int().positive('No. of boxes must be > 0'),
  units:        z.number().int().positive('Units must be > 0'),
  unitPrice:    z.number().positive('Unit price must be > 0'),
  weightGrams:  z.number().positive('Weight must be > 0'),
  dimensions:   intDimensionsSchema,
});

const shipperSchema = z.object({
  name:           z.string().min(1, 'Name is required'),
  line1:          z.string().min(1, 'Address is required'),
  line2:          z.string().optional(),
  city:           z.string().min(1, 'City is required'),
  state:          z.string().min(1, 'State is required'),
  pincode:        z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  country:        z.string().optional(),
  mobile:         z.string().regex(/^\d{10}$/, 'Mobile must be 10 digits'),
  email:          z.string().email('Invalid email'),
  aadhaarNumber:  z.string().regex(/^\d{12}$/, 'Aadhaar must be 12 digits'),
});

const consigneeSchema = z.object({
  name:        z.string().min(1, 'Name is required'),
  line1:       z.string().min(1, 'Address is required'),
  line2:       z.string().optional(),
  city:        z.string().min(1, 'City is required'),
  state:       z.string().optional(),
  postalCode:  z.string().min(1, 'Postal code is required'),
  countryIso2: z.string().regex(/^[A-Za-z]{2}$/, 'Select a country'),
  mobile:      z.string().min(5, 'Mobile is required'),
  email:       z.string().email('Invalid email'),
});

const invoiceFormSchema = z.object({
  number:       z.string().min(1, 'Invoice number is required'),
  date:         z.string().min(1, 'Invoice date is required'),
  description:  z.string().min(1, 'Description is required'),
  totalBoxes:   z.number().int().positive().optional(),
  totalAmount:  z.number().positive().optional(),
  isGstInvoice: z.boolean(),
  lutNumber:    z.string().optional(),
}).superRefine((inv, ctx) => {
  // LUT number is mandatory for Non-GST invoices.
  if (inv.isGstInvoice === false && !inv.lutNumber?.trim()) {
    ctx.addIssue({ code: 'custom', path: ['lutNumber'], message: 'LUT number is required for Non-GST invoices' });
  }
});

export const internationalOrderFormSchema = z.object({
  paymentMode:          z.enum(['cod', 'prepaid']),
  codAmount:            z.number().min(0),
  internationalSubtype: z.enum([INTERNATIONAL_SUBTYPES.CSB_IV, INTERNATIONAL_SUBTYPES.CSB_V, INTERNATIONAL_SUBTYPES.COMMERCIAL_CARGO]),
  shipper:              shipperSchema,
  consignee:            consigneeSchema,
  lineItems:            z.array(lineItemSchema).min(1, 'Add at least one product'),
  invoice:              invoiceFormSchema,
  hasDangerousGoods:    z.boolean(),
  sku:                  z.string().optional(),
  channelName:          z.string().optional(),
  notes:                z.string().optional(),
});

export type InternationalOrderFormValues = z.infer<typeof internationalOrderFormSchema>;
export type { InternationalSubtype, DocumentType };
