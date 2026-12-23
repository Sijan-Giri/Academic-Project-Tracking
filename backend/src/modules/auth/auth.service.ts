import prisma, { basePrisma } from '../../config/database';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { ForbiddenError, UnauthorizedError, NotFoundError, ValidationError } from '../../shared/errors';
import { createAuditLog } from '../audit/audit.service';
import { sendNotification } from '../notifications/notification.service';
import { sendEmail } from '../../config/mailer';
import { Role } from '@prisma/client';
import { env } from '../../config/env';
import { DEFAULT_INSTITUTION_SLUG, getTenantStore, requireInstitutionId, runWithTenant } from '../../lib/tenant-context';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const hashOpaqueToken = (raw: string) =>
  crypto.createHash('sha256').update(raw).digest('hex');

const persistRefreshToken = async (
  userId: string,
  refreshToken: string,
  ipAddress?: string,
  userAgent?: string
) => {
  const model = (basePrisma as any).refreshToken;
  if (!model) return;
  await model
    .create({
      data: {
        userId,
        tokenHash: hashOpaqueToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        ipAddress,
        userAgent,
      },
    })
    .catch(() => {});
};

const revokeAllUserRefreshTokens = async (userId: string) => {
  const model = (basePrisma as any).refreshToken;
  if (!model) return;
  await model
    .updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    .catch(() => {});
};

