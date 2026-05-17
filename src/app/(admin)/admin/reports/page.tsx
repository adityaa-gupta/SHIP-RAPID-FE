import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';

export default function ReportsRedirect() {
  redirect(ROUTES.ADMIN_DASHBOARD);
}
