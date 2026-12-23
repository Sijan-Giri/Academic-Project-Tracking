import { AsyncLocalStorage } from 'async_hooks';
import { UnauthorizedError } from '../shared/errors';

export const DEFAULT_INSTITUTION_ID = 'default-institution';
export const DEFAULT_INSTITUTION_SLUG = 'default';

export interface TenantStore {
  institutionId: string;
  institutionSlug?: string;
  bypass?: boolean;
}

const tenantStorage = new AsyncLocalStorage<TenantStore>();

export const runWithTenant = <T>(store: TenantStore, fn: () => T): T => {
  return tenantStorage.run(store, fn);
};

export const runWithoutTenant = <T>(fn: () => T): T => {
  return tenantStorage.run({ institutionId: '', bypass: true }, fn);
};

export const getTenantStore = (): TenantStore | undefined => {
  return tenantStorage.getStore();
};

export const getCurrentInstitutionId = (): string | undefined => {
  const store = tenantStorage.getStore();
  if (!store || store.bypass || !store.institutionId) return undefined;
  return store.institutionId;
};

export const requireInstitutionId = (): string => {
  const id = getCurrentInstitutionId();
  if (!id) {
    throw new UnauthorizedError('Institution context is required');
  }
  return id;
};
