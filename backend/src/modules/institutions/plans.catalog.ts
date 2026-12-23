export type PlanId = 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  priceNprYearly: number;
  priceLabel: string;
  billingLabel: string;
  maxStudents: number;
  maxDepartments: number;
  customDomain: boolean;
  popular?: boolean;
  features: string[];
}

export const PLAN_CATALOG: PlanDefinition[] = [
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

export const getPlanById = (planId: string): PlanDefinition => {
  return PLAN_CATALOG.find((p) => p.id === planId) || PLAN_CATALOG[0];
};
