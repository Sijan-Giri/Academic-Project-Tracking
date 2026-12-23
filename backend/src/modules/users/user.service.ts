import { Role, AuditAction } from '@prisma/client';
import prisma, { basePrisma } from '../../config/database';
import { hashPassword, exclude } from '../../shared/utils';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors';
import { requireInstitutionId } from '../../lib/tenant-context';
import { createAuditLog } from '../audit/audit.service';
import { sendEmail } from '../../config/mailer';
import { env } from '../../config/env';

export const getUsers = async (filters: { role?: Role; departmentId?: string; batchId?: string; search?: string; page?: number; limit?: number }) => {
  const { page = 1, limit = 20, role, departmentId, batchId, search } = filters;
  const skip = (page - 1) * limit;
  const where: any = {};
  if (role) where.role = role;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (departmentId) {
    where.OR = [
      { studentProfile: { batch: { departmentId } } },
      { facultyProfile: { departmentId } },
    ];
  }
  if (batchId) {
    where.studentProfile = { batchId };
  }
  
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where, skip, take: limit,
      include: {
        studentProfile: { include: { batch: true } },
        facultyProfile: { include: { department: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);
  
  return {
    items: items.map(user => exclude(user, ['password'])),
    total, page, limit, totalPages: Math.ceil(total / limit),
  };
};

export const getUserById = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      studentProfile: { include: { batch: true } },
      facultyProfile: { include: { department: true } },
    },
  });
  if (user) return exclude(user, ['password']);
  return null;
};

export const createUser = async (data: any) => {
  const email = String(data.email).trim().toLowerCase();
  const existingUser = await basePrisma.user.findUnique({ where: { email } });
  if (existingUser) throw new ConflictError('User with this email already exists');

  const institutionId = requireInstitutionId();

  // Enforce institution student capacity limit
  if (data.role === Role.STUDENT) {
    const [institution, activeStudents] = await Promise.all([
      basePrisma.institution.findUnique({ where: { id: institutionId }, select: { maxStudents: true, plan: true } }),
      prisma.user.count({ where: { role: Role.STUDENT, isActive: true } }),
    ]);
    if (institution && activeStudents >= institution.maxStudents) {
      throw new ForbiddenError(
        `Student limit reached (${institution.maxStudents}) for your ${institution.plan} plan. Upgrade in Billing & Plan to add more students.`
      );
    }
  }

  const rawPassword = data.password || 'Password@123';
  const hashedPassword = await hashPassword(rawPassword);
  const isFacultyRole =
    data.role === Role.FACULTY || data.role === Role.COORDINATOR || data.role === Role.PANEL;

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        institutionId,
        name: data.name,
        email,
        password: hashedPassword,
        role: data.role,
      },
    });

    if (data.role === Role.STUDENT && data.batchId) {
      await tx.studentProfile.create({
        data: {
          institutionId,
          userId: user.id,
          studentId: data.studentId || `STU${Date.now().toString().slice(-6)}`,
          batchId: data.batchId,
          phone: data.phone,
        },
      });
    } else if (isFacultyRole && data.departmentId) {
      await tx.facultyProfile.create({
        data: {
          institutionId,
          userId: user.id,
          facultyId: data.facultyId || `FAC${Date.now().toString().slice(-6)}`,
          departmentId: data.departmentId,
          designation: data.designation || 'Faculty',
          specialization: data.specialization || '',
          phone: data.phone,
        },
      });
    }
    return exclude(user, ['password']);
  });

  const loginUrl = `${env.FRONTEND_URL.replace(/\/+$/, '')}/login`;
  sendEmail(
    email,
    'Welcome to APTS — Your Account Is Ready',
    `<h3>Hello ${data.name},</h3>
     <p>An administrator has created your APTS account (<strong>${data.role}</strong>).</p>
     <p><strong>Email:</strong> ${email}<br/><strong>Temporary Password:</strong> ${rawPassword}</p>
     <p><a href="${loginUrl}">Sign in here</a> and change your password from your profile settings.</p>`
  ).catch(() => {});

  return created;
};

export const updateUser = async (id: string, data: any) => {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
      },
    });

    if (user.role === Role.STUDENT) {
      const studentProf = await tx.studentProfile.findUnique({ where: { userId: id } });
      if (studentProf && data.phone !== undefined) {
        await tx.studentProfile.update({
          where: { userId: id },
          data: { phone: data.phone },
        });
      }
    } else if (user.role === Role.FACULTY || user.role === Role.COORDINATOR || user.role === Role.PANEL) {
      const facultyProf = await tx.facultyProfile.findUnique({ where: { userId: id } });
      if (facultyProf) {
        await tx.facultyProfile.update({
          where: { userId: id },
          data: {
            ...(data.phone !== undefined ? { phone: data.phone } : {}),
            ...(data.designation ? { designation: data.designation } : {}),
            ...(data.specialization ? { specialization: data.specialization } : {}),
          },
        });
      }
    }

    const updatedUser = await tx.user.findUnique({
      where: { id },
      include: {
        studentProfile: { include: { batch: { include: { department: true } } } },
        facultyProfile: { include: { department: true } },
      },
    });

    return exclude(updatedUser!, ['password']);
  });
};

