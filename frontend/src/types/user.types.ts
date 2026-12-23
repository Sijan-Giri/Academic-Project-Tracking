
import type { Batch } from './system.types';
import type { Department } from './system.types';

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'COORDINATOR' | 'FACULTY' | 'PANEL' | 'STUDENT';

export type InstitutionStatus = 'TRIAL' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
export type PlanTier = 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';
export type PaymentGateway = 'KHALTI' | 'ESEWA' | 'FONEPAY' | 'BANK_TRANSFER' | 'MANUAL';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export interface Institution {
  id: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  logoUrl?: string | null;
  contactEmail?: string | null;
  status: InstitutionStatus;
  plan: PlanTier;
  trialEndsAt?: string | null;
  billingCycleEndsAt?: string | null;
  maxStudents?: number;
  maxDepartments?: number;
  createdAt?: string;
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  tagline: string;
  priceNprYearly: number;
  priceLabel: string;
  billingLabel: string;
  maxStudents: number;
  maxDepartments: number;
  customDomain: boolean;
  popular?: boolean;
  features: string[];
}

export interface SubscriptionPayment {
  id: string;
  institutionId: string;
  plan: PlanTier;
  amountNpr: number;
  gateway: PaymentGateway;
  status: PaymentStatus;
  referenceId?: string | null;
  notes?: string | null;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

export interface BillingOverview {
  institution: Institution;
  usage: {
    students: number;
    maxStudents: number;
    departments: number;
    maxDepartments: number;
    faculty: number;
    projects: number;
  };
  plans: PlanDefinition[];
  payments: SubscriptionPayment[];
}

export interface StudentProfile {
  id: string;
  userId: string;
  studentId: string;
  batchId: string;
  currentSemesterId?: string;
  phone?: string;
  batch?: Batch;
}

export interface FacultyProfile {
  id: string;
  userId: string;
  facultyId: string;
  departmentId: string;
  designation?: string;
  specialization?: string;
  phone?: string;
  department?: Department;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  institutionId?: string;
  institution?: Institution;
  isActive: boolean;
  createdAt: string;
  studentProfile?: StudentProfile;
  facultyProfile?: FacultyProfile;
}
