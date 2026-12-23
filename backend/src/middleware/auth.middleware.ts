import { Response, NextFunction } from 'express';
import { AuthRequest } from '../shared/types';
import { ForbiddenError, UnauthorizedError } from '../shared/errors';
import { verifyToken } from '../shared/utils';
import { env } from '../config/env';
import { DEFAULT_INSTITUTION_SLUG, runWithTenant } from '../lib/tenant-context';

export const authenticate = (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
  const token = req.cookies?.access_token || bearerToken;

  if (!token) throw new UnauthorizedError('No access token provided');
  const payload = verifyToken(token, env.JWT_ACCESS_SECRET);
  if (!payload.institutionId) {
    throw new UnauthorizedError('Invalid token: missing institution context');
  }

  // If the request targeted a specific college subdomain, ensure the token belongs to it.
  if (
    req.institution &&
    req.institution.slug !== DEFAULT_INSTITUTION_SLUG &&
    req.institution.id !== payload.institutionId
  ) {
    throw new ForbiddenError('Account does not belong to this institution');
  }

  req.user = payload;
  runWithTenant(
    { institutionId: payload.institutionId, institutionSlug: req.institution?.slug },
    () => next()
  );
};
