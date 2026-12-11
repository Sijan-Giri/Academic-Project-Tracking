import prisma from '../../config/database';
import { ConflictError } from '../../shared/errors';

export const getBatches = async (departmentId?: string) => {
  return prisma.batch.findMany({
    where: {
      isActive: true,
      ...(departmentId ? { departmentId } : {}),
    },
    include: {
      department: true,
      academicYear: true,
    },
    orderBy: { name: 'asc' },
  });
};

export const getBatchById = async (id: string) => {
  return prisma.batch.findUnique({
    where: { id },
    include: {
      department: true,
      academicYear: true,
      semesters: { orderBy: { number: 'asc' } },
    },
  });
};

export const createBatch = async (data: any) => {
  const existing = await prisma.batch.findUnique({
    where: {
      departmentId_academicYearId: {
        departmentId: data.departmentId,
        academicYearId: data.academicYearId,
      },
    },
  });

  if (existing) {
    if (existing.isActive) {
      throw new ConflictError('An active batch for this department and academic year already exists');
    }
    return prisma.batch.update({
      where: { id: existing.id },
      data: { ...data, isActive: true },
    });
  }

  return prisma.batch.create({ data });
};

export const updateBatch = async (id: string, data: any) => {
  return prisma.batch.update({
    where: { id },
    data,
  });
};

export const deleteBatch = async (id: string) => {
  return prisma.batch.update({
    where: { id },
    data: { isActive: false },
  });
};

export const getBatchSemesters = async (id: string) => {
  return prisma.semester.findMany({
    where: { batchId: id },
    orderBy: { number: 'asc' },
  });
};

export const getBatchStudents = async (id: string) => {
  return prisma.studentProfile.findMany({
    where: { batchId: id },
    include: { user: true },
  });
};
