import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import {
  CreditCard,
  Globe,
  Building2,
  Check,
  Users,
  Layers,
  FolderKanban,
  Receipt,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  Download,
} from 'lucide-react';
import {
  PageHeader,
  Button,
  Badge,
  Input,
  Label,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Progress,
} from '@/components';
import { useBilling } from '@/hooks';
import { downloadInvoicePdf } from '@/api';
import toast from 'react-hot-toast';
import type { PaymentGateway, PlanDefinition, PlanTier } from '@/types';

const GATEWAYS: { id: PaymentGateway; label: string; hint: string }[] = [
  { id: 'KHALTI', label: 'Khalti', hint: 'Instant Nepal digital wallet payment' },
  { id: 'ESEWA', label: 'eSewa', hint: 'Pay directly via eSewa merchant ID' },
  { id: 'FONEPAY', label: 'Fonepay Dynamic QR', hint: 'Scan & pay from any Nepali bank app' },
  { id: 'BANK_TRANSFER', label: 'Bank Transfer / ConnectIPS', hint: 'Enter bank voucher or ConnectIPS reference' },
];

export default function BillingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const verifiedPidxRef = useRef<string | null>(null);

  const {
    billing,
    isLoading,
    updateBranding,
    isUpdatingBranding,
    subscribePlan,
    isSubscribing,
    initiateKhalti,
    isInitiatingKhalti,
    verifyKhalti,
    isVerifyingKhalti,
  } = useBilling();

  const [brandingForm, setBrandingForm] = useState({
    name: '',
    logoUrl: '',
    contactEmail: '',
    customDomain: '',
  });

  const [checkoutPlan, setCheckoutPlan] = useState<PlanDefinition | null>(null);
  const [gateway, setGateway] = useState<PaymentGateway>('KHALTI');
  const [referenceId, setReferenceId] = useState('');
  const [notes, setNotes] = useState('');

  // Auto-verify Khalti callback when redirected back with ?gateway=khalti&pidx=...
  useEffect(() => {
    const pidx = searchParams.get('pidx');
    const cbGateway = searchParams.get('gateway');
    if (cbGateway === 'khalti' && pidx && verifiedPidxRef.current !== pidx) {
      verifiedPidxRef.current = pidx;
      verifyKhalti(pidx)
        .catch(() => {})
        .finally(() => {
          setSearchParams({}, { replace: true });
        });
    }
  }, [searchParams, setSearchParams, verifyKhalti]);

  useEffect(() => {
    if (billing?.institution) {
      setBrandingForm({
        name: billing.institution.name || '',
        logoUrl: billing.institution.logoUrl || '',
        contactEmail: billing.institution.contactEmail || '',
        customDomain: billing.institution.customDomain || '',
      });
    }
  }, [billing?.institution]);

  if (isLoading || !billing) {
    return (
      <div className="space-y-6">
        <PageHeader title="Billing & Workspace" subtitle="Manage your college subscription, usage limits, domain, and branding" />
        <div className="grid md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const { institution, usage, plans, payments } = billing;
  const studentPct = Math.min(100, Math.round((usage.students / Math.max(1, usage.maxStudents)) * 100));
  const deptPct = Math.min(100, Math.round((usage.departments / Math.max(1, usage.maxDepartments)) * 100));
  const currentPlanObj = plans.find((p) => p.id === institution.plan) || plans[0];
  const supportsCustomDomain = currentPlanObj?.customDomain;

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateBranding(brandingForm);
    } catch (_) {}
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan || checkoutPlan.id === 'FREE') return;
    try {
      if (gateway === 'KHALTI') {
        const returnUrl = `${window.location.origin}/admin/billing?gateway=khalti`;
        const res = await initiateKhalti({
          plan: checkoutPlan.id as Exclude<PlanTier, 'FREE'>,
          returnUrl,
        });
        window.location.href = res.paymentUrl;
        return;
      }

      await subscribePlan({
        plan: checkoutPlan.id as Exclude<PlanTier, 'FREE'>,
        gateway,
        referenceId: referenceId.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setCheckoutPlan(null);
      setReferenceId('');
      setNotes('');
    } catch (_) {}
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Workspace"
        subtitle="Manage your college subscription plan, usage limits, custom domain, and invoices"
        actions={
          <Badge className="px-3 py-1 text-xs font-bold bg-brand-subtle text-brand border border-brand">
            {institution.plan} · {institution.status}
          </Badge>
        }
      />

      {isVerifyingKhalti && (
        <div className="rounded-xl bg-brand-subtle border border-brand p-4 text-sm text-brand font-medium">
          Verifying your Khalti payment with the server...
        </div>
      )}

      {/* Active Plan & Usage Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Current Plan</span>
            <Sparkles className="w-4 h-4 text-brand" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-foreground">{currentPlanObj?.name || institution.plan}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {institution.status === 'TRIAL' && institution.trialEndsAt
                ? `Free trial ends ${format(new Date(institution.trialEndsAt), 'PPP')}`
                : institution.billingCycleEndsAt
                ? `Renews on ${format(new Date(institution.billingCycleEndsAt), 'PPP')}`
                : `${currentPlanObj?.priceLabel || 'Rs. 0'} ${currentPlanObj?.billingLabel || ''}`}
            </p>
          </div>
          <p className="text-xs font-mono text-brand truncate">
            {institution.customDomain || `${institution.slug}.apts.app`}
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Student Capacity</span>
            <Users className="w-4 h-4 text-brand" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{usage.students}</span>
            <span className="text-xs text-muted-foreground">of {usage.maxStudents.toLocaleString()} students</span>
          </div>
          <Progress value={studentPct} className="h-2" />
          <p className="text-[11px] text-muted-foreground">{usage.faculty} active faculty & coordinators</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Departments & Projects</span>
            <Layers className="w-4 h-4 text-brand" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{usage.departments}</span>
            <span className="text-xs text-muted-foreground">of {usage.maxDepartments} departments</span>
          </div>
          <Progress value={deptPct} className="h-2" />
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            <FolderKanban className="w-3.5 h-3.5" /> {usage.projects} total tracked projects
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="plans" className="space-y-5">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="plans"><CreditCard className="w-4 h-4 mr-2" />Plans & Upgrade</TabsTrigger>
          <TabsTrigger value="branding"><Globe className="w-4 h-4 mr-2" />Domain & Branding</TabsTrigger>
          <TabsTrigger value="invoices"><Receipt className="w-4 h-4 mr-2" />Invoices ({payments.length})</TabsTrigger>
        </TabsList>

        {/* Plans Tab */}
        <TabsContent value="plans">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {plans.map((plan) => {
              const isCurrent = institution.plan === plan.id && institution.status === 'ACTIVE';
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-xl border p-5 bg-card flex flex-col ${
                    plan.popular ? 'border-brand ring-1 ring-brand/30' : 'border-border'
                  }`}
                >
                  {plan.popular && (
                    <Badge className="self-start mb-2 bg-brand-subtle text-brand border border-brand text-[10px]">
                      MOST POPULAR
                    </Badge>
                  )}
                  <h3 className="text-base font-bold text-foreground">{plan.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1 min-h-[32px]">{plan.tagline}</p>

                  <div className="my-4 pb-4 border-b border-border">
                    <div className="text-2xl font-extrabold text-foreground">{plan.priceLabel}</div>
                    <div className="text-xs text-muted-foreground">{plan.billingLabel}</div>
                  </div>

                  <ul className="space-y-2 mb-5 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Check className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.id === 'FREE' ? (
                    <Button variant="outline" disabled className="w-full">
                      {institution.plan === 'FREE' ? 'Current Trial Plan' : 'Included'}
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setCheckoutPlan(plan)}
                      className={plan.popular ? 'w-full btn-primary' : 'w-full'}
                      variant={plan.popular ? 'default' : 'outline'}
                    >
                      {isCurrent ? 'Renew Yearly Plan' : `Upgrade to ${plan.name}`}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </TabsContent>

        {/* Domain & Branding Tab */}
        <TabsContent value="branding">
          <div className="bg-card border border-border rounded-xl p-6 max-w-2xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-10 w-10 rounded-xl bg-brand-subtle text-brand flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Institution Identity & Domain</h3>
                <p className="text-xs text-muted-foreground">Customize how your college appears across the portal and login screens.</p>
              </div>
            </div>

            <form onSubmit={handleSaveBranding} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Institution Name</Label>
                <Input
                  value={brandingForm.name}
                  onChange={(e) => setBrandingForm((s) => ({ ...s, name: e.target.value }))}
                  placeholder="College Name"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Default Subdomain</Label>
                  <Input value={`${institution.slug}.apts.app`} disabled />
                </div>
                <div className="space-y-1.5">
                  <Label>Contact Email</Label>
                  <Input
                    type="email"
                    value={brandingForm.contactEmail}
                    onChange={(e) => setBrandingForm((s) => ({ ...s, contactEmail: e.target.value }))}
                    placeholder="admin@college.edu.np"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Logo URL (Optional)</Label>
                <Input
                  value={brandingForm.logoUrl}
                  onChange={(e) => setBrandingForm((s) => ({ ...s, logoUrl: e.target.value }))}
                  placeholder="https://college.edu.np/logo.png"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Custom Domain</Label>
                  {!supportsCustomDomain && (
                    <span className="text-[11px] font-semibold text-warning">Requires Pro or Enterprise plan</span>
                  )}
                </div>
                <Input
                  value={brandingForm.customDomain}
                  onChange={(e) => setBrandingForm((s) => ({ ...s, customDomain: e.target.value }))}
                  placeholder="projects.college.edu.np"
                  disabled={!supportsCustomDomain}
                />
                <p className="text-[11px] text-muted-foreground">
                  Point a <code className="font-mono">CNAME</code> record from your domain to <code className="font-mono">cname.apts.app</code> to connect your college domain.
                </p>
              </div>

              <div className="pt-2">
                <Button type="submit" isLoading={isUpdatingBranding} loadingText="Saving..." className="btn-primary">
                  Save Branding & Domain
                </Button>
              </div>
            </form>
          </div>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            {payments.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                No payments recorded yet. Upgrade to a yearly plan to view your invoices here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/50 border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Gateway</th>
                      <th className="px-4 py-3">Reference ID</th>
                      <th className="px-4 py-3">Amount (NPR)</th>
                      <th className="px-4 py-3">Valid Until</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 text-foreground">{format(new Date(p.createdAt), 'PP')}</td>
                        <td className="px-4 py-3 font-semibold text-foreground">{p.plan}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p.gateway.replace('_', ' ')}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{p.referenceId || '—'}</td>
                        <td className="px-4 py-3 font-semibold text-foreground">Rs. {p.amountNpr.toLocaleString()}</td>
                        <td className="px-4 py-3 text-muted-foreground">{format(new Date(p.periodEnd), 'PP')}</td>
                        <td className="px-4 py-3">
                          <Badge className="bg-success-subtle text-success border border-success">{p.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              downloadInvoicePdf(p.id).catch(() => toast.error('Failed to download invoice PDF'))
                            }
                          >
                            <Download className="w-3.5 h-3.5 mr-1.5" /> PDF
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Checkout Dialog (Khalti / eSewa / Fonepay / Bank Transfer) */}
      <Dialog open={!!checkoutPlan} onOpenChange={(open) => !open && setCheckoutPlan(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Subscribe to {checkoutPlan?.name}</DialogTitle>
          </DialogHeader>
          {checkoutPlan && (
            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div className="rounded-xl bg-secondary/50 border border-border p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-foreground">{checkoutPlan.name} (1 Year)</p>
                  <p className="text-xs text-muted-foreground">
                    Up to {checkoutPlan.maxStudents.toLocaleString()} students & {checkoutPlan.maxDepartments} departments
                  </p>
                </div>
                <p className="text-lg font-extrabold text-brand">{checkoutPlan.priceLabel}</p>
              </div>

              <div className="space-y-2">
                <Label>Select Payment Gateway (Nepal)</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  {GATEWAYS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGateway(g.id)}
                      className={`p-3 rounded-lg border text-left transition-all ${
                        gateway === g.id
                          ? 'border-brand bg-brand-subtle text-foreground'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <p className="text-xs font-bold">{g.label}</p>
                      <p className="text-[11px] opacity-80 mt-0.5">{g.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              {gateway === 'KHALTI' ? (
                <div className="rounded-xl bg-brand-subtle border border-brand p-3.5 space-y-1.5 text-xs">
                  <p className="font-bold text-brand">Khalti Sandbox Hosted Checkout (Demo)</p>
                  <p className="text-muted-foreground">
                    You will be redirected to Khalti’s test payment page (sandbox demo charge capped at Rs. 100). Use official test credentials:
                  </p>
                  <p className="font-mono text-[11px] text-foreground">
                    Mobile: 9800000000–9800000005 · MPIN: 1111 · OTP: 987654
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label>Transaction / Reference ID <span className="text-muted-foreground font-normal">(Optional in pilot)</span></Label>
                    <Input
                      value={referenceId}
                      onChange={(e) => setReferenceId(e.target.value)}
                      placeholder="e.g. ESW-2026-88412"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Billing Note <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Paid by Finance Office"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="w-4 h-4 text-success shrink-0" />
                <span>
                  {gateway === 'KHALTI'
                    ? 'Verified server-side via Khalti Lookup API before activating your plan.'
                    : 'Activates immediately for 12 months and generates an invoice record.'}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setCheckoutPlan(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={isSubscribing || isInitiatingKhalti}
                  loadingText={gateway === 'KHALTI' ? 'Redirecting to Khalti...' : 'Activating Plan...'}
                  className="btn-primary"
                >
                  {gateway === 'KHALTI' ? (
                    <>
                      Pay with Khalti Sandbox <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                    </>
                  ) : (
                    `Confirm & Activate (${checkoutPlan.priceLabel})`
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
