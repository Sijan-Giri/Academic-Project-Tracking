import { RESERVED_SUBDOMAINS, TENANT_STORAGE_KEY } from '@/constants/saas';

export function getSubdomainFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();

  if (!host || host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return null;
  }

  if (host.endsWith('.localhost')) {
    const sub = host.slice(0, -'.localhost'.length);
    return sub && !RESERVED_SUBDOMAINS.has(sub) ? sub : null;
  }

  const parts = host.split('.');
  if (parts.length >= 3) {
    const sub = parts[0];
    return sub && !RESERVED_SUBDOMAINS.has(sub) ? sub : null;
  }

  return null;
}

export function getActiveInstitutionSlug(): string | null {
  const fromHost = getSubdomainFromLocation();
  if (fromHost) return fromHost;
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TENANT_STORAGE_KEY) || null;
}

export function setActiveInstitutionSlug(slug: string | null): void {
  if (typeof window === 'undefined') return;
  if (slug && slug !== 'default') {
    localStorage.setItem(TENANT_STORAGE_KEY, slug);
  } else {
    localStorage.removeItem(TENANT_STORAGE_KEY);
  }
}
