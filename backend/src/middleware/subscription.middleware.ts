import { Response, NextFunction } from 'express';
import { AuthRequest } from '../shared/types';
import { AppError, ForbiddenError } from '../shared/errors';

const READ_ONLY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PREFIXES = ['/auth', '/institutions', '/super-admin'];

export const isSubscriptionExpired = (inst?: AuthRequest['institution']): boolean => {
  if (!inst) return false;
  const now = Date.now();
  if (inst.status === 'TRIAL' && inst.trialEndsAt) {
    return new Date(inst.trialEndsAt).getTime() < now;
  }
  if (inst.status === 'ACTIVE' && inst.billingCycleEndsAt) {
    return new Date(inst.billingCycleEndsAt).getTime() < now;
  }
  return false;
};

/**
 * Enforces read-only mode when an institution's trial or annual subscription expires.
 * Auth, Billing, and Super Admin routes remain accessible so admins can always renew.
 */
export const requireActiveSubscription = (req: AuthRequest, _res: Response, next: NextFunction) => {
  if (READ_ONLY_METHODS.has(req.method)) return next();
  if (EXEMPT_PREFIXES.some((prefix) => req.path.startsWith(prefix))) return next();
  if ((req.user?.role as string) === 'SUPER_ADMIN') return next();

  const inst = req.institution;
  if (!inst) return next();

  if (inst.status === 'SUSPENDED' || inst.status === 'CANCELLED') {
    throw new ForbiddenError('This institution workspace is suspended. Contact platform support.');
  }

  if (isSubscriptionExpired(inst)) {
    throw new AppError(
      'Your subscription or free trial has expired. Your workspace is currently in read-only mode — upgrade in Admin → Billing & Plan to resume editing.',
      402,
      'SUBSCRIPTION_EXPIRED'
    );
  }

  next();
};
