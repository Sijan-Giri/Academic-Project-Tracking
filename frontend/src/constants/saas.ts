import {
  Users,
  Layers,
  Lock,
  FileSpreadsheet,
  MessageSquare,
  Globe,
} from 'lucide-react';
import type {
  OnboardingStepItem,
  PaymentGatewayOption,
  PlanDefinition,
  PlanTier,
  SaasFaqItem,
  SaasFeatureItem,
  SaasStepItem,
} from '@/types';

export const TENANT_STORAGE_KEY = 'apts-institution-slug';

export const RESERVED_SUBDOMAINS = new Set([
  'www',
  'api',
  'app',
  'admin',
  'default',
  'localhost',
  'support',
  'billing',
]);

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

export const PUBLIC_ROUTES: readonly string[] = [
  '/',
  '/login',
  '/register',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/register-institution',
  '/get-started',
];

export const AUTH_BYPASS_API_PATHS: readonly string[] = [
  '/auth/login',
  '/auth/signup',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
  '/institutions/register',
  '/institutions/current',
  '/institutions/plans',
];

export const VALID_PLAN_TIERS: readonly PlanTier[] = ['FREE', 'BASIC', 'PRO', 'ENTERPRISE'];

export const FALLBACK_PLANS: PlanDefinition[] = [
  {
    id: 'FREE',
    name: 'Free Pilot',
    tagline: 'Try APTS with one department for 30 days',
    priceNprYearly: 0,
    priceLabel: 'Rs. 0',
    billingLabel: '30-day free trial',
    maxStudents: 100,
    maxDepartments: 3,
    customDomain: false,
    features: [
      'Up to 100 students & 3 departments',
      'Free <college>.apts.app subdomain',
      'Team formation, abstracts & milestones',
      'Rubric evaluations & DB-locked marks',
      'Real-time chat & notifications',
    ],
  },
  {
    id: 'BASIC',
    name: 'Campus Starter',
    tagline: 'For growing colleges managing annual projects',
    priceNprYearly: 24000,
    priceLabel: 'Rs. 24,000',
    billingLabel: 'per year (Rs. 2,000/mo)',
    maxStudents: 500,
    maxDepartments: 5,
    customDomain: false,
    features: [
      'Up to 500 students & 5 departments',
      'Free <college>.apts.app subdomain',
      'Bulk CSV import for students & faculty',
      'Automated PDF & Excel evaluation reports',
      'Immutable audit logs & email alerts',
    ],
  },
  {
    id: 'PRO',
    name: 'Institution Pro',
    tagline: 'Complete campus portal with your own domain & branding',
    priceNprYearly: 48000,
    priceLabel: 'Rs. 48,000',
    billingLabel: 'per year (Rs. 4,000/mo)',
    maxStudents: 2000,
    maxDepartments: 20,
    customDomain: true,
    popular: true,
    features: [
      'Up to 2,000 students & 20 departments',
      'Custom domain (projects.college.edu.np)',
      'Custom college logo & workspace branding',
      'All review stages, panel schedules & reports',
      'Priority onboarding & exam-season support',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'University Enterprise',
    tagline: 'For multi-campus universities & large institutions',
    priceNprYearly: 96000,
    priceLabel: 'Rs. 96,000',
    billingLabel: 'per year (Rs. 8,000/mo)',
    maxStudents: 25000,
    maxDepartments: 100,
    customDomain: true,
    features: [
      'Up to 25,000 students & 100 departments',
      'Custom domain + custom report templates',
      'Dedicated onboarding & faculty training',
      'Priority SLA support via phone & WhatsApp',
      'Custom ERP / LMS integration support',
    ],
  },
];

export const SAAS_FEATURES: SaasFeatureItem[] = [
  {
    icon: Users,
    title: 'Team Formation & Approvals',
    desc: 'Students form teams, send peer invitations, and get coordinator approval with automatic team-size enforcement.',
  },
  {
    icon: Layers,
    title: 'Auto-Populated Milestones',
    desc: 'Configure review stages once per semester — milestones and versioned file uploads populate for every project automatically.',
  },
  {
    icon: Lock,
    title: 'Rubric Marks & DB-Level Lock',
    desc: 'Panel evaluators score against stage rubrics and coordinators lock final marks at the database trigger level.',
  },
  {
    icon: FileSpreadsheet,
    title: 'One-Click PDF & Excel Reports',
    desc: 'Export department summaries, project status, overdue defaulters, evaluation sheets, and audit logs instantly.',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Chat & Alerts',
    desc: 'Built-in Socket.IO messaging between teams, guides, and coordinators with instant deadline and evaluation notifications.',
  },
  {
    icon: Globe,
    title: 'Dedicated Subdomain & Domain',
    desc: 'Every college gets an isolated workspace at college.apts.app or connects its own custom .edu.np domain.',
  },
];

export const SAAS_HOW_IT_WORKS: SaasStepItem[] = [
  {
    step: '01',
    title: 'Register Your College',
    desc: 'Pick your subdomain (college.apts.app), choose a plan, and create your college admin account in under 2 minutes.',
  },
  {
    step: '02',
    title: 'Set Up Departments & CSV Import',
    desc: 'Add departments, batches, semesters, and bulk-import all students and faculty from CSV spreadsheets.',
  },
  {
    step: '03',
    title: 'Track Reviews & Export Marks',
    desc: 'Approve teams & abstracts, assign guides, schedule panels, lock final marks, and download PDF/Excel sheets.',
  },
];

export const SAAS_FAQS: SaasFaqItem[] = [
  {
    q: 'Is each college’s student and evaluation data completely isolated?',
    a: 'Yes. Every institution gets its own tenant-isolated workspace, scoped authentication, separate Socket.IO channels, and independent departments, batches, and grading rules.',
  },
  {
    q: 'How can colleges in Nepal pay for yearly plans?',
    a: 'You can pay directly from Admin → Billing & Plan using Khalti, eSewa, Fonepay Dynamic QR, or standard Bank Transfer with instant invoice records.',
  },
  {
    q: 'Can we start free before committing to an annual subscription?',
    a: 'Yes. Every new college starts with a 30-day Free Pilot supporting up to 100 students and 3 departments — no credit card or advance payment required.',
  },
  {
    q: 'Can we use our own college domain like projects.college.edu.np?',
    a: 'Yes. Institution Pro and University Enterprise plans include custom domain binding and custom college logo branding.',
  },
];

export const ONBOARDING_STEPS: OnboardingStepItem[] = [
  { id: 1, title: 'College Identity', subtitle: 'Name & workspace URL' },
  { id: 2, title: 'Choose Plan', subtitle: 'Free trial or yearly NPR' },
  { id: 3, title: 'Admin Account', subtitle: 'Create workspace owner' },
];

export const PAYMENT_GATEWAYS: PaymentGatewayOption[] = [
  { id: 'KHALTI', label: 'Khalti', hint: 'Instant Nepal digital wallet payment' },
  { id: 'ESEWA', label: 'eSewa', hint: 'Pay directly via eSewa merchant ID' },
  { id: 'FONEPAY', label: 'Fonepay Dynamic QR', hint: 'Scan & pay from any Nepali bank app' },
  { id: 'BANK_TRANSFER', label: 'Bank Transfer / ConnectIPS', hint: 'Enter bank voucher or ConnectIPS reference' },
];

export const INSTITUTION_STATUS_BADGE_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-success-subtle text-success border-success',
  TRIAL: 'bg-brand-subtle text-brand border-brand',
  SUSPENDED: 'bg-danger-subtle text-danger border-danger',
  CANCELLED: 'bg-secondary text-muted-foreground border-border',
};

export const SAMPLE_CSV_TEMPLATES: Record<'students' | 'faculty', { filename: string; content: string }> = {
  students: {
    filename: 'apts-sample-students.csv',
    content:
      'name,email,studentId\nAarav Sharma,aarav@college.edu.np,CS2026001\nPriya Thapa,priya@college.edu.np,CS2026002\n',
  },
  faculty: {
    filename: 'apts-sample-faculty.csv',
    content:
      'name,email,facultyId,designation,specialization\nDr. Ramesh Adhikari,ramesh@college.edu.np,FAC101,Associate Professor,AI & ML\n',
  },
};
