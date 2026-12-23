import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  extendTenantTrial,
  getSuperAdminOverview,
  updateTenantPlan,
  updateTenantStatus,
} from '@/api';
import type { InstitutionStatus, PlanTier } from '@/types';

export function useSuperAdmin() {
  const queryClient = useQueryClient();

  const { data: overview, isLoading } = useQuery({
    queryKey: ['super-admin-overview'],
    queryFn: getSuperAdminOverview,
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: InstitutionStatus }) =>
      updateTenantStatus(id, status),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
      toast.success(`Institution marked ${vars.status}`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    },
  });

  const planMut = useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: PlanTier }) => updateTenantPlan(id, plan),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
      toast.success(`Institution switched to ${vars.plan} plan`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update plan');
    },
  });

  const extendTrialMut = useMutation({
    mutationFn: ({ id, days = 14 }: { id: string; days?: number }) => extendTenantTrial(id, days),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
      toast.success(`Trial extended by ${vars.days ?? 14} days`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to extend trial');
    },
  });

  return {
    overview,
    isLoading,
    updateStatus: statusMut.mutateAsync,
    updatePlan: planMut.mutateAsync,
    extendTrial: extendTrialMut.mutateAsync,
    isMutating: statusMut.isPending || planMut.isPending || extendTrialMut.isPending,
  };
}
