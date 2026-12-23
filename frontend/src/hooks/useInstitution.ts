import { useQuery } from '@tanstack/react-query';
import { getCurrentInstitution } from '@/api';
import { getActiveInstitutionSlug } from '@/lib/tenant';

export function useInstitution(options?: { enabled?: boolean }) {
  const slug = getActiveInstitutionSlug() || 'default';

  const { data: institution, isLoading } = useQuery({
    queryKey: ['institution', slug],
    queryFn: getCurrentInstitution,
    staleTime: 10 * 60 * 1000,
    retry: false,
    enabled: options?.enabled ?? true,
  });

  return {
    institution: institution ?? null,
    isLoading,
  };
}
