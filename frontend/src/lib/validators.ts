import { z } from 'zod';
import { DOMAIN_REGEX, RESERVED_SUBDOMAINS, SLUG_REGEX } from '@/constants/saas';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const forgotPasswordFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const resetPasswordFormSchema = z
  .object({
    newPassword: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const facultySignupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['FACULTY']).default('FACULTY'),
  facultyId: z.string().optional(),
  phone: z.string().optional(),
  departmentId: z.string().optional(),
  designation: z.string().optional(),
});

export const onboardingWizardSchema = z.object({
  institutionName: z.string().trim().min(2, 'Institution name must be at least 2 characters'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Subdomain must be at least 2 characters')
    .max(40, 'Subdomain must be at most 40 characters')
    .regex(SLUG_REGEX, 'Use lowercase letters, numbers, and hyphens only')
    .refine((val) => !RESERVED_SUBDOMAINS.has(val), 'This subdomain is reserved'),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .refine((val) => val === '' || DOMAIN_REGEX.test(val), 'Enter a valid domain like projects.college.edu.np')
    .optional(),
  contactEmail: z.string().trim().email('Invalid contact email').optional().or(z.literal('')),
  plan: z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE']).default('FREE'),
  adminName: z.string().trim().min(2, 'Admin name must be at least 2 characters'),
  adminEmail: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const changePasswordSchema = z.object({
  oldPassword: z.string(),
  newPassword: z.string().min(8),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const profileFormSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  phone: z.string().optional(),
  designation: z.string().optional(),
  specialization: z.string().optional(),
});

export const profilePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const projectSchema = z.object({
  title: z.string().min(5),
  abstract: z.string().min(50),
  domain: z.string().min(1),
  keywords: z.array(z.string()).min(1),
});

export const createProjectInfoSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  domain: z.string().min(1, 'Please select a domain'),
  abstract: z.string().min(50, 'Abstract must be at least 50 characters'),
  githubUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
});

export const teamSchema = z.object({
  name: z.string().min(3),
});

export const milestoneSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  deadline: z.string(),
  requiredDocuments: z.array(z.string()),
  order: z.number(),
});

export const reviewStageSchema = z.object({
  name: z.string(),
  type: z.enum(['ABSTRACT_REVIEW', 'REVIEW_1', 'REVIEW_2', 'REVIEW_3', 'PRE_SUBMISSION', 'FINAL_SUBMISSION']),
  description: z.string().optional(),
  order: z.number(),
  deadline: z.string().optional(),
});

export const reviewStageFormSchema = z.object({
  templateId: z.string().optional().or(z.literal('')),
  semesterId: z.string().min(1, 'Semester required'),
  departmentId: z.string().min(1, 'Department required'),
  name: z.string().min(2, 'Stage name is required'),
  type: z.string().min(1, 'Stage type is required'),
  order: z.coerce.number().int().min(1),
  deadline: z.string().optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

export const evaluationCriteriaSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  maxMarks: z.number().min(1),
});

export const evaluationCriteriaFormSchema = z.object({
  name: z.string().min(2, 'Name required'),
  description: z.string().optional(),
  maxMarks: z.coerce.number().positive('Max marks must be positive'),
  order: z.coerce.number().int().min(1),
});

export const evaluationSubmitSchema = z.object({
  scores: z.array(z.object({
    criteriaId: z.string(),
    marks: z.number(),
    remarks: z.string().optional(),
  })),
  feedback: z.string().optional(),
});

export const announcementSchema = z.object({
  title: z.string(),
  content: z.string(),
  departmentIds: z.array(z.string()).optional(),
  batchIds: z.array(z.string()).optional(),
  semesterIds: z.array(z.string()).optional(),
});

export const coordinatorAnnouncementSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
  departmentIds: z.array(z.string()).default([]),
  batchIds: z.array(z.string()).default([]),
  semesterIds: z.array(z.string()).default([]),
});

export const userCreateSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  role: z.enum(['ADMIN', 'COORDINATOR', 'FACULTY', 'PANEL', 'STUDENT']),
  departmentId: z.string().optional(),
  batchId: z.string().optional(),
  studentId: z.string().optional(),
  facultyId: z.string().optional(),
  phone: z.string().optional(),
});

export const adminUserFormSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().optional().refine((v) => !v || v.length >= 6, 'Password must be at least 6 characters'),
  role: z.enum(['ADMIN', 'COORDINATOR', 'FACULTY', 'PANEL', 'STUDENT']),
  studentId: z.string().optional(),
  batchId: z.string().optional(),
  semesterId: z.string().optional(),
  facultyId: z.string().optional(),
  departmentId: z.string().optional(),
  designation: z.string().optional(),
  specialization: z.string().optional(),
});

export const scheduleSchema = z.object({
  reviewStageId: z.string(),
  projectId: z.string(),
  scheduledAt: z.string(),
  venue: z.string().optional(),
  mode: z.enum(['ONLINE', 'OFFLINE']),
  notes: z.string().optional(),
});

export const reviewScheduleFormSchema = z.object({
  reviewStageId: z.string().min(1, 'Review stage required'),
  projectId: z.string().min(1, 'Project required'),
  scheduledAt: z.string().min(1, 'Date/time required'),
  venue: z.string().optional(),
  mode: z.enum(['ONLINE', 'OFFLINE']),
  notes: z.string().optional(),
  panelMemberIds: z.array(z.string()).default([]),
});

export const academicYearFormSchema = z
  .object({
    startYear: z.coerce.number().int().min(2000).max(2100),
    endYear: z.coerce.number().int().min(2000).max(2100),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.endYear > data.startYear, {
    message: 'End year must be after start year',
    path: ['endYear'],
  });

export const batchFormSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  departmentId: z.string().min(1, 'Department is required'),
  academicYearId: z.string().min(1, 'Academic Year is required'),
});

export const departmentFormSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  code: z.string().max(5, 'Max 5 characters').min(2, 'Code is required').toUpperCase(),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const reviewTemplateFormSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  type: z.enum(['ABSTRACT_REVIEW', 'REVIEW_1', 'REVIEW_2', 'REVIEW_3', 'PRE_SUBMISSION', 'FINAL_SUBMISSION']),
  description: z.string().optional(),
  order: z.coerce.number().min(1),
  isDefault: z.boolean().default(false),
  departmentId: z.string().optional().nullable(),
});

export const semesterFormSchema = z
  .object({
    batchId: z.string().min(1, 'Batch is required'),
    number: z.coerce.number().int().min(1, 'Min 1').max(8, 'Max 8'),
    name: z.string().min(2, 'Name is required'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export const settingsFormSchema = z.object({
  max_team_size: z.coerce.number().min(1).max(10),
  min_team_size: z.coerce.number().min(1).max(10),
  abstract_max_words: z.coerce.number().min(100),
  plagiarism_threshold: z.coerce.number().min(0).max(100),
});
