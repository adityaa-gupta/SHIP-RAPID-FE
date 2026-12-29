import { useAuthStore } from '@/store/authStore';
import { can, type Permission } from '@/lib/permissions';

/** `const can = useCan(); can('orders.create')` — for showing or hiding actions. The server enforces them. */
export function useCan() {
  const user = useAuthStore((s) => s.user);
  return (permission: Permission) => can(user, permission);
}
