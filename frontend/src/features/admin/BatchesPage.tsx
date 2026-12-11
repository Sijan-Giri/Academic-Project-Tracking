import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Trash2 } from 'lucide-react';

import { useBatches } from '@/hooks';
import { PageHeader, DataTable, ConfirmDialog, Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, Form, FormControl, FormField, FormItem, FormLabel, FormMessage, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components';

const batchSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  departmentId: z.string().min(1, 'Department is required'),
  academicYearId: z.string().min(1, 'Academic Year is required'),
});

type BatchFormValues = z.infer<typeof batchSchema>;

export default function BatchesPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<any>(null);

  const {
    batches,
    departments,
    academicYears,
    isLoading,
    createBatch,
    deleteBatch,
    isSubmitting,
  } = useBatches();

  const handleCreate = async (data: BatchFormValues) => {
    try {
      await createBatch(data);
      setCreateOpen(false);
      form.reset();
    } catch (_) {}
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await deleteBatch(deleteItem.id);
      setDeleteItem(null);
    } catch (_) {}
  };

  const form = useForm<BatchFormValues>({
    resolver: zodResolver(batchSchema),
    defaultValues: { name: '', departmentId: '', academicYearId: '' },
  });

  const columns = [
    { accessorKey: 'name', header: 'Batch Name', cell: ({ row }: any) => <span className="font-semibold text-foreground">{row.original.name}</span> },
    { accessorKey: 'department.code', header: 'Department', cell: ({ row }: any) => row.original.department?.code || 'N/A' },
    { accessorKey: 'academicYear.label', header: 'Academic Year', cell: ({ row }: any) => row.original.academicYear?.label || 'N/A' },
    {
      accessorKey: 'isActive',
      header: 'Status',
      cell: ({ row }: any) => (
        <Badge variant={row.original.isActive ? 'default' : 'secondary'} className={row.original.isActive ? 'btn-primary' : ''}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => setDeleteItem(row.original)}><Trash2 className="w-4 h-4 text-danger" /></Button>
        </div>
      ),
    },
  ];

  const batchList = batches;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches"
        subtitle="Manage student batches"
        actions={
          <Button onClick={() => { form.reset(); setCreateOpen(true); }} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" /> Add Batch
          </Button>
        }
      />
      <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
        <DataTable columns={columns} data={batchList} isLoading={isLoading} />
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>Add Batch</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Batch Name</FormLabel>
                  <FormControl><Input placeholder="e.g. 2023-2027 CS" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="departmentId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="bg-card border-border">
                          <SelectValue placeholder="Select Department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-border">
                        {departments.length === 0 ? (
                          <SelectItem value="__empty" disabled>No departments found</SelectItem>
                        ) : (
                          departments.map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.name} ({d.code})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="academicYearId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Academic Year</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="bg-card border-border">
                          <SelectValue placeholder="Select Academic Year" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-border">
                        {academicYears.length === 0 ? (
                          <SelectItem value="__empty" disabled>No academic years found</SelectItem>
                        ) : (
                          academicYears.map((y) => (
                            <SelectItem key={y.id} value={y.id}>
                              {y.label}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button type="submit" isLoading={isSubmitting} loadingText="Creating Batch..." className="btn-primary">Create Batch</Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteItem}
        onOpenChange={(o) => !o && setDeleteItem(null)}
        title="Delete Batch"
        description={`Are you sure you want to delete batch "${deleteItem?.name}"?`}
        onConfirm={handleDelete}
        confirmText="Delete"
        loadingLabel="Deleting..."
        isLoading={isSubmitting}
        variant="danger"
      />
    </div>
  );
}
