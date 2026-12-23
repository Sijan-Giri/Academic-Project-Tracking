import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Upload, Search, Power, PowerOff, Trash2, Download } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useUsers } from '@/hooks';
import { useAuthStore } from '@/store';
import { bulkImportStudents, bulkImportFaculty } from '@/api';
import { PageHeader, DataTable, ConfirmDialog, Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, Form, FormControl, FormField, FormItem, FormLabel, FormMessage, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components';
import { ROLE_OPTIONS } from '@/constants';

const userSchema = z.object({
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

type UserFormValues = z.infer<typeof userSchema>;

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importTab, setImportTab] = useState<'students' | 'faculty'>('students');
  const [importTargetId, setImportTargetId] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{ successCount: number; errors: string[] } | null>(null);
  const [deleteItem, setDeleteItem] = useState<any>(null);
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const {
    users,
    departments,
    batches,
    isLoading,
    createUser,
    deleteUser,
    toggleUserStatus,
    isSubmitting,
  } = useUsers({ role: roleFilter === 'ALL' ? undefined : roleFilter, search });

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'STUDENT',
      studentId: '',
      batchId: '',
      facultyId: '',
      departmentId: '',
      designation: '',
    },
  });

  const watchRole = form.watch('role');

  const onSubmit = async (values: UserFormValues) => {
    try {
      await createUser(values);
      setCreateOpen(false);
      form.reset();
    } catch (_) {}
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteUser(deleteItem.id);
      setDeleteItem(null);
    } catch (_) {}
  };

  const downloadSampleCsv = (kind: 'students' | 'faculty') => {
    const csv =
      kind === 'students'
        ? 'name,email,studentId\nAarav Sharma,aarav@college.edu.np,CS2026001\nPriya Thapa,priya@college.edu.np,CS2026002\n'
        : 'name,email,facultyId,designation,specialization\nDr. Ramesh Adhikari,ramesh@college.edu.np,FAC101,Associate Professor,AI & ML\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apts-sample-${kind}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Please select a CSV file');
      return;
    }
    if (!importTargetId) {
      toast.error(importTab === 'students' ? 'Please select a batch' : 'Please select a department');
      return;
    }

    const formData = new FormData();
    formData.append('file', importFile);
    if (importTab === 'students') {
      formData.append('batchId', importTargetId);
    } else {
      formData.append('departmentId', importTargetId);
    }

    setIsImporting(true);
    setImportSummary(null);
    try {
      const res: any =
        importTab === 'students'
          ? await bulkImportStudents(formData)
          : await bulkImportFaculty(formData);
      const data = res?.data || res;
      setImportSummary({
        successCount: data?.successCount ?? 0,
        errors: data?.errors ?? [],
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['institution-billing'] });
      toast.success(`Imported ${data?.successCount ?? 0} ${importTab}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Bulk CSV import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const columns = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'email', header: 'Email' },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }: any) => (
        <Badge variant="outline" className="text-brand border-brand bg-brand-subtle">
          {row.original.role}
        </Badge>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: any) => (
        <Badge variant={row.original.isActive ? 'default' : 'secondary'} className={row.original.isActive ? 'bg-success-solid' : ''}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    { accessorKey: 'createdAt', header: 'Joined', cell: ({ row }: any) => new Date(row.original.createdAt).toLocaleDateString() },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const isSelf = row.original.id === currentUser?.id;
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              disabled={isSelf}
              title={row.original.isActive ? 'Deactivate user' : 'Activate user'}
              onClick={() => toggleUserStatus({ id: row.original.id, isActive: row.original.isActive })}
            >
              {row.original.isActive ? <PowerOff className="w-4 h-4 text-warning" /> : <Power className="w-4 h-4 text-success" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={isSelf}
              title={isSelf ? 'You cannot remove your own account' : 'Remove user'}
              onClick={() => setDeleteItem(row.original)}
            >
              <Trash2 className="w-4 h-4 text-danger" />
            </Button>
          </div>
        );
      },
    },
  ];

  const userList = users;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        subtitle="Manage students, faculty, and coordinators"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)} className="border-white/10">
              <Upload className="w-4 h-4 mr-2" /> Bulk Import
            </Button>
            <Button onClick={() => { form.reset(); setCreateOpen(true); }} className="btn-primary">
              <Plus className="w-4 h-4 mr-2" /> Add User
            </Button>
          </div>
        }
      />

      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-sm" />
          <Input 
            placeholder="Search users..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by Role" />
          </SelectTrigger>
          <SelectContent>
            {ROLE_OPTIONS.map(role => (
              <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
        <DataTable columns={columns} data={userList} isLoading={isLoading} />
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-card border-border"><SelectValue placeholder="Select role" /></SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="STUDENT">Student</SelectItem>
                        <SelectItem value="FACULTY">Faculty</SelectItem>
                        <SelectItem value="COORDINATOR">Coordinator</SelectItem>
                        <SelectItem value="PANEL">Panel</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password <span className="text-xs text-muted-foreground font-normal">(Default: Password@123)</span></FormLabel>
                    <FormControl><Input type="password" placeholder="Optional" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {watchRole === 'STUDENT' && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="studentId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Student ID (Roll No)</FormLabel>
                      <FormControl><Input className="bg-card border-border" placeholder="e.g. CS2026001" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="batchId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Batch</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger className="bg-card border-border"><SelectValue placeholder="Select batch" /></SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border-border">
                          {batches?.length === 0 ? (
                            <SelectItem value="__empty" disabled>No batches available</SelectItem>
                          ) : (
                            batches?.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}

              {(watchRole === 'FACULTY' || watchRole === 'COORDINATOR' || watchRole === 'PANEL') && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="departmentId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger className="bg-card border-border"><SelectValue placeholder="Select department" /></SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border-border">
                          {departments?.length === 0 ? (
                            <SelectItem value="__empty" disabled>No departments available</SelectItem>
                          ) : (
                            departments?.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="designation" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Designation</FormLabel>
                      <FormControl><Input className="bg-card border-border" placeholder="e.g. Assistant Professor" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} className="border-border">Cancel</Button>
                <Button type="submit" isLoading={isSubmitting} loadingText="Creating User..." className="btn-primary">Create User</Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteItem}
        onOpenChange={(open) => !open && setDeleteItem(null)}
        title="Remove User"
        description={`Are you sure you want to permanently remove "${deleteItem?.name}" (${deleteItem?.email})? This action cannot be undone.`}
        onConfirm={handleDelete}
        confirmText="Remove"
        loadingLabel="Removing..."
        isLoading={isSubmitting}
        variant="danger"
      />

      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          setImportOpen(open);
          if (!open) {
            setImportFile(null);
            setImportSummary(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Bulk CSV Import</DialogTitle>
          </DialogHeader>

          <Tabs
            value={importTab}
            onValueChange={(v) => {
              setImportTab(v as 'students' | 'faculty');
              setImportTargetId('');
              setImportSummary(null);
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="students">Import Students</TabsTrigger>
              <TabsTrigger value="faculty">Import Faculty</TabsTrigger>
            </TabsList>

            <TabsContent value={importTab} className="pt-4">
              <form onSubmit={handleBulkImport} className="space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-secondary/50 border border-border p-3 text-xs">
                  <span className="text-muted-foreground">
                    Required columns:{' '}
                    <code className="font-mono text-foreground">
                      {importTab === 'students' ? 'name,email,studentId' : 'name,email,facultyId,designation'}
                    </code>
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => downloadSampleCsv(importTab)}>
                    <Download className="w-3.5 h-3.5 mr-1" /> Sample CSV
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <Label>{importTab === 'students' ? 'Target Batch' : 'Target Department'}</Label>
                  <Select value={importTargetId} onValueChange={setImportTargetId}>
                    <SelectTrigger className="bg-card border-border">
                      <SelectValue placeholder={importTab === 'students' ? 'Select batch' : 'Select department'} />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {importTab === 'students'
                        ? batches.map((b) => (
                            <SelectItem key={b.id} value={b.id}>
                              {b.name}
                            </SelectItem>
                          ))
                        : departments.map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.name} ({d.code})
                            </SelectItem>
                          ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>CSV File</Label>
                  <Input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  />
                </div>

                {importSummary && (
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2 text-xs">
                    <p className="font-semibold text-success">
                      Successfully imported {importSummary.successCount} record(s).
                    </p>
                    {importSummary.errors.length > 0 && (
                      <div className="max-h-28 overflow-y-auto space-y-1 text-danger">
                        {importSummary.errors.map((err, i) => (
                          <p key={i}>{err}</p>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
                    Close
                  </Button>
                  <Button type="submit" isLoading={isImporting} loadingText="Importing CSV..." className="btn-primary">
                    <Upload className="w-4 h-4 mr-2" /> Upload & Import
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
