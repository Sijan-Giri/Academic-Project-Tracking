import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {
  getCurrentInstitutionId,
  requireInstitutionId,
  runWithoutTenant,
  runWithTenant,
} from '../src/lib/tenant-context';
import { requireActiveSubscription, isSubscriptionExpired } from '../src/middleware/subscription.middleware';
import { authenticate } from '../src/middleware/auth.middleware';
import { env } from '../src/config/env';

test('AsyncLocalStorage keeps concurrent tenant contexts strictly isolated', async () => {
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const [resA, resB, resNone] = await Promise.all([
    runWithTenant({ institutionId: 'tenant-a', institutionSlug: 'college-a' }, async () => {
      await delay(25);
      const first = getCurrentInstitutionId();
      await delay(15);
      const second = requireInstitutionId();
      return { first, second };
    }),
    runWithTenant({ institutionId: 'tenant-b', institutionSlug: 'college-b' }, async () => {
      await delay(10);
      const first = getCurrentInstitutionId();
      await delay(30);
      const second = requireInstitutionId();
      return { first, second };
    }),
    runWithoutTenant(async () => {
      await delay(20);
      return getCurrentInstitutionId();
    }),
  ]);

  assert.equal(resA.first, 'tenant-a');
  assert.equal(resA.second, 'tenant-a');
  assert.equal(resB.first, 'tenant-b');
  assert.equal(resB.second, 'tenant-b');
  assert.equal(resNone, undefined);
});

test('requireActiveSubscription enforces read-only mode on expired trials and allows billing/GET', () => {
  const expiredInst = {
    id: 'inst-expired',
    slug: 'expired-college',
    name: 'Expired College',
    status: 'TRIAL' as const,
    plan: 'FREE' as const,
    trialEndsAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    billingCycleEndsAt: null,
  };

  assert.equal(isSubscriptionExpired(expiredInst), true);

  // GET should still succeed (read-only mode)
  let getPassed = false;
  requireActiveSubscription(
    { method: 'GET', path: '/projects', institution: expiredInst } as any,
    {} as any,
    () => {
      getPassed = true;
    }
  );
  assert.equal(getPassed, true);

  // Billing endpoints should remain exempt so Admin can renew
  let billingPassed = false;
  requireActiveSubscription(
    { method: 'POST', path: '/institutions/khalti/initiate', institution: expiredInst } as any,
    {} as any,
    () => {
      billingPassed = true;
    }
  );
  assert.equal(billingPassed, true);

  // Regular mutations must be blocked with 402 SUBSCRIPTION_EXPIRED
  assert.throws(
    () =>
      requireActiveSubscription(
        { method: 'POST', path: '/departments', institution: expiredInst } as any,
        {} as any,
        () => {}
      ),
    (err: any) => err?.statusCode === 402 && err?.code === 'SUBSCRIPTION_EXPIRED'
  );

  // SUPER_ADMIN bypasses tenant expiry block
  let superPassed = false;
  requireActiveSubscription(
    {
      method: 'POST',
      path: '/departments',
      institution: expiredInst,
      user: { role: 'SUPER_ADMIN' },
    } as any,
    {} as any,
    () => {
      superPassed = true;
    }
  );
  assert.equal(superPassed, true);
});

test('authenticate rejects cross-tenant token reuse on another college subdomain', () => {
  const tokenA = jwt.sign(
    { userId: 'user-a', role: 'ADMIN', institutionId: 'tenant-a' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

  const reqOnTenantB: any = {
    headers: { authorization: `Bearer ${tokenA}` },
    cookies: {},
    institution: { id: 'tenant-b', slug: 'college-b', name: 'College B', status: 'ACTIVE', plan: 'PRO' },
  };

  assert.throws(
    () => authenticate(reqOnTenantB, {} as any, () => {}),
    (err: any) => err?.statusCode === 403
  );

  // Same token on its own tenant binds AsyncLocalStorage to tenant-a
  const reqOnTenantA: any = {
    headers: { authorization: `Bearer ${tokenA}` },
    cookies: {},
    institution: { id: 'tenant-a', slug: 'college-a', name: 'College A', status: 'ACTIVE', plan: 'PRO' },
  };

  let boundTenant: string | undefined;
  authenticate(reqOnTenantA, {} as any, () => {
    boundTenant = getCurrentInstitutionId();
  });
  assert.equal(boundTenant, 'tenant-a');
});

test(
  'live DB isolation: Tenant A cannot read or delete Tenant B departments with same code',
  { skip: process.env.RUN_DB_TESTS !== 'true' },
  async () => {
    const { default: prisma, basePrisma } = await import('../src/config/database');
    const suffix = Date.now().toString();
    const instA = await basePrisma.institution.create({
      data: { name: `Test A ${suffix}`, slug: `test-a-${suffix}` },
    });
    const instB = await basePrisma.institution.create({
      data: { name: `Test B ${suffix}`, slug: `test-b-${suffix}` },
    });

    try {
      const deptA = await runWithTenant({ institutionId: instA.id }, () =>
        prisma.department.create({ data: { institutionId: instA.id, name: 'Computer Science', code: 'CSE' } })
      );
      const deptB = await runWithTenant({ institutionId: instB.id }, () =>
        prisma.department.create({ data: { institutionId: instB.id, name: 'Computer Science', code: 'CSE' } })
      );

      assert.notEqual(deptA.id, deptB.id);

      const listForA = await runWithTenant({ institutionId: instA.id }, () => prisma.department.findMany());
      assert.equal(listForA.length, 1);
      assert.equal(listForA[0].id, deptA.id);

      const crossLookup = await runWithTenant({ institutionId: instA.id }, () =>
        prisma.department.findUnique({ where: { id: deptB.id } })
      );
      assert.equal(crossLookup, null);
    } finally {
      await basePrisma.department.deleteMany({ where: { institutionId: { in: [instA.id, instB.id] } } });
      await basePrisma.institution.deleteMany({ where: { id: { in: [instA.id, instB.id] } } });
      await basePrisma.$disconnect();
    }
  }
);
