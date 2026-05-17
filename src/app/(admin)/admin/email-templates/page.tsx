import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';

export default function EmailTemplatesRedirect() {
  redirect(ROUTES.ADMIN_DASHBOARD);
}
