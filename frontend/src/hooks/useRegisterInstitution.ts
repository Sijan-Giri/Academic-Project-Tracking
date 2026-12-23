import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuthStore } from '@/store/auth.store';
import { ROUTES } from '@/constants';
import { registerInstitution } from '@/api';
import { setActiveInstitutionSlug } from '@/lib/tenant';

export function useRegisterInstitution() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const mutation = useMutation({
    mutationFn: registerInstitution,
    onSuccess: (response) => {
      const user = response?.user;
      const institution = response?.institution;
      const accessToken = response?.accessToken;

      if (institution?.slug) {
        setActiveInstitutionSlug(institution.slug);
      }

      if (user) {
        setAuth(user, accessToken || null);
        toast.success(`Workspace "${institution?.name || 'APTS'}" created! Your 30-day free trial is active.`);
        navigate(ROUTES.DASHBOARD, { replace: true });
      } else {
        toast.success('Institution registered successfully. Please sign in.');
        navigate(ROUTES.LOGIN, { replace: true });
      }
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to register institution. Please check your details.');
    },
  });

  return {
    registerInstitution: mutation.mutate,
    isPending: mutation.isPending,
  };
}
