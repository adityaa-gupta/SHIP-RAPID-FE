import { z } from "zod";
import type { Permission } from "@/lib/permissions";

// ─── Domain type ───────────────────────────────────────────────────────────

// admin = super admin (every permission); staff = limited to the permissions of their role
export type UserRole = "admin" | "staff" | "end_client";
export type UserStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "on_hold"
  | "inactive";

export interface User {
  id: string;
  email: string;
  name: string | null;
  mobile: string | null;
  role: UserRole;
  status: UserStatus;
  roleName?: string | null;
  permissions?: Permission[];
}

// ─── API envelope ────────────────────────────────────────────────────────────

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  meta: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  } | null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  } | null;
}

// ─── Auth-specific API payloads ──────────────────────────────────────────────

export interface LoginPayload {
  user: User;
  accessToken: string;
}

export interface RegisterPayload {
  user: User;
}

export interface MePayload {
  user: User;
}

export interface UpdateProfilePayload {
  user: User;
}

// ─── Form schemas (mirror backend authValidator.ts exactly) ──────────────────

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

export const registerSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().regex(passwordRegex, {
    message:
      "Password must be at least 8 characters and include an uppercase letter, lowercase letter, number, and special character",
  }),
});

export const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;
