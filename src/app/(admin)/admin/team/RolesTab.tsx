'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Edit2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { teamService } from '@/services/teamService';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';
import type { AdminRole } from '@/types/team';
import { RoleEditor } from './RoleEditor';

export function RolesTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminRole | 'new' | null>(null);
  const { data: roles = [], isLoading, isError } = useQuery({ queryKey: ['admin-roles'], queryFn: teamService.listRoles });
  const { data: groups = [] } = useQuery({ queryKey: ['permission-groups'], queryFn: teamService.listPermissions, staleTime: Infinity });

  const remove = useMutation({
    mutationFn: teamService.deleteRole,
    onSuccess: () => { toast.success('Role deleted'); queryClient.invalidateQueries({ queryKey: ['admin-roles'] }); },
    onError: (err) => toast.error(extractApiError(err)),
  });

  if (editing) {
    return <RoleEditor role={editing === 'new' ? null : editing} groups={groups} onClose={() => setEditing(null)} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing('new')}><Plus size={15} /> Create Role</Button>
      </div>

      {isLoading && <div className="h-32 bg-gray-100 rounded-xl animate-pulse" />}
      {isError && <p className="py-10 text-center text-sm text-red-500">Failed to load. Please refresh.</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {!isLoading && !isError && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-brand" />
              <p className="font-semibold text-gray-900">Super Admin</p>
            </div>
            <p className="mt-1 text-sm text-gray-500">Can do everything, including managing roles and the team. This role can&apos;t be changed.</p>
          </div>
        )}
        {roles.map((role) => (
          <div key={role.id} className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-3">
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{role.name}</p>
              {role.description && <p className="mt-1 text-sm text-gray-500">{role.description}</p>}
            </div>
            <p className="text-xs text-gray-400">
              Can access {groups.filter((g) => g.permissions.some((p) => role.permissions.includes(p.key))).map((g) => g.label).join(', ') || 'nothing'}
            </p>
            <div className="flex items-center gap-4 border-t border-gray-100 pt-3 text-xs font-medium">
              <span className="text-gray-500 mr-auto">{role.memberCount} member{role.memberCount === 1 ? '' : 's'}</span>
              <button onClick={() => setEditing(role)} className="flex items-center gap-1 text-brand hover:underline"><Edit2 size={12} /> Edit</button>
              <button
                disabled={remove.isPending}
                onClick={() => { if (confirm(`Delete the role "${role.name}"?`)) remove.mutate(role.id); }}
                className="flex items-center gap-1 text-red-600 hover:underline disabled:opacity-50"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
