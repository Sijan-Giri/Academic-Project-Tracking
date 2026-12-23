import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { Building2, Globe, User, Mail, Lock, Eye, EyeOff, Sparkles } from 'lucide-react';
import { z } from 'zod';

import { useRegisterInstitution } from '@/hooks';
import { Button, Input, Label } from '@/components';
import { ROUTES } from '@/constants';

const RESERVED_SLUGS = new Set(['www', 'api', 'app', 'admin', 'default', 'localhost', 'support', 'billing']);

const institutionSignupSchema = z.object({
  institutionName: z.string().trim().min(2, 'Institution name must be at least 2 characters'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Subdomain must be at least 2 characters')
    .max(40, 'Subdomain must be at most 40 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only')
    .refine((val) => !RESERVED_SLUGS.has(val), 'This subdomain is reserved'),
  adminName: z.string().trim().min(2, 'Admin name must be at least 2 characters'),
  adminEmail: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type InstitutionSignupForm = z.infer<typeof institutionSignupSchema>;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);

export default function RegisterInstitutionPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const { registerInstitution, isPending } = useRegisterInstitution();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InstitutionSignupForm>({
    resolver: zodResolver(institutionSignupSchema),
    defaultValues: {
      institutionName: '',
      slug: '',
      adminName: '',
      adminEmail: '',
      password: '',
    },
  });

  const slugValue = watch('slug');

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

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white mb-2">Register Your College</h2>
        <p className="text-dark-muted">Launch an isolated APTS workspace for your institution</p>
      </div>

      <div className="flex items-start gap-3 p-3.5 mb-6 rounded-xl bg-brand-subtle border border-brand text-brand">
        <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-brand" />
        <p className="text-xs leading-relaxed">
          Includes a <span className="font-semibold">30-day free pilot</span> (up to 100 students) with full access to departments, teams, reviews, and reports.
        </p>
      </div>

      <form onSubmit={handleSubmit((d) => registerInstitution(d))} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="inst-name" className="label-dark">College / University Name</Label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
            <Input
              id="inst-name"
              {...institutionNameField}
              placeholder="Tribhuvan Engineering College"
              className="pl-10 input-dark focus-visible:ring-brand"
            />
          </div>
          {errors.institutionName && <p className="text-danger text-xs">{errors.institutionName.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="inst-slug" className="label-dark">Workspace Subdomain</Label>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
            <Input
              id="inst-slug"
              {...slugField}
              placeholder="tu-engineering"
              className="pl-10 pr-24 input-dark focus-visible:ring-brand"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-dark-muted pointer-events-none">
              .apts.app
            </span>
          </div>
          {slugValue && !errors.slug && (
            <p className="text-[11px] text-dark-muted">
              Workspace URL: <span className="text-indigo-300 font-medium">{slugValue}.apts.app</span>
            </p>
          )}
          {errors.slug && <p className="text-danger text-xs">{errors.slug.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admin-name" className="label-dark">Administrator Full Name</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
            <Input
              id="admin-name"
              {...register('adminName')}
              placeholder="Dr. Sijan Giri"
              className="pl-10 input-dark focus-visible:ring-brand"
            />
          </div>
          {errors.adminName && <p className="text-danger text-xs">{errors.adminName.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admin-email" className="label-dark">Administrator Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
            <Input
              id="admin-email"
              {...register('adminEmail')}
              type="email"
              placeholder="admin@college.edu.np"
              className="pl-10 input-dark focus-visible:ring-brand"
            />
          </div>
          {errors.adminEmail && <p className="text-danger text-xs">{errors.adminEmail.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admin-password" className="label-dark">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
            <Input
              id="admin-password"
              {...register('password')}
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="pl-10 pr-10 input-dark focus-visible:ring-brand"
            />
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-dark-muted hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
          {errors.password && <p className="text-danger text-xs">{errors.password.message}</p>}
        </div>

        <Button
          type="submit"
          className="w-full gradient-brand gradient-brand-hover text-white border-0 mt-2"
          size="lg"
          isLoading={isPending}
          loadingText="Creating Workspace..."
        >
          Create Institution Workspace
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-dark-muted">
        Already have an account?{' '}
        <Link to={ROUTES.LOGIN} className="text-brand font-semibold underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}
