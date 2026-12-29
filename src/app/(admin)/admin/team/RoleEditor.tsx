'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { teamService } from '@/services/teamService';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/utils/apiError';
import type { Permission } from '@/lib/permissions';
import type { AdminRole, PermissionGroup } from '@/types/team';

interface Props { role: AdminRole | null; groups: PermissionGroup[]; onClose: () => void }

export function RoleEditor({ role, groups, onClose }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(role?.name ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [selected, setSelected] = useState<Set<Permission>>(new Set(role?.permissions));

  const all = groups.flatMap((g) => g.permissions);

  // Ticking adds whatever the action needs; unticking removes whatever depended on it.
  function apply(keys: Permission[], on: boolean) {
    const next = new Set(selected);
    const add = (key: Permission) => {
      if (next.has(key)) return;
      next.add(key);
      all.find((p) => p.key === key)?.requires?.forEach(add);
    };
    const remove = (key: Permission) => {
      if (!next.delete(key)) return;
      all.filter((p) => p.requires?.includes(key)).forEach((p) => remove(p.key));
    };
    keys.forEach(on ? add : remove);
    setSelected(next);
  }

  const save = useMutation({
    mutationFn: () => teamService.saveRole(role?.id ?? null, { name: name.trim(), description: description.trim(), permissions: [...selected] }),
    onSuccess: () => {
      toast.success(role ? 'Role updated' : 'Role created');
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
      queryClient.invalidateQueries({ queryKey: ['team'] });
      onClose();
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const canSave = name.trim().length >= 2 && selected.size > 0;

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (canSave) save.mutate(); }} className="space-y-5">
      <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft size={15} /> Back to roles
      </button>

      <div className="bg-white rounded-xl border border-gray-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Role name" value={name} maxLength={50} placeholder="e.g. Order Desk" onChange={(e) => setName(e.target.value)} />
        <Input label="Description (optional)" value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} />
      </div>

      {role && role.memberCount > 0 && (
        <p className="text-sm text-amber-700">
          Changes apply immediately to {role.memberCount} team member{role.memberCount === 1 ? '' : 's'}.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {groups.map((group) => {
          const keys = group.permissions.map((p) => p.key);
          const count = keys.filter((k) => selected.has(k)).length;
          return (
            <fieldset key={group.key} className="bg-white rounded-xl border border-gray-200 p-5">
              <label className="flex items-center gap-2.5 pb-3 mb-3 border-b border-gray-100 cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand"
                  checked={count === keys.length}
                  ref={(el) => { if (el) el.indeterminate = count > 0 && count < keys.length; }}
                  onChange={(e) => apply(keys, e.target.checked)}
                />
                <span className="text-sm font-semibold text-gray-900">{group.label}</span>
                <span className="ml-auto text-xs text-gray-400">{count} of {keys.length}</span>
              </label>
              <div className="space-y-2.5">
                {group.permissions.map((p) => (
                  <label key={p.key} className="flex items-start gap-2.5 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-brand"
                      checked={selected.has(p.key)}
                      onChange={(e) => apply([p.key], e.target.checked)}
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-3">
        <span className="text-xs text-gray-400 mr-auto">Some actions need others to work, so those are ticked for you.</span>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={!canSave} loading={save.isPending}>{role ? 'Save Changes' : 'Create Role'}</Button>
      </div>
    </form>
  );
}
