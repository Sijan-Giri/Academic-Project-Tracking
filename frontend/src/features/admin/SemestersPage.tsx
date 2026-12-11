import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus } from 'lucide-react';

import { useSemesters } from '@/hooks';
import { PageHeader, DataTable, Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, Form, FormControl, FormField, FormItem, FormLabel, FormMessage, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components';

const semesterSchema = z.object({
  batchId: z.string().min(1, 'Batch is required'),
  number: z.coerce.number().int().min(1, 'Min 1').max(8, 'Max 8'),
  name: z.string().min(2, 'Name is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
}).refine((data) => new Date(data.endDate) > new Date(data.startDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
});

type SemesterFormValues = z.infer<typeof semesterSchema>;

export default function SemestersPage() {
  const [createOpen, setCreateOpen] = useState(false);

  const {
    semesters,
    batches,
    isLoading,
    createSemester,
    setCurrentSemester,
    isSubmitting,
  } = useSemesters();

  const handleCreate = async (data: SemesterFormValues) => {
    try {
      await createSemester(data);
      setCreateOpen(false);
      form.reset();
    } catch (_) {}
  };

  const handleSetCurrent = async (id: string) => {
    try {
      await setCurrentSemester(id);
    } catch (_) {}
  };

  const form = useForm<SemesterFormValues>({
    resolver: zodResolver(semesterSchema),
    defaultValues: { batchId: '', number: 1, name: '', startDate: '', endDate: '' },
  });

  const columns = [
    { accessorKey: 'batch.name', header: 'Batch', cell: ({ row }: any) => row.original.batch?.name || 'N/A' },
    { accessorKey: 'name', header: 'Name', cell: ({ row }: any) => <span className="font-semibold text-foreground">{row.original.name}</span> },
    { accessorKey: 'number', header: 'Sem Number' },
    { 
      accessorKey: 'isCurrent', 
      header: 'Current',
      cell: ({ row }: any) => (
        row.original.isCurrent ? <Badge className="bg-success-subtle text-success border border-success">Current</Badge> : null
      )
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => (
        <Button 
          variant="outline" 
          size="sm" 
          disabled={row.original.isCurrent}
          onClick={() => handleSetCurrent(row.original.id)}
          className="border-border hover:bg-neutral-subtle"
        >
          Set as Current
        </Button>
      ),
    },
  ];

  const semesterList = semesters;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semesters"
        subtitle="Manage academic semesters"
        actions={
          <Button onClick={() => { form.reset(); setCreateOpen(true); }} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" /> Add Semester
          </Button>
        }
      />
      <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
        <DataTable columns={columns} data={semesterList} isLoading={isLoading} />
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader><DialogTitle>Add Semester</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
              <FormField control={form.control} name="batchId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Batch</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="bg-card border-border">
                        <SelectValue placeholder="Select Batch" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-card border-border">
                      {batches.length === 0 ? (
                        <SelectItem value="__empty" disabled>No batches found</SelectItem>
                      ) : (
                        batches.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input placeholder="e.g. Semester 1" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="number" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Semester Number</FormLabel>
                    <FormControl><Input type="number" min={1} max={8} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="startDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="endDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button type="submit" isLoading={isSubmitting} loadingText="Creating Semester..." className="btn-primary">Create Semester</Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
