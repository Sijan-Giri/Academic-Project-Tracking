import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { InstitutionStatus } from '@prisma/client';
import { AuthRequest } from '../../shared/types';
import { sendSuccess } from '../../shared/utils';
import { superAdminService } from './super-admin.service';

const statusSchema = z.object({
  status: z.nativeEnum(InstitutionStatus),
});

const planSchema = z.object({
  plan: z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE']),
});

const extendTrialSchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(14),
});

export const superAdminController = {
  getOverview: async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = await superAdminService.getPlatformOverview();
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  },

  updateStatus: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { status } = statusSchema.parse(req.body);
      const data = await superAdminService.updateInstitutionStatus(req.params.id, status);
      return sendSuccess(res, data, `Institution status updated to ${status}`);
    } catch (error) {
      next(error);
    }
  },

  updatePlan: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { plan } = planSchema.parse(req.body);
      const data = await superAdminService.updateInstitutionPlan(req.params.id, plan);
      return sendSuccess(res, data, `Institution plan updated to ${plan}`);
    } catch (error) {
      next(error);
    }
  },

  extendTrial: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { days } = extendTrialSchema.parse(req.body);
      const data = await superAdminService.extendTrial(req.params.id, days);
      return sendSuccess(res, data, `Trial extended by ${days} days`);
    } catch (error) {
      next(error);
    }
  },
};
