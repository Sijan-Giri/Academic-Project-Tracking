import type { LucideIcon } from 'lucide-react';
import type { z } from 'zod';
import type {
  academicYearFormSchema,
  adminUserFormSchema,
  batchFormSchema,
  coordinatorAnnouncementSchema,
  createProjectInfoSchema,
  departmentFormSchema,
  evaluationCriteriaFormSchema,
  facultySignupSchema,
  forgotPasswordFormSchema,
  loginSchema,
  onboardingWizardSchema,
  profileFormSchema,
  profilePasswordFormSchema,
  resetPasswordFormSchema,
  reviewScheduleFormSchema,
  reviewStageFormSchema,
  reviewTemplateFormSchema,
  semesterFormSchema,
  settingsFormSchema,
} from '@/lib/validators';
import type { PaymentGateway } from './user.types';

export type LoginFormValues = z.infer<typeof loginSchema>;
export type LoginForm = LoginFormValues;

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;

export type SignupFormValues = z.infer<typeof facultySignupSchema>;
export type SignupForm = SignupFormValues;

export type OnboardingWizardFormValues = z.infer<typeof onboardingWizardSchema>;
export type WizardForm = OnboardingWizardFormValues;

export type AcademicYearFormValues = z.infer<typeof academicYearFormSchema>;
export type BatchFormValues = z.infer<typeof batchFormSchema>;
export type DepartmentFormValues = z.infer<typeof departmentFormSchema>;
export type TemplateFormValues = z.infer<typeof reviewTemplateFormSchema>;
export type SemesterFormValues = z.infer<typeof semesterFormSchema>;
export type SettingsFormValues = z.infer<typeof settingsFormSchema>;
export type SettingsValues = SettingsFormValues;
export type UserFormValues = z.infer<typeof adminUserFormSchema>;

export type AnnouncementFormValues = z.infer<typeof coordinatorAnnouncementSchema>;
export type StageFormValues = z.infer<typeof reviewStageFormSchema>;
export type StageForm = StageFormValues;
export type CriteriaFormValues = z.infer<typeof evaluationCriteriaFormSchema>;
export type CriteriaForm = CriteriaFormValues;
export type ScheduleFormValues = z.infer<typeof reviewScheduleFormSchema>;
export type ScheduleForm = ScheduleFormValues;

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export type PasswordFormValues = z.infer<typeof profilePasswordFormSchema>;
export type CreateProjectFormValues = z.infer<typeof createProjectInfoSchema>;

export interface PaymentGatewayOption {
  id: PaymentGateway;
  label: string;
  hint: string;
}

export interface SaasFeatureItem {
  icon: LucideIcon;
  title: string;
  desc: string;
}

export interface SaasStepItem {
  step: string;
  title: string;
  desc: string;
}

export interface SaasFaqItem {
  q: string;
  a: string;
}

export interface OnboardingStepItem {
  id: number;
  title: string;
  subtitle: string;
}

export interface SubscriptionStatusSummary {
  isTrialExpired: boolean;
  isCycleExpired: boolean;
  isExpired: boolean;
  trialDaysLeft: number | null;
}

export interface BulkImportSummary {
  successCount: number;
  errors: string[];
}
