import { BarChart, Bar, PieChart, Pie, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';
import { Users, GraduationCap, Briefcase, Building, ChevronRight, CheckCircle2, Circle, Rocket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Button, StatsCard, DashboardSkeleton, Progress } from '@/components';
import { useTheme, useAdminDashboardData, useBatches, useSemesters } from '@/hooks';
import { getChartTooltipStyle, getAxisStroke, getChartCursorFill, formatDate } from '@/utils';
import { ROUTES } from '@/constants';

const PIE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316'];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { isDark } = useTheme();

  const { users, projects, departments, logs, isLoading } = useAdminDashboardData();
  const { batches, academicYears } = useBatches();
  const { semesters } = useSemesters();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const studentCount = users.filter((u: any) => u.role === 'STUDENT').length;
  const facultyCount = users.filter((u: any) => u.role === 'FACULTY' || u.role === 'COORDINATOR').length;
  const projectCount = projects.length;
  const deptCount = departments.length;

  const setupSteps = [
    {
      label: 'Create your first Department',
      done: departments.length > 0,
      action: () => navigate(ROUTES.ADMIN_DEPARTMENTS),
      cta: 'Add Department',
    },
    {
      label: 'Set up Academic Year & Batch',
      done: academicYears.length > 0 && batches.length > 0,
      action: () => navigate(academicYears.length === 0 ? ROUTES.ADMIN_ACADEMIC_YEARS : ROUTES.ADMIN_BATCHES),
      cta: academicYears.length === 0 ? 'Add Year' : 'Add Batch',
    },
    {
      label: 'Create & activate a Current Semester',
      done: semesters.some((s: any) => s.isCurrent),
      action: () => navigate(ROUTES.ADMIN_SEMESTERS),
      cta: 'Configure Semester',
    },
    {
      label: 'Add or CSV-import Students & Faculty',
      done: studentCount > 0 || facultyCount > 0,
      action: () => navigate(ROUTES.ADMIN_USERS),
      cta: 'Add Users',
    },
  ];
  const completedSetup = setupSteps.filter((s) => s.done).length;
  const setupPct = Math.round((completedSetup / setupSteps.length) * 100);

  const deptChartData = departments.length > 0
    ? departments.slice(0, 5).map((d: any) => ({ name: d.code, count: projects.filter((p: any) => p.departmentId === d.id).length }))
    : [];

  const roleChartData = [
    { name: 'STUDENT', value: studentCount },
    { name: 'FACULTY', value: users.filter((u: any) => u.role === 'FACULTY').length },
    { name: 'COORDINATOR', value: users.filter((u: any) => u.role === 'COORDINATOR').length },
    { name: 'PANEL', value: users.filter((u: any) => u.role === 'PANEL').length },
    { name: 'ADMIN', value: users.filter((u: any) => u.role === 'ADMIN').length },
  ].filter((r) => r.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text-brand">
            Admin Dashboard
          </h1>
          <p className="text-sm text-neutral-sm mt-1">Overview of institutional academic projects, users, and activity</p>
        </div>
      </div>

      {completedSetup < setupSteps.length && (
        <Card className="border-brand/40 bg-brand-subtle/30">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-brand-subtle text-brand flex items-center justify-center">
                  <Rocket className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">Complete Your Workspace Setup</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {completedSetup} of {setupSteps.length} steps completed — finish these to onboard students & faculty.
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-brand">{setupPct}% Complete</span>
            </div>
            <Progress value={setupPct} className="h-2 mt-3" />
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-3 pt-1">
            {setupSteps.map((step) => (
              <div
                key={step.label}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                  <span className={`text-xs font-medium truncate ${step.done ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                    {step.label}
                  </span>
                </div>
                {!step.done && (
                  <Button size="sm" variant="outline" onClick={step.action} className="shrink-0 h-7 text-xs">
                    {step.cta}
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard label="Total Students" value={studentCount} icon={GraduationCap} />
        <StatsCard label="Faculty Members" value={facultyCount} icon={Briefcase} />
        <StatsCard label="Active Projects" value={projectCount} icon={Users} />
        <StatsCard label="Departments" value={deptCount} icon={Building} />
      </div>

      {}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base font-semibold">Projects by Department</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <XAxis dataKey="name" stroke={getAxisStroke(isDark)} />
                <YAxis stroke={getAxisStroke(isDark)} />
                <Tooltip 
                  cursor={{ fill: getChartCursorFill(isDark) }} 
                  contentStyle={getChartTooltipStyle(isDark)} 
                />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base font-semibold">User Role Distribution</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={roleChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value">
                  {roleChartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={getChartTooltipStyle(isDark)} />
                <Legend formatter={(value) => <span className="text-neutral-md text-xs font-medium">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold">Recent Audit Logs</CardTitle>
          <Button variant="ghost" size="sm" className="text-brand hover:text-indigo-700" onClick={() => navigate(ROUTES.ADMIN_AUDIT)} id="view-audit-btn">
            View All Audit Logs <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-dark-muted">No recent audit log activity</TableCell>
                </TableRow>
              ) : (
                logs.slice(0, 5).map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-neutral-sm text-xs">{formatDate(log.createdAt)}</TableCell>
                    <TableCell className="font-medium text-brand">{log.user?.name || log.userId || 'System'}</TableCell>
                    <TableCell>
                      <span className="px-2 py-0.5 rounded text-xs badge-brand font-mono font-semibold">{log.action}</span>
                    </TableCell>
                    <TableCell className="capitalize text-xs">{log.entityType}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
