import { api } from './client';
import type {
  ApiResponse,
  BillingOverview,
  Institution,
  PaymentGateway,
  PlanDefinition,
  PlanTier,
  SubscriptionPayment,
  User,
} from '@/types';

export interface RegisterInstitutionPayload {
  institutionName: string;
  slug: string;
  plan?: PlanTier;
  customDomain?: string;
  adminName: string;
  adminEmail: string;
  password: string;
  contactEmail?: string;
}

export interface RegisterInstitutionResponse {
  institution: Institution;
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface UpdateBrandingPayload {
  name?: string;
  logoUrl?: string;
  contactEmail?: string;
  customDomain?: string;
}

export interface SubscribePlanPayload {
  plan: Exclude<PlanTier, 'FREE'>;
  gateway: PaymentGateway;
  referenceId?: string;
  notes?: string;
}

export const getInstitutionPlans = async () => {
  const res = await api.get<ApiResponse<PlanDefinition[]>>('/institutions/plans');
  return res.data?.data ?? [];
};

export const getCurrentInstitution = async () => {
  const res = await api.get<ApiResponse<Institution | null>>('/institutions/current');
  return res.data?.data ?? null;
};

export const registerInstitution = async (data: RegisterInstitutionPayload) => {
  const res = await api.post<RegisterInstitutionResponse>('/institutions/register', data);
  return res.data;
};

export const getBillingOverview = async () => {
  const res = await api.get<ApiResponse<BillingOverview>>('/institutions/billing');
  return res.data.data;
};

export const updateInstitutionBranding = async (data: UpdateBrandingPayload) => {
  const res = await api.put<ApiResponse<Institution>>('/institutions/branding', data);
  return res.data.data;
};

export const subscribeInstitutionPlan = async (data: SubscribePlanPayload) => {
  const res = await api.post<ApiResponse<{ institution: Institution; payment: SubscriptionPayment }>>(
    '/institutions/subscribe',
    data
  );
  return res.data.data;
};

export interface KhaltiInitiateResult {
  paymentId: string;
  pidx: string;
  paymentUrl: string;
  chargedAmountNpr: number;
  isSandbox: boolean;
}

export interface KhaltiVerifyResult {
  verified: boolean;
  status: string;
  institution: Institution;
  payment: SubscriptionPayment;
}

export const initiateKhaltiPayment = async (plan: Exclude<PlanTier, 'FREE'>, returnUrl?: string) => {
  const res = await api.post<ApiResponse<KhaltiInitiateResult>>('/institutions/khalti/initiate', {
    plan,
    returnUrl,
  });
  return res.data.data;
};

export const verifyKhaltiPayment = async (pidx: string) => {
  const res = await api.post<ApiResponse<KhaltiVerifyResult>>('/institutions/khalti/verify', { pidx });
  return res.data.data;
};

export const downloadInvoicePdf = async (paymentId: string) => {
  const res = await api.get(`/institutions/invoices/${paymentId}/pdf`, { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APTS-Invoice-${paymentId.slice(0, 8).toUpperCase()}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
