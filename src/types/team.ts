import type { Permission } from '@/lib/permissions';

export interface PermissionGroup {
  key: string;
  label: string;
  permissions: { key: Permission; label: string; requires?: Permission[] }[];
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  memberCount: number;
}

export interface RoleFormData {
  name: string;
  description: string;
  permissions: Permission[];
}

export interface TeamMember {
  id: string;
  name: string | null;
  email: string;
  status: string;
  isSuperAdmin: boolean;
  roleId: string | null;
  roleName: string | null;
  lastLoginAt: string | null;
}