export const deleteUser = async (id: string, actorUserId?: string) => {
  if (actorUserId && id === actorUserId) {
    throw new ForbiddenError('You cannot remove your own account');
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: { studentProfile: true, facultyProfile: true },
  });
  if (!user) throw new NotFoundError('User not found');

  await prisma.$transaction(async (tx) => {
    await tx.notification.deleteMany({ where: { userId: id } });
    await tx.conversationParticipant.deleteMany({ where: { userId: id } });
    await tx.message.deleteMany({ where: { senderId: id } });
    await tx.announcement.deleteMany({ where: { createdById: id } });
    await tx.auditLog.updateMany({ where: { userId: id }, data: { userId: null } });
    await tx.team.updateMany({ where: { approvedById: id }, data: { approvedById: null } });
    await tx.evaluation.updateMany({ where: { lockedById: id }, data: { lockedById: null } });
    await tx.guideAssignment.deleteMany({ where: { assignedById: id } });
    await tx.file.deleteMany({ where: { uploadedById: id } });
    await tx.submission.deleteMany({ where: { submittedById: id } });

    if (user.studentProfile) {
      const spId = user.studentProfile.id;
      await tx.teamInvitation.deleteMany({
        where: { OR: [{ studentProfileId: spId }, { invitedById: spId }] },
      });
      await tx.teamMember.deleteMany({ where: { studentProfileId: spId } });
      await tx.studentProfile.delete({ where: { id: spId } });
    }

    if (user.facultyProfile) {
      const fpId = user.facultyProfile.id;
      await tx.panelAssignment.deleteMany({ where: { facultyProfileId: fpId } });
      await tx.guideAssignment.deleteMany({ where: { facultyProfileId: fpId } });
      const evals = await tx.evaluation.findMany({
        where: { evaluatorId: fpId },
        select: { id: true },
      });
      if (evals.length > 0) {
        const evalIds = evals.map((e) => e.id);
        await tx.evaluationScore.deleteMany({ where: { evaluationId: { in: evalIds } } });
        await tx.evaluation.deleteMany({ where: { id: { in: evalIds } } });
      }
      await tx.facultyProfile.delete({ where: { id: fpId } });
    }

    await tx.user.delete({ where: { id } });
  });

  if (actorUserId) {
    await createAuditLog({
      userId: actorUserId,
      action: AuditAction.DELETE,
      entityType: 'USER',
      entityId: id,
      oldValue: { name: user.name, email: user.email, role: user.role },
    });
  }

  return exclude(user, ['password']);
};

export const activateUser = async (id: string) => {
  const user = await prisma.user.update({
    where: { id },
    data: { isActive: true },
  });
  return exclude(user, ['password']);
};

export const deactivateUser = async (id: string) => {
  const user = await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });
  return exclude(user, ['password']);
};

export const getUserActivity = async (id: string) => {
  return prisma.auditLog.findMany({
    where: { userId: id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
};

export const bulkImportStudents = async (rows: any[], _departmentId: string, batchId: string) => {
  const institutionId = requireInstitutionId();
  const [institution, currentActive] = await Promise.all([
    basePrisma.institution.findUnique({ where: { id: institutionId }, select: { maxStudents: true, plan: true } }),
    prisma.user.count({ where: { role: Role.STUDENT, isActive: true } }),
  ]);
  const maxStudents = institution?.maxStudents ?? 100;

  const errors: string[] = [];
  let count = 0;
  const hashedPassword = await hashPassword('Password@123');

  for (const row of rows) {
    if (currentActive + count >= maxStudents) {
      errors.push(`Skipped ${row.email}: Student plan limit (${maxStudents}) reached for ${institution?.plan || 'current'} plan`);
      continue;
    }
    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            institutionId,
            name: row.name,
            email: row.email,
            password: hashedPassword,
            role: Role.STUDENT,
          },
        });
        await tx.studentProfile.create({
          data: {
            institutionId,
            userId: user.id,
            studentId: row.studentId,
            batchId,
          },
        });
      });
      count++;
    } catch (e: any) {
      errors.push(`Failed for ${row.email}: ${e.message}`);
    }
  }
  return { successCount: count, errors };
};

export const bulkImportFaculty = async (rows: any[], departmentId: string) => {
  const institutionId = requireInstitutionId();
  const errors: string[] = [];
  let count = 0;
  const hashedPassword = await hashPassword('Password@123');

  for (const row of rows) {
    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            institutionId,
            name: row.name,
            email: row.email,
            password: hashedPassword,
            role: Role.FACULTY,
          },
        });
        await tx.facultyProfile.create({
          data: {
            institutionId,
            userId: user.id,
            facultyId: row.facultyId,
            departmentId,
            designation: row.designation || 'Faculty',
            specialization: row.specialization || '',
          },
        });
      });
      count++;
    } catch (e: any) {
      errors.push(`Failed for ${row.email}: ${e.message}`);
    }
  }
  return { successCount: count, errors };
};
