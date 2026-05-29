import { z } from 'zod';

export interface Client {
  id: string;
  email: string;
  name: string | null;
  status: string;
  deliveryType: 'manual' | 'auto';
  rateCardAssignments: Record<string, string>;
  createdAt: string;
  kycStatus: string | null;
}

export const inviteClientSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
});

export const acceptInviteSchema = z.object({
  password: z
    .string()
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
      'Password must be at least 8 characters and include uppercase, lowercase, number, and special character',
    ),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type InviteClientFormValues = z.infer<typeof inviteClientSchema>;
export type AcceptInviteFormValues = z.infer<typeof acceptInviteSchema>;
