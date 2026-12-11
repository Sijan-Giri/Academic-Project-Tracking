import { z } from 'zod';

const semesterBaseSchema = z.object({
  batchId: z.string().uuid(),
  number: z.coerce.number().int().min(1).max(8),
  name: z.string().min(2),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isActive: z.boolean().optional().default(true),
});

export const createSemesterSchema = semesterBaseSchema.refine(
  (data) => data.endDate > data.startDate,
  { message: 'End date must be after start date', path: ['endDate'] }
);

export const updateSemesterSchema = semesterBaseSchema.partial();
