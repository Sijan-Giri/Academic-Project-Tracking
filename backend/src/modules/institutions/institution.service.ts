import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { InstitutionStatus, Role } from '@prisma/client';
import prisma, { basePrisma } from '../../config/database';
import { env } from '../../config/env';
import cache from '../../lib/cache';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors';
import { requireInstitutionId, runWithTenant } from '../../lib/tenant-context';
import { createAuditLog } from '../audit/audit.service';
import { getPlanById, PLAN_CATALOG } from './plans.catalog';
import { khaltiService } from './khalti.service';
import type {
  InitiateKhaltiInput,
  RegisterInstitutionInput,
  SubscribePlanInput,
  UpdateBrandingInput,
  VerifyKhaltiInput,
} from './institution.schema';

const TRIAL_DAYS = 30;
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const DEFAULT_SETTINGS = [
  { key: 'max_team_size', value: '4' },
  { key: 'min_team_size', value: '1' },
  { key: 'abstract_max_words', value: '500' },
  { key: 'plagiarism_threshold', value: '30' },
];

const PUBLIC_INSTITUTION_SELECT: any = {
  id: true,
  name: true,
  slug: true,
  customDomain: true,
  logoUrl: true,
  contactEmail: true,
  status: true,
  plan: true,
  trialEndsAt: true,
  billingCycleEndsAt: true,
  maxStudents: true,
  maxDepartments: true,
  createdAt: true,
};

