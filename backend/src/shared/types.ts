import { Request } from 'express';
import { InstitutionStatus, PlanTier, Role } from '@prisma/client';

export interface JwtPayload {
  userId: string;
  id: string;
  role: Role;
  institutionId: string;
  email?: string;
}

export interface TenantInfo {
  id: string;
  slug: string;
  name: string;
  status: InstitutionStatus;
  plan: PlanTier;
  trialEndsAt?: Date | null;
  billingCycleEndsAt?: Date | null;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
  institution?: TenantInfo;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
}
