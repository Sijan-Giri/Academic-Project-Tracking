import { useState } from 'react';
import { format } from 'date-fns';
import {
  Building2,
  CreditCard,
  GraduationCap,
  FolderKanban,
  Search,
  CalendarPlus,
  Ban,
  CheckCircle2,
} from 'lucide-react';
import {
  PageHeader,
  StatsCard,
  Button,
  Badge,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  DashboardSkeleton,
} from '@/components';
import { useSuperAdmin } from '@/hooks';
import type { PlanTier } from '@/types';

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'bg-success-subtle text-success border-success',
  TRIAL: 'bg-brand-subtle text-brand border-brand',
  SUSPENDED: 'bg-danger-subtle text-danger border-danger',
  CANCELLED: 'bg-secondary text-muted-foreground border-border',
};

export default function SuperAdminConsolePage() {
  const { overview, isLoading, updateStatus, updatePlan, extendTrial, isMutating } = useSuperAdmin();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  if (isLoading || !overview) {
    return <DashboardSkeleton />;
  }

  const { metrics, institutions } = overview;

  const filtered = institutions.filter((inst) => {
    const matchesSearch =
      !search.trim() ||
      inst.name.toLowerCase().includes(search.toLowerCase()) ||
      inst.slug.toLowerCase().includes(search.toLowerCase()) ||
      (inst.contactEmail || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || inst.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Super Admin Console"
        subtitle="Manage subscribed colleges, NPR revenue, trials, plans, and tenant access"
      />

      {/* Platform KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Total Colleges"
          value={metrics.totalInstitutions}
          icon={Building2}
        />
        <StatsCard
          label="Collected Revenue (NPR)"
          value={`Rs. ${metrics.totalRevenueNpr.toLocaleString()}`}
          icon={CreditCard}
        />
        <StatsCard
          label="Active Students"
          value={metrics.totalStudents}
          icon={GraduationCap}
        />
        <StatsCard
          label="Tracked Projects"
          value={metrics.totalProjects}
          icon={FolderKanban}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search college name, slug, or email..."
            className="pl-9"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] bg-card border-border">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            <SelectItem value="ALL">All Statuses ({metrics.totalInstitutions})</SelectItem>
            <SelectItem value="ACTIVE">Active ({metrics.activeInstitutions})</SelectItem>
            <SelectItem value="TRIAL">Trial ({metrics.trialInstitutions})</SelectItem>
            <SelectItem value="SUSPENDED">Suspended ({metrics.suspendedInstitutions})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Colleges Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 border-b border-border text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Institution</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Trial / Renewal</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No matching institutions found.
                  </td>
                </tr>
              ) : (
                filtered.map((inst) => (
                  <tr key={inst.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{inst.name}</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        {inst.customDomain || `${inst.slug}.apts.app`}
                      </p>
                      {inst.contactEmail && (
                        <p className="text-[11px] text-muted-foreground">{inst.contactEmail}</p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <Badge variant="outline" className={STATUS_BADGE[inst.status] || ''}>
                        {inst.status}
                      </Badge>
                    </td>

                    <td className="px-4 py-3">
                      <Select
                        value={inst.plan}
                        disabled={isMutating}
                        onValueChange={(val) => updatePlan({ id: inst.id, plan: val as PlanTier })}
                      >
                        <SelectTrigger className="w-[140px] h-8 text-xs bg-card border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          <SelectItem value="FREE">FREE (Pilot)</SelectItem>
                          <SelectItem value="BASIC">BASIC (24k)</SelectItem>
                          <SelectItem value="PRO">PRO (48k)</SelectItem>
                          <SelectItem value="ENTERPRISE">ENTERPRISE (96k)</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>

                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      <div>{inst.counts.users} users / {inst.maxStudents} cap</div>
                      <div>{inst.counts.departments} depts · {inst.counts.projects} projects</div>
                    </td>

                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {inst.status === 'TRIAL' && inst.trialEndsAt
                        ? `Trial ends ${format(new Date(inst.trialEndsAt), 'PP')}`
                        : inst.billingCycleEndsAt
                        ? `Renews ${format(new Date(inst.billingCycleEndsAt), 'PP')}`
                        : '—'}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          onClick={() => extendTrial({ id: inst.id, days: 14 })}
                          title="Extend free trial by 14 days"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 mr-1" /> +14d
                        </Button>

                        {inst.status === 'SUSPENDED' ? (
                          <Button
                            size="sm"
                            disabled={isMutating}
                            onClick={() => updateStatus({ id: inst.id, status: 'ACTIVE' })}
                            className="bg-success-solid text-white border-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Activate
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMutating || inst.slug === 'default'}
                            onClick={() => updateStatus({ id: inst.id, status: 'SUSPENDED' })}
                            className="text-danger border-danger/40 hover:bg-danger-subtle"
                          >
                            <Ban className="w-3.5 h-3.5 mr-1" /> Suspend
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
