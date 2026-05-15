'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { inviteClient } from '@/services/clientService';
import { inviteClientSchema, type InviteClientFormValues } from '@/types/client';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { extractApiError } from '@/utils/apiError';

interface Props {
  onClose: () => void;
}

export function InviteClientModal({ onClose }: Props) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InviteClientFormValues>({
    resolver: zodResolver(inviteClientSchema),
  });

  const mutation = useMutation({
    mutationFn: inviteClient,
    onSuccess: (_, variables) => {
      toast.success(`Invite sent to ${variables.email}`);
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      onClose();
    },
    onError: (err) => {
      toast.error(extractApiError(err));
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-900">Invite Client</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <Input
            label="Full Name"
            placeholder="e.g. Rahul Sharma"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="client@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" loading={mutation.isPending} className="flex-1">
              Send Invite
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
