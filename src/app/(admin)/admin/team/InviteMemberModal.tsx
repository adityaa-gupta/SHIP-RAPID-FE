'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { teamService } from '@/services/teamService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/utils/apiError';
import type { AdminRole } from '@/types/team';

const schema = z.object({
  name:   z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email:  z.string().trim().email('Invalid email address'),
  roleId: z.string().min(1, 'Select a role'),
});
type FormValues = z.infer<typeof schema>;

export function InviteMemberModal({ roles, onCreateRole, onClose }: { roles: AdminRole[]; onCreateRole: () => void; onClose: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { roleId: '' },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await teamService.invite(values);
      toast.success(`Invite sent to ${values.email}`);
      onClose();
    } catch (err) {
      toast.error(extractApiError(err));
      // 502 = the member was saved but the email failed; they are in the list with "Resend invite".
      if ((err as { response?: { status?: number } }).response?.status === 502) onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-label="Invite team member" className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Invite Team Member</h2>
          <button onClick={onClose} aria-label="Close" className="p-1 rounded text-gray-400 hover:bg-gray-100"><X size={16} /></button>
        </div>

        {roles.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm text-gray-600 mb-4">Create a role first, so you can choose what this person can do.</p>
            <Button onClick={() => { onClose(); onCreateRole(); }}>Go to Roles</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-5 space-y-4">
            <Input label="Name" error={errors.name?.message} {...register('name')} />
            <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="roleId" className="text-sm font-medium text-gray-700">Role</label>
              <select id="roleId" {...register('roleId')} className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
                <option value="">Select a role…</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              {errors.roleId && <p className="text-xs text-red-600">{errors.roleId.message}</p>}
            </div>
            <p className="text-xs text-gray-400">They&apos;ll get an email with a link to set their password. It works for 48 hours.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" loading={isSubmitting}>Send Invite</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