export const authService = {
  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    const user = await basePrisma.user.findUnique({
      where: { email },
      include: { institution: { select: { id: true, slug: true, name: true, status: true, plan: true } } },
    });
    if (!user || !user.isActive) throw new UnauthorizedError('Invalid credentials');

    if (user.institution.status === 'SUSPENDED' || user.institution.status === 'CANCELLED') {
      throw new ForbiddenError('Your institution workspace is currently inactive');
    }

    const currentTenant = getTenantStore();
    if (
      currentTenant &&
      currentTenant.institutionSlug &&
      currentTenant.institutionSlug !== DEFAULT_INSTITUTION_SLUG &&
      currentTenant.institutionId !== user.institutionId
    ) {
      throw new UnauthorizedError('Invalid credentials for this institution');
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) throw new UnauthorizedError('Invalid credentials');

    const accessToken = jwt.sign(
      { userId: user.id, role: user.role, institutionId: user.institutionId },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );
    const refreshToken = jwt.sign(
      { userId: user.id, institutionId: user.institutionId },
      env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    await persistRefreshToken(user.id, refreshToken, ipAddress, userAgent);

    await runWithTenant({ institutionId: user.institutionId, institutionSlug: user.institution.slug }, () =>
      createAuditLog({
        userId: user.id,
        action: 'LOGIN',
        entityType: 'User',
        entityId: user.id,
        newValue: { ipAddress, userAgent },
        ipAddress,
        userAgent,
      })
    );

    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, accessToken, refreshToken };
  },

  async refreshAccessToken(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as any;

      const rtModel = (basePrisma as any).refreshToken;
      if (rtModel) {
        const stored = await rtModel.findUnique({ where: { tokenHash: hashOpaqueToken(refreshToken) } }).catch(() => null);
        if (stored && (stored.revokedAt || new Date(stored.expiresAt).getTime() < Date.now())) {
          throw new UnauthorizedError('Refresh token has been revoked');
        }
      }

      const user = await basePrisma.user.findUnique({ where: { id: payload.userId } });
      if (!user || !user.isActive) throw new UnauthorizedError('User not found');

      const accessToken = jwt.sign(
        { userId: user.id, role: user.role, institutionId: user.institutionId },
        env.JWT_ACCESS_SECRET,
        { expiresIn: '15m' }
      );
      return accessToken;
    } catch (e) {
      throw new UnauthorizedError('Invalid refresh token');
    }
  },

  async logout(refreshToken?: string) {
    if (!refreshToken) return;
    const rtModel = (basePrisma as any).refreshToken;
    if (!rtModel) return;
    await rtModel
      .updateMany({
        where: { tokenHash: hashOpaqueToken(refreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
      })
      .catch(() => {});
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        institution: {
          select: { id: true, name: true, slug: true, logoUrl: true, status: true, plan: true, trialEndsAt: true, maxStudents: true },
        },
        studentProfile: {
          include: {
            batch: { include: { department: true } },
          }
        },
        facultyProfile: { include: { department: true } }
      }
    });
    if (!user) throw new NotFoundError('User not found');
    const { password, ...rest } = user;
    return rest;
  },

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const isValid = await bcrypt.compare(oldPassword, user.password);
    if (!isValid) throw new UnauthorizedError('Old password incorrect');

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: userId }, data: { password: hashed } });
    await revokeAllUserRefreshTokens(userId);

    await sendNotification(
      userId,
      'Password Changed',
      'Your account password was updated successfully. If you did not perform this change, please contact support.',
      'STATUS_CHANGE'
    );
  },

  async createUser(data: any) {
    const institutionId = requireInstitutionId();
    const { role = Role.STUDENT, departmentId, batchId, studentId, facultyId, phone, designation, specialization, ...userData } = data;
    const hashedPassword = await bcrypt.hash(userData.password, 10);

    const user = await prisma.user.create({
      data: {
        ...userData,
        institutionId,
        password: hashedPassword,
        role,
        studentProfile: (role === Role.STUDENT && batchId) ? {
          create: { institutionId, studentId: studentId || `STU${Date.now().toString().slice(-6)}`, phone, batchId }
        } : undefined,
        facultyProfile: ((role === Role.FACULTY || role === Role.COORDINATOR || role === Role.PANEL) && departmentId) ? {
          create: { institutionId, facultyId: facultyId || `FAC${Date.now().toString().slice(-6)}`, phone, designation: designation || 'Assistant Professor', specialization, departmentId }
        } : undefined
      }
    });

    await createAuditLog({ userId: user.id, action: 'CREATE', entityType: 'User', entityId: user.id, newValue: { email: user.email, role: user.role } });
    const { password, ...rest } = user;
    return rest;
  },

  async signup(data: any, ipAddress?: string, userAgent?: string) {
    if (!data.role || data.role === Role.STUDENT) {
      throw new UnauthorizedError('Student accounts are created by administrators. Please contact your institution.');
    }

    const existing = await basePrisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new UnauthorizedError('An account with this email address already exists');
    }

    const createdUser = await this.createUser(data);

    const accessToken = jwt.sign(
      { userId: createdUser.id, role: createdUser.role, institutionId: createdUser.institutionId },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );
    const refreshToken = jwt.sign(
      { userId: createdUser.id, institutionId: createdUser.institutionId },
      env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    await persistRefreshToken(createdUser.id, refreshToken, ipAddress, userAgent);

    await createAuditLog({ userId: createdUser.id, action: 'CREATE', entityType: 'User', entityId: createdUser.id, newValue: { ipAddress, userAgent }, ipAddress, userAgent });

    return { user: createdUser, accessToken, refreshToken };
  },

  async forgotPassword(email: string) {
    const normalized = email.trim().toLowerCase();
    const user = await basePrisma.user.findUnique({
      where: { email: normalized },
      include: { institution: { select: { name: true, slug: true } } },
    });

    // Always return the same generic response so accounts cannot be enumerated.
    if (!user || !user.isActive) {
      return {
        message: 'If an account exists with that email, a password reset link has been sent.',
      };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashOpaqueToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    const resetModel = (basePrisma as any).passwordResetToken;
    if (resetModel) {
      await resetModel.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      await resetModel.create({
        data: { userId: user.id, tokenHash, expiresAt },
      });
    }

    const resetUrl = `${env.FRONTEND_URL.replace(/\/+$/, '')}/reset-password?token=${rawToken}`;
    const orgName = user.institution?.name || 'APTS';

    await sendEmail(
      user.email,
      `${orgName} — Reset Your Password`,
      `<h3>Hello ${user.name},</h3>
       <p>We received a request to reset your password for <strong>${orgName}</strong>.</p>
       <p><a href="${resetUrl}">Click here to reset your password</a> (valid for 1 hour).</p>
       <p>If you did not request this, you can safely ignore this email.</p>`
    ).catch(() => {});

    if (env.NODE_ENV === 'development') {
      console.log(`[PASSWORD RESET] ${user.email} -> ${resetUrl}`);
    }

    return {
      message: 'If an account exists with that email, a password reset link has been sent.',
      ...(env.NODE_ENV === 'development' ? { devResetUrl: resetUrl } : {}),
    };
  },

  async resetPassword(rawToken: string, newPassword: string) {
    const resetModel = (basePrisma as any).passwordResetToken;
    if (!resetModel) {
      throw new ValidationError('Password reset service is not initialized');
    }

    const tokenHash = hashOpaqueToken(rawToken);
    const record = await resetModel.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt || new Date(record.expiresAt).getTime() < Date.now()) {
      throw new ValidationError('Reset link is invalid or has expired. Please request a new one.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await basePrisma.$transaction(async (tx: any) => {
      await tx.user.update({
        where: { id: record.userId },
        data: { password: hashedPassword },
      });
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
    });

    await revokeAllUserRefreshTokens(record.userId);

    await runWithTenant({ institutionId: record.user.institutionId }, () =>
      createAuditLog({
        userId: record.userId,
        action: 'UPDATE',
        entityType: 'PasswordReset',
        entityId: record.userId,
      })
    );

    return { message: 'Your password has been reset successfully. Please sign in.' };
  },

  async bulkImportStudents(rows: any[], batchId: string) {
    const institutionId = requireInstitutionId();
    const results = { success: [] as string[], failed: [] as any[] };
    for (const row of rows) {
      try {
        const password = await bcrypt.hash(`${row.studentId}@Apts`, 10);
        await prisma.user.create({
          data: {
            institutionId,
            name: row.name,
            email: row.email,
            password,
            role: Role.STUDENT,
            studentProfile: {
              create: { institutionId, studentId: row.studentId, phone: row.phone, batchId }
            }
          }
        });
        results.success.push(row.email);
      } catch (err: any) {
        results.failed.push({ email: row.email, reason: err.message });
      }
    }
    return results;
  },

  async bulkImportFaculty(rows: any[], departmentId: string) {
    const institutionId = requireInstitutionId();
    const results = { success: [] as string[], failed: [] as any[] };
    for (const row of rows) {
      try {
        const password = await bcrypt.hash('Faculty@123', 10);
        await prisma.user.create({
          data: {
            institutionId,
            name: row.name,
            email: row.email,
            password,
            role: Role.FACULTY,
            facultyProfile: {
              create: { institutionId, facultyId: row.facultyId, phone: row.phone, designation: row.designation, specialization: row.specialization, departmentId }
            }
          }
        });
        results.success.push(row.email);
      } catch (err: any) {
        results.failed.push({ email: row.email, reason: err.message });
      }
    }
    return results;
  }
};
