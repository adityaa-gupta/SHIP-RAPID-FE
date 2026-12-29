import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { AdminRole, PermissionGroup, RoleFormData, TeamMember } from '@/types/team';

const { ADMIN_ROLES, ADMIN_TEAM } = API_ENDPOINTS;

export const teamService = {
  listPermissions: async (): Promise<PermissionGroup[]> => (await apiClient.get(ADMIN_ROLES.PERMISSIONS)).data.data.groups,

  listRoles: async (): Promise<AdminRole[]> => (await apiClient.get(ADMIN_ROLES.LIST)).data.data.roles,
  saveRole: async (id: string | null, data: RoleFormData): Promise<AdminRole> => {
    const res = id ? await apiClient.put(ADMIN_ROLES.DETAIL(id), data) : await apiClient.post(ADMIN_ROLES.LIST, data);
    return res.data.data.role;
  },
  deleteRole: async (id: string): Promise<void> => { await apiClient.delete(ADMIN_ROLES.DETAIL(id)); },

  listMembers: async (): Promise<TeamMember[]> => (await apiClient.get(ADMIN_TEAM.LIST)).data.data.members,
  invite: async (data: { name: string; email: string; roleId: string }): Promise<void> => { await apiClient.post(ADMIN_TEAM.INVITE, data); },
  resendInvite: async (id: string): Promise<void> => { await apiClient.post(ADMIN_TEAM.RESEND_INVITE(id)); },
  changeRole: async (id: string, roleId: string): Promise<void> => { await apiClient.patch(ADMIN_TEAM.ROLE(id), { roleId }); },
  setActive: async (id: string, active: boolean): Promise<void> => { await apiClient.patch(ADMIN_TEAM.STATUS(id), { active }); },
};
