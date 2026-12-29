'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { teamService } from '@/services/teamService';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import type { TeamMember } from '@/types/team';
import { InviteMemberModal } from './InviteMemberModal';

const STATUS: Record<string, { label: string; className: string }> = {
  approved: { label: 'Active',   className: 'bg-green-100 text-green-700' },
  invited:  { label: 'Invited',  className: 'bg-amber-100 text-amber-700' },
  inactive: { label: 'Disabled', className: 'bg-gray-100 text-gray-500' },
};

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Never';

export function MembersTab({ onCreateRole }: { onCreateRole: () => void }) {
  const queryClient = useQueryClient();
  const [inviting, setInviting] = useState(false);
  const { data: members = [], isLoading, isError } = useQuery({ queryKey: ['team'], queryFn: teamService.listMembers });
  const { data: roles = [] } = useQuery({ queryKey: ['admin-roles'], queryFn: teamService.listRoles });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['team'] });
    queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
  };
  const action = useMutation({
    mutationFn: ({ run }: { run: () => Promise<void>; done: string }) => run(),
    onSuccess: (_, { done }) => { toast.success(done); refresh(); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  function toggleActive(m: TeamMember) {
    const enable = m.status === 'inactive';
    if (!enable && !confirm(`Disable ${m.name ?? m.email}? They will lose access immediately.`)) return;
    action.mutate({ run: () => teamService.setActive(m.id, enable), done: enable ? 'Access restored' : 'Access removed' });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setInviting(true)}><UserPlus size={15} /> Invite Member</Button>
      </div>

      {inviting && (
        <InviteMemberModal
          roles={roles}
          onCreateRole={onCreateRole}
          onClose={() => { setInviting(false); refresh(); }}
        />
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-gray-100 text-left">
              {['Name', 'Role', 'Status', 'Last sign-in', ''].map((h) => (
                <th key={h} className="px-5 py-3.5 font-medium text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={5} className="px-5 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td></tr>
            )}
            {isError && (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-red-500">Failed to load. Please refresh.</td></tr>
            )}
            {members.map((m) => {
              const status = STATUS[m.status] ?? { label: m.status, className: 'bg-gray-100 text-gray-600' };
              return (
                <tr key={m.id} className="border-b border-gray-50 last:border-0">
                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-900">{m.name ?? '—'}</p>
                    <p className="text-xs text-gray-400">{m.email}</p>
                  </td>
                  <td className="px-5 py-4 text-gray-700">
                    {m.isSuperAdmin ? 'Super Admin' : (
                      <select
                        aria-label={`Role for ${m.name ?? m.email}`}
                        value={m.roleId ?? ''}
                        disabled={action.isPending}
                        onChange={(e) => action.mutate({ run: () => teamService.changeRole(m.id, e.target.value), done: 'Role changed' })}
                        className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand"
                      >
                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${status.className}`}>{status.label}</span>
                  </td>
                  <td className="px-5 py-4 text-gray-500">{formatDate(m.lastLoginAt)}</td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    {!m.isSuperAdmin && (
                      <div className="flex justify-end gap-4 text-xs font-medium">
                        {m.status === 'invited' && (
                          <button
                            disabled={action.isPending}
                            onClick={() => action.mutate({ run: () => teamService.resendInvite(m.id), done: 'Invite sent' })}
                            className="text-brand hover:underline disabled:opacity-50"
                          >
                            Resend invite
                          </button>
                        )}
                        <button
                          disabled={action.isPending}
                          onClick={() => toggleActive(m)}
                          className={`hover:underline disabled:opacity-50 ${m.status === 'inactive' ? 'text-green-700' : 'text-red-600'}`}
                        >
                          {m.status === 'inactive' ? 'Enable' : 'Disable'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
