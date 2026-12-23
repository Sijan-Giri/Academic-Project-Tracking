import { z } from 'zod';
import { Role } from '@prisma/client';

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z
    .string()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine((val) => val === undefined || val.length >= 6, 'Password must be at least 6 characters'),
  role: z.nativeEnum(Role),
  phone: optionalString,
  departmentId: optionalString,
  batchId: optionalString,
  semesterId: optionalString,
  studentId: optionalString,
  facultyId: optionalString,
  designation: optionalString,
  specialization: optionalString,
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: optionalString,
  designation: optionalString,
  specialization: optionalString,
});