export const institutionService = {
  getPlans() {
    return PLAN_CATALOG;
  },

  async getPublicById(institutionId: string) {
    return (basePrisma.institution as any).findUnique({
      where: { id: institutionId },
      select: PUBLIC_INSTITUTION_SELECT,
    });
  },

  async registerInstitution(data: RegisterInstitutionInput, ipAddress?: string, userAgent?: string) {
    const planDef = getPlanById(data.plan || 'FREE');

    const [existingSlug, existingEmail, existingDomain] = await Promise.all([
      basePrisma.institution.findUnique({ where: { slug: data.slug } }),
      basePrisma.user.findUnique({ where: { email: data.adminEmail } }),
      data.customDomain
        ? (basePrisma.institution as any).findUnique({ where: { customDomain: data.customDomain } })
        : Promise.resolve(null),
    ]);

    if (existingSlug) {
      throw new ConflictError(`Subdomain "${data.slug}" is already taken`);
    }
    if (existingEmail) {
      throw new ConflictError('An account with this email address already exists');
    }
    if (existingDomain) {
      throw new ConflictError(`Custom domain "${data.customDomain}" is already registered`);
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);

    const { institution, adminUser } = await basePrisma.$transaction(async (tx: any) => {
      const institution = await tx.institution.create({
        data: {
          name: data.institutionName,
          slug: data.slug,
          customDomain: planDef.customDomain ? data.customDomain ?? null : null,
          contactEmail: data.contactEmail || data.adminEmail,
          status: InstitutionStatus.TRIAL,
          plan: planDef.id,
          trialEndsAt,
          maxStudents: planDef.maxStudents,
          maxDepartments: planDef.maxDepartments,
        },
        select: PUBLIC_INSTITUTION_SELECT,
      });

      const adminUser = await tx.user.create({
        data: {
          institutionId: institution.id,
          name: data.adminName,
          email: data.adminEmail,
          password: hashedPassword,
          role: Role.ADMIN,
        },
      });

      await tx.settings.createMany({
        data: DEFAULT_SETTINGS.map((s) => ({
          institutionId: institution.id,
          key: s.key,
          value: s.value,
        })),
      });

      return { institution, adminUser };
    });

    const accessToken = jwt.sign(
      { userId: adminUser.id, role: adminUser.role, institutionId: institution.id },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );
    const refreshToken = jwt.sign(
      { userId: adminUser.id, institutionId: institution.id },
      env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    await runWithTenant({ institutionId: institution.id, institutionSlug: institution.slug }, () =>
      createAuditLog({
        userId: adminUser.id,
        action: 'CREATE',
        entityType: 'Institution',
        entityId: institution.id,
        newValue: { name: institution.name, slug: institution.slug, plan: institution.plan, adminEmail: adminUser.email },
        ipAddress,
        userAgent,
      })
    );

    const { password: _, ...userWithoutPassword } = adminUser;
    return {
      institution,
      user: { ...userWithoutPassword, institution },
      accessToken,
      refreshToken,
    };
  },

  async getBillingOverview() {
    const institutionId = requireInstitutionId();
    const institution = await this.getPublicById(institutionId);
    if (!institution) throw new NotFoundError('Institution not found');

    const [studentsCount, departmentsCount, facultyCount, projectsCount, payments] = await Promise.all([
      prisma.user.count({ where: { role: Role.STUDENT, isActive: true } }),
      prisma.department.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: { in: [Role.FACULTY, Role.COORDINATOR, Role.PANEL] }, isActive: true } }),
      prisma.project.count(),
      (basePrisma as any).subscriptionPayment
        ? (basePrisma as any).subscriptionPayment.findMany({
            where: { institutionId },
            orderBy: { createdAt: 'desc' },
            take: 25,
          })
        : Promise.resolve([]),
    ]);

    return {
      institution,
      usage: {
        students: studentsCount,
        maxStudents: institution.maxStudents ?? 100,
        departments: departmentsCount,
        maxDepartments: institution.maxDepartments ?? 3,
        faculty: facultyCount,
        projects: projectsCount,
      },
      plans: PLAN_CATALOG,
      payments,
    };
  },

  async updateBranding(data: UpdateBrandingInput, userId?: string) {
    const institutionId = requireInstitutionId();
    const current = await this.getPublicById(institutionId);
    if (!current) throw new NotFoundError('Institution not found');

    const planDef = getPlanById(current.plan);
    if (data.customDomain && !planDef.customDomain) {
      throw new ForbiddenError('Custom domains require Institution Pro or Enterprise plan');
    }

    if (data.customDomain && data.customDomain !== current.customDomain) {
      const taken = await (basePrisma.institution as any).findUnique({
        where: { customDomain: data.customDomain },
      });
      if (taken && taken.id !== institutionId) {
        throw new ConflictError(`Custom domain "${data.customDomain}" is already in use`);
      }
    }

    const updated = await (basePrisma.institution as any).update({
      where: { id: institutionId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
        ...(data.contactEmail !== undefined ? { contactEmail: data.contactEmail } : {}),
        ...(data.customDomain !== undefined ? { customDomain: data.customDomain } : {}),
      },
      select: PUBLIC_INSTITUTION_SELECT,
    });

    cache.invalidate(`institution:slug:${current.slug}`);
    if (current.customDomain) cache.invalidate(`institution:domain:${current.customDomain}`);
    if (updated.customDomain) cache.invalidate(`institution:domain:${updated.customDomain}`);

    if (userId) {
      await createAuditLog({
        userId,
        action: 'UPDATE',
        entityType: 'Institution',
        entityId: institutionId,
        oldValue: current,
        newValue: updated,
      });
    }

    return updated;
  },

  async subscribePlan(data: SubscribePlanInput, userId?: string) {
    const institutionId = requireInstitutionId();
    const current = await this.getPublicById(institutionId);
    if (!current) throw new NotFoundError('Institution not found');

    const planDef = getPlanById(data.plan);
    const now = new Date();
    const baseStart =
      current.billingCycleEndsAt && new Date(current.billingCycleEndsAt) > now
        ? new Date(current.billingCycleEndsAt)
        : now;
    const periodEnd = new Date(baseStart.getTime() + YEAR_MS);

    const { institution, payment } = await basePrisma.$transaction(async (tx: any) => {
      const institution = await tx.institution.update({
        where: { id: institutionId },
        data: {
          plan: planDef.id,
          status: InstitutionStatus.ACTIVE,
          maxStudents: planDef.maxStudents,
          maxDepartments: planDef.maxDepartments,
          billingCycleEndsAt: periodEnd,
        },
        select: PUBLIC_INSTITUTION_SELECT,
      });

      const payment = await tx.subscriptionPayment.create({
        data: {
          institutionId,
          plan: planDef.id,
          amountNpr: planDef.priceNprYearly,
          gateway: data.gateway,
          status: 'COMPLETED',
          referenceId: data.referenceId || `${data.gateway}-${Date.now()}`,
          notes: data.notes,
          periodStart: now,
          periodEnd,
        },
      });

      return { institution, payment };
    });

    cache.invalidate(`institution:slug:${current.slug}`);
    if (current.customDomain) cache.invalidate(`institution:domain:${current.customDomain}`);

    if (userId) {
      await createAuditLog({
        userId,
        action: 'UPDATE',
        entityType: 'Subscription',
        entityId: payment.id,
        oldValue: { plan: current.plan, status: current.status },
        newValue: { plan: institution.plan, status: institution.status, gateway: data.gateway, amountNpr: planDef.priceNprYearly },
      });
    }

    return { institution, payment };
  },

  async initiateKhaltiSubscription(data: InitiateKhaltiInput, userId: string, originUrl?: string) {
    const institutionId = requireInstitutionId();
    const [institution, adminUser] = await Promise.all([
      this.getPublicById(institutionId),
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    ]);
    if (!institution) throw new NotFoundError('Institution not found');

    const planDef = getPlanById(data.plan);
    const now = new Date();
    const periodEnd = new Date(now.getTime() + YEAR_MS);

    const pendingPayment = await (basePrisma as any).subscriptionPayment.create({
      data: {
        institutionId,
        plan: planDef.id,
        amountNpr: planDef.priceNprYearly,
        gateway: 'KHALTI',
        status: 'PENDING',
        notes: 'Khalti Sandbox ePayment initiated',
        periodStart: now,
        periodEnd,
      },
    });

    const websiteUrl = (originUrl || env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const returnUrl = data.returnUrl || `${websiteUrl}/admin/billing?gateway=khalti`;

    try {
      const khaltiRes = await khaltiService.initiatePayment({
        purchaseOrderId: pendingPayment.id,
        purchaseOrderName: `APTS ${planDef.name} (1 Year)`,
        amountNpr: planDef.priceNprYearly,
        customerName: adminUser?.name || institution.name,
        customerEmail: adminUser?.email || institution.contactEmail || 'admin@apts.edu',
        returnUrl,
        websiteUrl,
      });

      await (basePrisma as any).subscriptionPayment.update({
        where: { id: pendingPayment.id },
        data: {
          referenceId: khaltiRes.pidx,
          notes: khaltiRes.isSandbox
            ? `Khalti Sandbox demo charge: Rs. ${khaltiRes.chargedAmountNpr} (Plan value: Rs. ${planDef.priceNprYearly})`
            : `Khalti ePayment pidx: ${khaltiRes.pidx}`,
        },
      });

      return {
        paymentId: pendingPayment.id,
        pidx: khaltiRes.pidx,
        paymentUrl: khaltiRes.payment_url,
        chargedAmountNpr: khaltiRes.chargedAmountNpr,
        isSandbox: khaltiRes.isSandbox,
      };
    } catch (err) {
      await (basePrisma as any).subscriptionPayment
        .update({ where: { id: pendingPayment.id }, data: { status: 'FAILED' } })
        .catch(() => {});
      throw err;
    }
  },

  async verifyKhaltiSubscription(data: VerifyKhaltiInput, userId?: string) {
    const institutionId = requireInstitutionId();
    const current = await this.getPublicById(institutionId);
    if (!current) throw new NotFoundError('Institution not found');

    const pendingPayment = await (basePrisma as any).subscriptionPayment.findFirst({
      where: { institutionId, referenceId: data.pidx },
      orderBy: { createdAt: 'desc' },
    });
    if (!pendingPayment) {
      throw new NotFoundError('No matching Khalti payment found for this institution');
    }

    // Idempotent if already verified
    if (pendingPayment.status === 'COMPLETED') {
      return { verified: true, status: 'Completed', institution: current, payment: pendingPayment };
    }

    const lookup = await khaltiService.lookupPayment(data.pidx);

    if (lookup.status !== 'Completed') {
      if (lookup.status === 'User canceled' || lookup.status === 'Expired' || lookup.status === 'Refunded') {
        await (basePrisma as any).subscriptionPayment.update({
          where: { id: pendingPayment.id },
          data: { status: 'FAILED', notes: `Khalti status: ${lookup.status}` },
        });
      }
      return { verified: false, status: lookup.status, institution: current, payment: pendingPayment };
    }

    const planDef = getPlanById(pendingPayment.plan);
    const now = new Date();
    const baseStart =
      current.billingCycleEndsAt && new Date(current.billingCycleEndsAt) > now
        ? new Date(current.billingCycleEndsAt)
        : now;
    const periodEnd = new Date(baseStart.getTime() + YEAR_MS);

    const { institution, payment } = await basePrisma.$transaction(async (tx: any) => {
      const institution = await tx.institution.update({
        where: { id: institutionId },
        data: {
          plan: planDef.id,
          status: InstitutionStatus.ACTIVE,
          maxStudents: planDef.maxStudents,
          maxDepartments: planDef.maxDepartments,
          billingCycleEndsAt: periodEnd,
        },
        select: PUBLIC_INSTITUTION_SELECT,
      });

      const payment = await tx.subscriptionPayment.update({
        where: { id: pendingPayment.id },
        data: {
          status: 'COMPLETED',
          referenceId: lookup.transaction_id || data.pidx,
          periodStart: now,
          periodEnd,
          notes: `Verified via Khalti (pidx: ${data.pidx}, txn: ${lookup.transaction_id || 'N/A'})`,
        },
      });

      return { institution, payment };
    });

    cache.invalidate(`institution:slug:${current.slug}`);
    if (current.customDomain) cache.invalidate(`institution:domain:${current.customDomain}`);

    if (userId) {
      await createAuditLog({
        userId,
        action: 'UPDATE',
        entityType: 'Subscription',
        entityId: payment.id,
        oldValue: { plan: current.plan, status: current.status },
        newValue: { plan: institution.plan, status: institution.status, gateway: 'KHALTI', pidx: data.pidx, transactionId: lookup.transaction_id },
      });
    }

    return { verified: true, status: lookup.status, institution, payment };
  },

  async getInvoiceForDownload(paymentId: string) {
    const institutionId = requireInstitutionId();
    const [institution, payment] = await Promise.all([
      this.getPublicById(institutionId),
      (basePrisma as any).subscriptionPayment.findFirst({
        where: { id: paymentId, institutionId },
      }),
    ]);
    if (!institution || !payment) {
      throw new NotFoundError('Invoice not found');
    }
    return { institution, payment };
  },
};
