import { InstitutionStatus, Role } from '@prisma/client';
import { basePrisma } from '../../config/database';
import cache from '../../lib/cache';
import { NotFoundError } from '../../shared/errors';
import { getPlanById } from '../institutions/plans.catalog';

const invalidateInstitutionCache = (inst: { slug?: string; customDomain?: string | null }) => {
  if (inst.slug) cache.invalidate(`institution:slug:${inst.slug}`);
  if (inst.customDomain) cache.invalidate(`institution:domain:${inst.customDomain}`);
};

export const superAdminService = {
  async getPlatformOverview() {
    const [institutions, totalUsers, totalStudents, totalProjects, payments] = await Promise.all([
      (basePrisma.institution as any).findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              users: true,
              departments: true,
              projects: true,
            },
          },
          subscriptionPayments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      }),
      basePrisma.user.count({ where: { isActive: true } }),
      basePrisma.user.count({ where: { role: Role.STUDENT, isActive: true } }),
      basePrisma.project.count(),
      (basePrisma as any).subscriptionPayment
        ? (basePrisma as any).subscriptionPayment.findMany({
            where: { status: 'COMPLETED' },
            orderBy: { createdAt: 'desc' },
            take: 100,
          })
        : Promise.resolve([]),
    ]);

    const totalRevenueNpr = payments.reduce((sum: number, p: any) => sum + Number(p.amountNpr || 0), 0);

    const statusCounts = {
      ACTIVE: 0,
      TRIAL: 0,
      SUSPENDED: 0,
      CANCELLED: 0,
    };
    const planCounts: Record<string, number> = { FREE: 0, BASIC: 0, PRO: 0, ENTERPRISE: 0 };

    for (const inst of institutions) {
      if (inst.status in statusCounts) (statusCounts as any)[inst.status]++;
      planCounts[inst.plan] = (planCounts[inst.plan] || 0) + 1;
    }

    return {
      metrics: {
        totalInstitutions: institutions.length,
        activeInstitutions: statusCounts.ACTIVE,
        trialInstitutions: statusCounts.TRIAL,
        suspendedInstitutions: statusCounts.SUSPENDED,
        totalUsers,
        totalStudents,
        totalProjects,
        totalRevenueNpr,
        planCounts,
      },
      institutions: institutions.map((inst: any) => ({
        id: inst.id,
        name: inst.name,
        slug: inst.slug,
        customDomain: inst.customDomain,
        contactEmail: inst.contactEmail,
        status: inst.status,
        plan: inst.plan,
        trialEndsAt: inst.trialEndsAt,
        billingCycleEndsAt: inst.billingCycleEndsAt,
        maxStudents: inst.maxStudents,
        maxDepartments: inst.maxDepartments,
        createdAt: inst.createdAt,
        counts: inst._count,
        latestPayment: inst.subscriptionPayments?.[0] || null,
      })),
      recentPayments: payments.slice(0, 15),
    };
  },

  async updateInstitutionStatus(institutionId: string, status: InstitutionStatus) {
    const existing = await (basePrisma.institution as any).findUnique({ where: { id: institutionId } });
    if (!existing) throw new NotFoundError('Institution not found');

    const updated = await (basePrisma.institution as any).update({
      where: { id: institutionId },
      data: { status },
    });

    invalidateInstitutionCache(existing);
    return updated;
  },

  async updateInstitutionPlan(institutionId: string, planId: string) {
    const existing = await (basePrisma.institution as any).findUnique({ where: { id: institutionId } });
    if (!existing) throw new NotFoundError('Institution not found');

    const planDef = getPlanById(planId);
    const now = new Date();
    const oneYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    const updated = await (basePrisma.institution as any).update({
      where: { id: institutionId },
      data: {
        plan: planDef.id,
        status: planDef.id === 'FREE' ? InstitutionStatus.TRIAL : InstitutionStatus.ACTIVE,
        maxStudents: planDef.maxStudents,
        maxDepartments: planDef.maxDepartments,
        ...(planDef.id !== 'FREE' ? { billingCycleEndsAt: oneYear } : {}),
      },
    });

    invalidateInstitutionCache(existing);
    return updated;
  },

  async extendTrial(institutionId: string, days = 14) {
    const existing = await (basePrisma.institution as any).findUnique({ where: { id: institutionId } });
    if (!existing) throw new NotFoundError('Institution not found');

    const base =
      existing.trialEndsAt && new Date(existing.trialEndsAt).getTime() > Date.now()
        ? new Date(existing.trialEndsAt)
        : new Date();
    const newTrialEnd = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);

    const updated = await (basePrisma.institution as any).update({
      where: { id: institutionId },
      data: {
        status: InstitutionStatus.TRIAL,
        trialEndsAt: newTrialEnd,
      },
    });

    invalidateInstitutionCache(existing);
    return updated;
  },
};
