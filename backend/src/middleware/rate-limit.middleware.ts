import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import type { Request } from 'express';
import { env } from '../config/env';

const isDev = env.NODE_ENV === 'development';

/**
 * Keys authenticated requests by tenant + userId so hundreds of students sharing
 * one college campus Wi-Fi NAT IP don't accidentally trip each other's rate limits.
 * Unauthenticated requests fall back to client IP.
 */
const tenantUserKeyGenerator = (req: Request): string => {
  try {
    const authHeader = req.headers.authorization;
    const bearer = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const token = (req as any).cookies?.access_token || bearer;
    if (token) {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as { userId?: string; institutionId?: string };
      if (decoded?.userId) {
        return `u:${decoded.institutionId || 'default'}:${decoded.userId}`;
      }
    }
  } catch (_) {
    // Expired/invalid token -> fall back to IP key
  }
  return `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`;
};

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 300,
  keyGenerator: tenantUserKeyGenerator,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  skip: (req) => req.path === '/health',
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 50 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 200 : 30,
  keyGenerator: tenantUserKeyGenerator,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Upload limit reached. You may upload again in 1 hour.',
    code: 'UPLOAD_RATE_LIMIT_EXCEEDED',
  },
});
