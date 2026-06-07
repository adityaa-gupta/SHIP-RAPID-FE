import { z } from 'zod';
import { DELIVERY_TYPES } from '@/types/rateCard';

export type OrderStatus =
  | 'created' | 'manifested' | 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivered'
  | 'rto_initiated' | 'rto_in_transit' | 'rto_delivered'
  | 'cancelled' | 'lost' | 'exception';

export type TrackingSource = 'system' | 'partner_sync' | 'admin' | 'webhook';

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

  placedByAdmin: boolean;
  notes?: string | null;
  client?: { name: string | null; email: string };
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
