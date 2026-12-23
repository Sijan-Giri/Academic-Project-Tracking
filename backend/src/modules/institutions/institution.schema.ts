import { z } from 'zod';

const RESERVED_SLUGS = new Set(['www', 'api', 'app', 'admin', 'default', 'localhost', 'support', 'billing']);
const DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

const optionalDomain = z
  .string()
  .trim()
  .toLowerCase()
  .refine((val) => val === '' || DOMAIN_REGEX.test(val), 'Enter a valid domain like projects.college.edu.np')
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const registerInstitutionSchema = z.object({
  institutionName: z.string().trim().min(2, 'Institution name must be at least 2 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Subdomain must be at least 2 characters')
    .max(40, 'Subdomain must be at most 40 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only')
    .refine((val) => !RESERVED_SLUGS.has(val), 'This subdomain is reserved'),
  plan: z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE']).optional().default('FREE'),
  customDomain: optionalDomain,
  adminName: z.string().trim().min(2, 'Admin name must be at least 2 characters'),
  adminEmail: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  contactEmail: z.string().trim().email('Invalid contact email').optional().or(z.literal('')),
});

export const updateBrandingSchema = z.object({
  name: z.string().trim().min(2, 'Institution name must be at least 2 characters').max(120).optional(),
  logoUrl: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https?:\/\/.+/i.test(val), 'Enter a valid http(s) logo URL')
    .optional()
    .transform((val) => (val === '' ? null : val)),
  contactEmail: z
    .string()
    .trim()
    .email('Invalid contact email')
    .optional()
    .or(z.literal(''))
    .transform((val) => (val === '' ? null : val)),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .refine((val) => val === '' || DOMAIN_REGEX.test(val), 'Enter a valid domain like projects.college.edu.np')
    .optional()
    .transform((val) => (val === '' ? null : val)),
});

export const subscribePlanSchema = z.object({
  plan: z.enum(['BASIC', 'PRO', 'ENTERPRISE']),
  gateway: z.enum(['KHALTI', 'ESEWA', 'FONEPAY', 'BANK_TRANSFER', 'MANUAL']),
  referenceId: z.string().trim().min(3, 'Enter a valid transaction / reference ID').max(120).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const initiateKhaltiSchema = z.object({
  plan: z.enum(['BASIC', 'PRO', 'ENTERPRISE']),
  returnUrl: z.string().url().optional(),
});

export const verifyKhaltiSchema = z.object({
  pidx: z.string().trim().min(4, 'Invalid Khalti pidx'),
});

export type RegisterInstitutionInput = z.infer<typeof registerInstitutionSchema>;
export type UpdateBrandingInput = z.infer<typeof updateBrandingSchema>;
export type SubscribePlanInput = z.infer<typeof subscribePlanSchema>;
export type InitiateKhaltiInput = z.infer<typeof initiateKhaltiSchema>;
export type VerifyKhaltiInput = z.infer<typeof verifyKhaltiSchema>;
