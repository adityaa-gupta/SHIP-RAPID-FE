import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';

export default function AuditLogRedirect() {
  redirect(ROUTES.ADMIN_DASHBOARD);
}
