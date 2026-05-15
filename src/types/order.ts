import { z } from 'zod';

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentMode: 'cod' | 'prepaid';
  orderAmount: number;
  codAmount: number;
  recipient: {
    name: string;
    phone: string;
    address: {
      line1: string;
      line2?: string | null;
      city: string;
      state: string;
      pincode: string;
    };
  };
  package: {
    weightGrams: number;
    description?: string | null;
  };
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
});

export const createOrderSchema = z.object({
  paymentMode: z.enum(['cod', 'prepaid']),
  orderAmount: z.number().min(1, 'Order amount is required'),
  codAmount:   z.number().min(0),
  recipient: z.object({
    name:    z.string().min(1, 'Recipient name is required'),
    phone:   z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit number'),
    address: addressSchema,
  }),
  package: z.object({
    weightGrams: z.number().min(1, 'Weight must be at least 1g'),
    description: z.string().optional(),
  }),
  notes: z.string().optional(),
});

export const adminCreateOrderSchema = createOrderSchema.extend({
  endClientId: z.string().min(1, 'Please select a client'),
});

export type CreateOrderFormValues = z.infer<typeof createOrderSchema>;
export type AdminCreateOrderFormValues = z.infer<typeof adminCreateOrderSchema>;
