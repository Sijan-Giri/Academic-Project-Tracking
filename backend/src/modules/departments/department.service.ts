import prisma from '../../config/database';
import { createAuditLog } from '../audit/audit.service';
import { AuditAction } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../shared/errors';

// Departments are soft-deleted (isActive = false), but `name` and `code` are
// still UNIQUE in the database. These helpers make deleted rows not block reuse.
const findConflicts = (name?: string, code?: string, excludeId?: string) => {
  const OR: any[] = [];
  if (name) OR.push({ name: { equals: name, mode: 'insensitive' } });
  if (code) OR.push({ code: { equals: code, mode: 'insensitive' } });
  if (OR.length === 0) return Promise.resolve([]);
  return prisma.department.findMany({
    where: { OR, ...(excludeId ? { id: { not: excludeId } } : {}) },
  });
};

// Rename unique fields of an inactive department so its old name/code can be reused.
const releaseUniqueFields = (id: string) =>
  prisma.department.update({
    where: { id },
    data: { name: `__deleted_${id}`, code: `__del_${id}` },
  });

export const getDepartments = async () => {
  return prisma.department.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
};

export const getDepartmentById = async (id: string) => {
  return prisma.department.findUnique({
    where: { id },
    include: {
      facultyProfiles: { include: { user: true } },
      batches: true,
    },
  });
};

export const createDepartment = async (data: any, userId?: string) => {
  const conflicts = await findConflicts(data.name, data.code);

  const active = conflicts.find((d) => d.isActive);
  if (active) {
    const field = active.name.toLowerCase() === String(data.name).toLowerCase() ? 'name' : 'code';
    throw new ConflictError(`A department with this ${field} already exists`);
  }

  let dept;
  let action: AuditAction = AuditAction.CREATE;

  if (conflicts.length > 0) {
    // Reactivate the previously deleted department instead of failing on the unique constraint.
    const [reuse, ...others] = conflicts;
    for (const other of others) await releaseUniqueFields(other.id);
    dept = await prisma.department.update({
      where: { id: reuse.id },
      data: { ...data, isActive: true },
    });
    action = AuditAction.UPDATE;
  } else {
    dept = await prisma.department.create({ data });
  }

  if (userId) {
    await createAuditLog({
      userId,
      action,
      entityType: 'DEPARTMENT',
      entityId: dept.id,
      newValue: dept,
    });
  }
  return dept;
};

export const updateDepartment = async (id: string, data: any, userId?: string) => {
  const oldDept = await prisma.department.findUnique({ where: { id } });
  if (!oldDept) throw new NotFoundError('Department not found');

  const conflicts = await findConflicts(data.name, data.code, id);
  if (conflicts.some((d) => d.isActive)) {
    throw new ConflictError('Another department with this name or code already exists');
  }
  for (const c of conflicts) await releaseUniqueFields(c.id);

  const newDept = await prisma.department.update({ where: { id }, data });
  if (userId) {
    await createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'DEPARTMENT',
      entityId: newDept.id,
      oldValue: oldDept,
      newValue: newDept,
    });
  }
  return newDept;
};

export const deleteDepartment = async (id: string, userId?: string) => {
  const oldDept = await prisma.department.findUnique({ where: { id } });
  if (!oldDept) throw new NotFoundError('Department not found');
  const newDept = await prisma.department.update({
    where: { id },
    data: { isActive: false },
  });
  if (userId) {
    await createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: 'DEPARTMENT',
      entityId: newDept.id,
      oldValue: oldDept,
      newValue: newDept,
    });
  }
  return newDept;
};

export const getDepartmentFaculty = async (id: string) => {
  return prisma.facultyProfile.findMany({
    where: { departmentId: id },
    include: { user: true },
  });
};

export const getDepartmentBatches = async (id: string) => {
  return prisma.batch.findMany({
    where: { departmentId: id, isActive: true },
    include: { academicYear: true },
  });
};
