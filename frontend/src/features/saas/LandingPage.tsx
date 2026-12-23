import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ArrowRight,
  Check,
  ShieldCheck,
  Users,
  FileSpreadsheet,
  Lock,
  MessageSquare,
  Globe,
  Layers,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { Button } from '@/components';
import { ROUTES } from '@/constants';
import { useAuthStore } from '@/store';
import { usePlans } from '@/hooks';
import type { PlanDefinition } from '@/types';

const FALLBACK_PLANS: PlanDefinition[] = [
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

const FEATURES = [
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

const FAQS = [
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

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();
  const { plans: fetchedPlans } = usePlans();
  const plans = fetchedPlans.length > 0 ? fetchedPlans : FALLBACK_PLANS;
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900">
      {/* Sticky Crisp Light Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">APTS</span>
              <span className="ml-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                SaaS
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">How It Works</a>
            <a href="#pricing" className="hover:text-indigo-600 transition-colors">Pricing (NPR)</a>
            <a href="#faq" className="hover:text-indigo-600 transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={ROUTES.DASHBOARD}>
                <Button className="btn-primary">
                  Open Dashboard <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to={ROUTES.LOGIN}>
                  <Button variant="ghost" className="text-slate-700 hover:text-slate-900 hover:bg-slate-100">
                    Sign In
                  </Button>
                </Link>
                <Link to={ROUTES.REGISTER_INSTITUTION}>
                  <Button className="btn-primary">
                    Start Free Pilot <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/60 via-white to-white pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Built for Colleges & Universities in Nepal
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Launch Your College’s{' '}
                <span className="text-indigo-600">Academic Project Portal</span> in Minutes.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Replace scattered spreadsheets, WhatsApp groups, and lost reports. Manage student teams, abstracts, guide allocations, milestone submissions, panel evaluations, and locked grades from one dedicated campus workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={ROUTES.REGISTER_INSTITUTION}>
                  <Button size="lg" className="btn-primary h-12 px-6 text-sm font-semibold shadow-md shadow-indigo-600/20">
                    Register Your College Free
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <a href="#pricing">
                  <Button size="lg" variant="outline" className="h-12 px-6 text-sm font-semibold border-slate-300 text-slate-700 bg-white hover:bg-slate-50">
                    View Yearly Pricing
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> 30-day free pilot</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Khalti, eSewa & Fonepay QR</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Custom .edu.np domain</span>
              </div>
            </div>

            {/* Hero Workspace Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="px-3 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
                    https://pulchowk.apts.app/dashboard
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    Live Tenant
                  </span>
                </div>
                <div className="p-5 bg-slate-950">
                  <img
                    src="/apts_dashboard_mockup.jpg"
                    alt="APTS Academic Project Tracking Dashboard"
                    className="w-full h-auto rounded-xl border border-white/10 shadow-lg"
                  />
                </div>
                <div className="grid grid-cols-3 divide-x divide-slate-200 bg-white border-t border-slate-200 text-center py-3.5">
                  <div>
                    <p className="text-lg font-extrabold text-slate-900">5 Roles</p>
                    <p className="text-[11px] text-slate-500">Admin to Student</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-indigo-600">100%</p>
                    <p className="text-[11px] text-slate-500">Tenant Isolated</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-slate-900">PDF & XLSX</p>
                    <p className="text-[11px] text-slate-500">Instant Reports</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-slate-50/70 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Everything Included</span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">One Platform for Your Entire Project Lifecycle</h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Purpose-built workflows for Admins, Coordinators, Faculty Guides, Panel Evaluators, and Students.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => (
              <div key={feat.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
                <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <feat.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Simple Onboarding</span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Go Live in 3 Simple Steps</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Register Your College', desc: 'Pick your subdomain (college.apts.app), choose a plan, and create your college admin account in under 2 minutes.' },
              { step: '02', title: 'Set Up Departments & CSV Import', desc: 'Add departments, batches, semesters, and bulk-import all students and faculty from CSV spreadsheets.' },
              { step: '03', title: 'Track Reviews & Export Marks', desc: 'Approve teams & abstracts, assign guides, schedule panels, lock final marks, and download PDF/Excel sheets.' },
            ].map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-slate-200 p-7 bg-slate-50/50">
                <span className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-indigo-600 text-white text-sm font-bold mb-4">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Blanxer-Style Yearly NPR Pricing */}
      <section id="pricing" className="py-20 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Transparent Yearly Plans</span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Simple Pricing Built for Nepali Colleges</h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Flat yearly plans in NPR — hosting, updates, backups, and security included. Pay with Khalti, eSewa, Fonepay QR, or Bank Transfer.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl p-6 flex flex-col bg-white transition-all ${
                  plan.popular
                    ? 'border-2 border-indigo-600 shadow-xl shadow-indigo-600/10'
                    : 'border border-slate-200 shadow-xs hover:shadow-md'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold tracking-wide">
                    MOST POPULAR
                  </span>
                )}

                <div className="mb-5">
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{plan.tagline}</p>
                </div>

                <div className="mb-6 pb-5 border-b border-slate-100">
                  <div className="text-3xl font-extrabold text-slate-900">{plan.priceLabel}</div>
                  <div className="text-xs font-medium text-slate-500 mt-1">{plan.billingLabel}</div>
                </div>

                <ul className="space-y-2.5 mb-7 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                      <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <Link to={`${ROUTES.REGISTER_INSTITUTION}?plan=${plan.id}`} className="mt-auto">
                  <Button
                    className={`w-full ${
                      plan.popular
                        ? 'btn-primary'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {plan.id === 'FREE' ? 'Start Free Pilot' : `Choose ${plan.name}`}
                  </Button>
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-600">
            <span className="text-slate-500 font-medium">Supported Payment Methods:</span>
            <span className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">Khalti</span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">eSewa</span>
            <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">Fonepay QR</span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">Bank Transfer</span>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Questions</span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 bg-indigo-600 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Ready to modernize your college’s project tracking?</h2>
            <p className="text-indigo-100 text-sm sm:text-base mt-1.5">
              Start your 30-day free pilot today and onboard your first department in minutes.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to={ROUTES.REGISTER_INSTITUTION}>
              <Button size="lg" className="bg-white text-indigo-700 hover:bg-indigo-50 font-bold border-0">
                <Building2 className="w-4 h-4 mr-2" />
                Register College
              </Button>
            </Link>
            <Link to={ROUTES.LOGIN}>
              <Button size="lg" variant="outline" className="border-white/40 text-white bg-transparent hover:bg-white/10">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-slate-950 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-bold">
            <GraduationCap className="w-4 h-4 text-indigo-400" />
            <span>APTS — Academic Project Tracking System</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Multi-Tenant Isolated</span>
            <span>&copy; {new Date().getFullYear()} APTS. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
