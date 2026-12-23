import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  getBillingOverview,
  getInstitutionPlans,
  initiateKhaltiPayment,
  subscribeInstitutionPlan,
  updateInstitutionBranding,
  verifyKhaltiPayment,
  type SubscribePlanPayload,
  type UpdateBrandingPayload,
} from '@/api';
import type { PlanTier } from '@/types';
import { useAuthStore } from '@/store';

export function usePlans() {
  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['institution-plans'],
    queryFn: getInstitutionPlans,
    staleTime: 30 * 60 * 1000,
  });

  return { plans, isLoading };
}

export function useBilling() {
  const queryClient = useQueryClient();
  const { user, setUser } = useAuthStore();

  const { data: billing, isLoading } = useQuery({
    queryKey: ['institution-billing'],
    queryFn: getBillingOverview,
  });

  const updateBrandingMut = useMutation({
    mutationFn: (payload: UpdateBrandingPayload) => updateInstitutionBranding(payload),
    onSuccess: (updatedInst) => {
      queryClient.invalidateQueries({ queryKey: ['institution-billing'] });
      queryClient.invalidateQueries({ queryKey: ['institution'] });
      if (user) {
        setUser({ ...user, institution: updatedInst });
      }
      toast.success('Institution branding & domain updated!');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update branding');
    },
  });

  const subscribeMut = useMutation({
    mutationFn: (payload: SubscribePlanPayload) => subscribeInstitutionPlan(payload),
    onSuccess: ({ institution }) => {
      queryClient.invalidateQueries({ queryKey: ['institution-billing'] });
      queryClient.invalidateQueries({ queryKey: ['institution'] });
      if (user) {
        setUser({ ...user, institution });
      }
      toast.success(`Subscribed to ${institution.plan} plan successfully!`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to activate subscription');
    },
  });

  const initiateKhaltiMut = useMutation({
    mutationFn: ({ plan, returnUrl }: { plan: Exclude<PlanTier, 'FREE'>; returnUrl?: string }) =>
      initiateKhaltiPayment(plan, returnUrl),
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to initiate Khalti payment');
    },
  });

  const verifyKhaltiMut = useMutation({
    mutationFn: (pidx: string) => verifyKhaltiPayment(pidx),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['institution-billing'] });
      queryClient.invalidateQueries({ queryKey: ['institution'] });
      if (res.verified) {
        if (user) {
          setUser({ ...user, institution: res.institution });
        }
        toast.success(`Khalti payment verified! ${res.institution.plan} plan is now active.`);
      } else {
        toast.error(`Khalti payment was not completed (status: ${res.status}).`);
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to verify Khalti payment');
    },
  });

  return {
    billing,
    isLoading,
    updateBranding: updateBrandingMut.mutateAsync,
    isUpdatingBranding: updateBrandingMut.isPending,
    subscribePlan: subscribeMut.mutateAsync,
    isSubscribing: subscribeMut.isPending,
    initiateKhalti: initiateKhaltiMut.mutateAsync,
    isInitiatingKhalti: initiateKhaltiMut.isPending,
    verifyKhalti: verifyKhaltiMut.mutateAsync,
    isVerifyingKhalti: verifyKhaltiMut.isPending,
  };
}
