import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  GraduationCap,
  Building2,
  Globe,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { Button, Input, Label } from '@/components';
import { ROUTES } from '@/constants';
import { usePlans, useRegisterInstitution } from '@/hooks';
import type { PlanDefinition, PlanTier } from '@/types';

const RESERVED_SLUGS = new Set(['www', 'api', 'app', 'admin', 'default', 'localhost', 'support', 'billing']);
const DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

const wizardSchema = z.object({
  institutionName: z.string().trim().min(2, 'Institution name must be at least 2 characters'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Subdomain must be at least 2 characters')
    .max(40, 'Subdomain must be at most 40 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only')
    .refine((val) => !RESERVED_SLUGS.has(val), 'This subdomain is reserved'),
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

type WizardForm = z.infer<typeof wizardSchema>;

const FALLBACK_PLANS: PlanDefinition[] = [
  { id: 'FREE', name: 'Free Pilot', tagline: '30-day free trial', priceNprYearly: 0, priceLabel: 'Rs. 0', billingLabel: '30 days free', maxStudents: 100, maxDepartments: 3, customDomain: false, features: ['100 students & 3 departments', 'Free .apts.app subdomain', 'All core tracking features'] },
  { id: 'BASIC', name: 'Campus Starter', tagline: 'For growing colleges', priceNprYearly: 24000, priceLabel: 'Rs. 24,000', billingLabel: 'per year', maxStudents: 500, maxDepartments: 5, customDomain: false, features: ['500 students & 5 departments', 'CSV import & PDF/Excel reports', 'Audit logs & email alerts'] },
  { id: 'PRO', name: 'Institution Pro', tagline: 'Custom domain & branding', priceNprYearly: 48000, priceLabel: 'Rs. 48,000', billingLabel: 'per year', maxStudents: 2000, maxDepartments: 20, customDomain: true, popular: true, features: ['2,000 students & 20 departments', 'Custom .edu.np domain', 'Custom college logo & branding'] },
  { id: 'ENTERPRISE', name: 'University Enterprise', tagline: 'Multi-campus scale', priceNprYearly: 96000, priceLabel: 'Rs. 96,000', billingLabel: 'per year', maxStudents: 25000, maxDepartments: 100, customDomain: true, features: ['25,000 students & 100 departments', 'Dedicated onboarding & SLA', 'Custom report templates'] },
];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);

const STEPS = [
  { id: 1, title: 'College Identity', subtitle: 'Name & workspace URL' },
  { id: 2, title: 'Choose Plan', subtitle: 'Free trial or yearly NPR' },
  { id: 3, title: 'Admin Account', subtitle: 'Create workspace owner' },
];

export default function OnboardingWizardPage() {
  const [searchParams] = useSearchParams();
  const initialPlanParam = (searchParams.get('plan') || 'FREE').toUpperCase();
  const initialPlan: PlanTier = ['FREE', 'BASIC', 'PRO', 'ENTERPRISE'].includes(initialPlanParam)
    ? (initialPlanParam as PlanTier)
    : 'FREE';

  const [step, setStep] = useState(1);
  const [slugTouched, setSlugTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { plans: fetchedPlans } = usePlans();
  const plans = fetchedPlans.length > 0 ? fetchedPlans : FALLBACK_PLANS;
  const { registerInstitution, isPending } = useRegisterInstitution();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<WizardForm>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      institutionName: '',
      slug: '',
      customDomain: '',
      contactEmail: '',
      plan: initialPlan,
      adminName: '',
      adminEmail: '',
      password: '',
    },
  });

  const watchedPlan = watch('plan');
  const watchedSlug = watch('slug');
  const watchedInstName = watch('institutionName');
  const selectedPlanObj = plans.find((p) => p.id === watchedPlan) || plans[0];

  const institutionNameField = register('institutionName', {
    onChange: (e) => {
      if (!slugTouched) {
        setValue('slug', slugify(e.target.value), { shouldValidate: false });
      }
    },
  });

  const slugField = register('slug', {
    onChange: (e) => {
      setSlugTouched(true);
      setValue('slug', slugify(e.target.value), { shouldValidate: false });
    },
  });

  const handleNext = async () => {
    if (step === 1) {
      const ok = await trigger(['institutionName', 'slug', 'customDomain', 'contactEmail']);
      if (ok) setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col">
      {/* Crisp Light Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">APTS</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500 hidden sm:inline">Already registered?</span>
            <Link to={ROUTES.LOGIN}>
              <Button variant="outline" size="sm" className="border-slate-300 text-slate-700 bg-white hover:bg-slate-50">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        {/* Stepper */}
        <div className="mb-8">
          <div className="grid grid-cols-3 gap-3">
            {STEPS.map((s) => {
              const isDone = step > s.id;
              const isCurrent = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id < step) setStep(s.id);
                  }}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                    isCurrent
                      ? 'bg-white border-indigo-600 shadow-sm'
                      : isDone
                      ? 'bg-indigo-50/60 border-indigo-200 cursor-pointer'
                      : 'bg-white/60 border-slate-200 opacity-70 cursor-default'
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isDone
                        ? 'bg-indigo-600 text-white'
                        : isCurrent
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : s.id}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{s.title}</p>
                    <p className="text-[11px] text-slate-500 truncate hidden sm:block">{s.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <form onSubmit={handleSubmit((d) => registerInstitution(d))} className="space-y-6">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900">Set up your college workspace</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Every college gets an isolated database workspace and dedicated subdomain.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wiz-inst-name" className="text-slate-700 font-semibold">College / University Name</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="wiz-inst-name"
                      {...institutionNameField}
                      placeholder="e.g. Pulchowk Engineering Campus"
                      className="pl-10 bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                  {errors.institutionName && <p className="text-rose-600 text-xs">{errors.institutionName.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wiz-slug" className="text-slate-700 font-semibold">Workspace Subdomain</Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="wiz-slug"
                      {...slugField}
                      placeholder="pulchowk"
                      className="pl-10 pr-24 bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                      .apts.app
                    </span>
                  </div>
                  {watchedSlug && !errors.slug && (
                    <p className="text-xs text-indigo-600 font-medium">
                      Your workspace URL: https://{watchedSlug}.apts.app
                    </p>
                  )}
                  {errors.slug && <p className="text-rose-600 text-xs">{errors.slug.message}</p>}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="wiz-contact" className="text-slate-700 font-semibold">
                      Official Contact Email <span className="text-slate-400 font-normal">(Optional)</span>
                    </Label>
                    <Input
                      id="wiz-contact"
                      type="email"
                      {...register('contactEmail')}
                      placeholder="info@college.edu.np"
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                    {errors.contactEmail && <p className="text-rose-600 text-xs">{errors.contactEmail.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wiz-domain" className="text-slate-700 font-semibold">
                      Custom Domain <span className="text-slate-400 font-normal">(Pro / Enterprise)</span>
                    </Label>
                    <Input
                      id="wiz-domain"
                      {...register('customDomain')}
                      placeholder="projects.college.edu.np"
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                    {errors.customDomain && <p className="text-rose-600 text-xs">{errors.customDomain.message}</p>}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900">Select your plan</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Every workspace starts with a 30-day free trial. You can activate paid plans anytime via Khalti, eSewa, or Fonepay QR in Billing.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {plans.map((p) => {
                    const selected = watchedPlan === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setValue('plan', p.id)}
                        className={`relative rounded-xl p-5 text-left border-2 transition-all ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        {p.popular && (
                          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                            POPULAR
                          </span>
                        )}
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'}`}>
                            {selected && <Check className="w-3 h-3" />}
                          </span>
                          <span className="font-bold text-slate-900">{p.name}</span>
                        </div>
                        <p className="text-xs text-slate-500 mb-3">{p.tagline}</p>
                        <div className="text-xl font-extrabold text-slate-900">
                          {p.priceLabel} <span className="text-xs font-medium text-slate-500">{p.billingLabel}</span>
                        </div>
                        <ul className="mt-3 space-y-1.5">
                          {p.features.slice(0, 3).map((f) => (
                            <li key={f} className="flex items-center gap-1.5 text-xs text-slate-600">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900">Create Administrator Account</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    This account will manage departments, batches, users, and billing for your college.
                  </p>
                </div>

                {/* Summary Box */}
                <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{watchedInstName || 'Your College'}</p>
                      <p className="text-xs text-indigo-700 font-medium">{watchedSlug || 'subdomain'}.apts.app</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900">{selectedPlanObj.name}</p>
                    <p className="text-[11px] text-slate-600">30-day free pilot · {selectedPlanObj.priceLabel}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wiz-admin-name" className="text-slate-700 font-semibold">Administrator Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="wiz-admin-name"
                      {...register('adminName')}
                      placeholder="Dr. Sijan Giri"
                      className="pl-10 bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                  {errors.adminName && <p className="text-rose-600 text-xs">{errors.adminName.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wiz-admin-email" className="text-slate-700 font-semibold">Administrator Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="wiz-admin-email"
                      type="email"
                      {...register('adminEmail')}
                      placeholder="admin@college.edu.np"
                      className="pl-10 bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                  {errors.adminEmail && <p className="text-rose-600 text-xs">{errors.adminEmail.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wiz-password" className="text-slate-700 font-semibold">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="wiz-password"
                      type={showPassword ? 'text' : 'password'}
                      {...register('password')}
                      placeholder="At least 6 characters"
                      className="pl-10 pr-10 bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-500 hover:text-slate-900"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {errors.password && <p className="text-rose-600 text-xs">{errors.password.message}</p>}
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep((s) => s - 1)}
                  className="border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
                </Button>
              ) : (
                <Link to="/">
                  <Button type="button" variant="ghost" className="text-slate-600 hover:text-slate-900 hover:bg-slate-100">
                    <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Home
                  </Button>
                </Link>
              )}

              {step < 3 ? (
                <Button type="button" onClick={handleNext} className="btn-primary">
                  Continue <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  className="btn-primary px-6"
                  isLoading={isPending}
                  loadingText="Launching Workspace..."
                >
                  Launch College Workspace
                </Button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
