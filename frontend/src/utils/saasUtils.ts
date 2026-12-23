import { SAMPLE_CSV_TEMPLATES, VALID_PLAN_TIERS } from '@/constants/saas';
import type { Institution, PlanTier, SubscriptionStatusSummary } from '@/types';

export {
  getSubdomainFromLocation,
  getActiveInstitutionSlug,
  setActiveInstitutionSlug,
} from '@/lib/tenant';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export function downloadSampleCsv(kind: 'students' | 'faculty'): void {
  const template = SAMPLE_CSV_TEMPLATES[kind];
  const blob = new Blob([template.content], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, template.filename);
}

export function getSubscriptionStatusSummary(
  institution?: Institution | null
): SubscriptionStatusSummary {
  const now = Date.now();
  const trialEndMs = institution?.trialEndsAt ? new Date(institution.trialEndsAt).getTime() : null;
  const billingEndMs = institution?.billingCycleEndsAt
    ? new Date(institution.billingCycleEndsAt).getTime()
    : null;
  const isTrialExpired =
    institution?.status === 'TRIAL' && trialEndMs !== null && trialEndMs < now;
  const isCycleExpired =
    institution?.status === 'ACTIVE' && billingEndMs !== null && billingEndMs < now;
  const isExpired = isTrialExpired || isCycleExpired;
  const trialDaysLeft =
    institution?.status === 'TRIAL' && trialEndMs !== null && trialEndMs >= now
      ? Math.ceil((trialEndMs - now) / (24 * 60 * 60 * 1000))
      : null;

  return { isTrialExpired, isCycleExpired, isExpired, trialDaysLeft };
}

export function parsePlanTierParam(raw: string | null | undefined): PlanTier {
  const normalized = (raw || 'FREE').toUpperCase() as PlanTier;
  return VALID_PLAN_TIERS.includes(normalized) ? normalized : 'FREE';
}
