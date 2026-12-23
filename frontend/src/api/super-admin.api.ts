import { api } from './client';
import type { ApiResponse, InstitutionStatus, PlanTier, SubscriptionPayment } from '@/types';

export interface SuperAdminInstitutionItem {
  id: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  contactEmail?: string | null;
  status: InstitutionStatus;
  plan: PlanTier;
  trialEndsAt?: string | null;
  billingCycleEndsAt?: string | null;
  maxStudents: number;
  maxDepartments: number;
  createdAt: string;
  counts: {
    users: number;
    departments: number;
    projects: number;
  };
  latestPayment: SubscriptionPayment | null;
}

export interface SuperAdminOverview {
  metrics: {
    totalInstitutions: number;
    activeInstitutions: number;
    trialInstitutions: number;
    suspendedInstitutions: number;
    totalUsers: number;
    totalStudents: number;
    totalProjects: number;
    totalRevenueNpr: number;
    planCounts: Record<string, number>;
  };
  institutions: SuperAdminInstitutionItem[];
  recentPayments: SubscriptionPayment[];
}

export const getSuperAdminOverview = async () => {
  const res = await api.get<ApiResponse<SuperAdminOverview>>('/super-admin/overview');
  return res.data.data;
};

export const updateTenantStatus = async (id: string, status: InstitutionStatus) => {
  const res = await api.patch<ApiResponse<any>>(`/super-admin/institutions/${id}/status`, { status });
  return res.data.data;
};

export const updateTenantPlan = async (id: string, plan: PlanTier) => {
  const res = await api.patch<ApiResponse<any>>(`/super-admin/institutions/${id}/plan`, { plan });
  return res.data.data;
};

export const extendTenantTrial = async (id: string, days = 14) => {
  const res = await api.post<ApiResponse<any>>(`/super-admin/institutions/${id}/extend-trial`, { days });
  return res.data.data;
};
