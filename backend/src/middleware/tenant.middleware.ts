import { Response, NextFunction } from 'express';
import { basePrisma } from '../config/database';
import cache from '../lib/cache';
import { DEFAULT_INSTITUTION_SLUG, runWithTenant } from '../lib/tenant-context';
import { AuthRequest, TenantInfo } from '../shared/types';
import { ForbiddenError, NotFoundError } from '../shared/errors';

const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'app', 'admin', 'localhost']);

const extractSubdomain = (hostHeader?: string): string | null => {
  if (!hostHeader) return null;
  const host = hostHeader.split(':')[0].toLowerCase().trim();
  if (!host || host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return null;
  }

  // Support local subdomain testing like tu.localhost
  if (host.endsWith('.localhost')) {
    const sub = host.slice(0, -'.localhost'.length);
    return sub && !RESERVED_SUBDOMAINS.has(sub) ? sub : null;
  }

  // Standard domain like tu.apts.app -> "tu"
  const parts = host.split('.');
  if (parts.length >= 3) {
    const sub = parts[0];
    return sub && !RESERVED_SUBDOMAINS.has(sub) ? sub : null;
  }

  return null;
};

const extractSlugFromRequest = (req: AuthRequest): string => {
  const headerSlug = req.headers['x-institution-slug'];
  if (typeof headerSlug === 'string' && headerSlug.trim()) {
    return headerSlug.trim().toLowerCase();
  }

  // Try Host header first, then Origin header (for cross-origin SPA calls like tu.apts.app -> api.apts.app)
  const hostSub = extractSubdomain(req.headers.host);
  if (hostSub) return hostSub;

  const origin = req.headers.origin;
  if (origin) {
    try {
      const originHost = new URL(origin).hostname;
      const originSub = extractSubdomain(originHost);
      if (originSub) return originSub;
    } catch (_) {}
  }

  return DEFAULT_INSTITUTION_SLUG;
};

const INSTITUTION_CACHE_TTL_MS = 5 * 60_000;
const inFlightBySlug = new Map<string, Promise<TenantInfo | null>>();
const inFlightByDomain = new Map<string, Promise<TenantInfo | null>>();

export const resolveInstitutionBySlug = async (slug: string): Promise<TenantInfo | null> => {
  const cacheKey = `institution:slug:${slug}`;
  const cached = cache.get<TenantInfo>(cacheKey);
  if (cached) return cached;

  // Deduplicate concurrent cold-cache lookups so parallel page requests don't exhaust the DB pool.
  const existing = inFlightBySlug.get(slug);
  if (existing) return existing;

  const promise = (basePrisma.institution as any)
    .findUnique({
      where: { slug },
      select: { id: true, slug: true, name: true, status: true, plan: true, trialEndsAt: true, billingCycleEndsAt: true },
    })
    .then((inst: TenantInfo | null) => {
      if (inst) cache.set(cacheKey, inst, INSTITUTION_CACHE_TTL_MS);
      return inst;
    })
    .finally(() => {
      inFlightBySlug.delete(slug);
    });

  inFlightBySlug.set(slug, promise);
  return promise;
};

export const resolveInstitutionByDomain = async (domain: string): Promise<TenantInfo | null> => {
  const normalized = domain.split(':')[0].toLowerCase().trim();
  if (!normalized || normalized === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(normalized)) {
    return null;
  }

  const cacheKey = `institution:domain:${normalized}`;
  const cached = cache.get<TenantInfo>(cacheKey);
  if (cached) return cached;

  const existing = inFlightByDomain.get(normalized);
  if (existing) return existing;

  const promise = (basePrisma.institution as any)
    .findUnique({
      where: { customDomain: normalized },
      select: { id: true, slug: true, name: true, status: true, plan: true, trialEndsAt: true, billingCycleEndsAt: true },
    })
    .then((inst: TenantInfo | null) => {
      if (inst) cache.set(cacheKey, inst, INSTITUTION_CACHE_TTL_MS);
      return inst;
    })
    .finally(() => {
      inFlightByDomain.delete(normalized);
    });

  inFlightByDomain.set(normalized, promise);
  return promise;
};

export const tenantMiddleware = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  let inst: TenantInfo | null = null;

  // 1. Check custom domain match first (e.g. projects.college.edu.np)
  const originHost = (() => {
    try {
      return req.headers.origin ? new URL(req.headers.origin).hostname : null;
    } catch {
      return null;
    }
  })();

  if (originHost) {
    inst = await resolveInstitutionByDomain(originHost);
  }
  if (!inst && req.headers.host) {
    inst = await resolveInstitutionByDomain(req.headers.host);
  }

  // 2. Fallback to subdomain / X-Institution-Slug / default
  if (!inst) {
    const slug = extractSlugFromRequest(req);
    inst = await resolveInstitutionBySlug(slug);
    if (!inst) {
      throw new NotFoundError(`Institution "${slug}" not found`);
    }
  }

  if (inst.status === 'SUSPENDED' || inst.status === 'CANCELLED') {
    throw new ForbiddenError('This institution workspace is currently inactive');
  }

  req.institution = inst;
  runWithTenant({ institutionId: inst.id, institutionSlug: inst.slug }, () => next());
};
