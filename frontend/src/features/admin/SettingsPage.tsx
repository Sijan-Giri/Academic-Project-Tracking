import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';

import { useSettings } from '@/hooks';
import { settingsFormSchema } from '@/lib';
import { DEFAULT_SYSTEM_SETTINGS } from '@/constants';
import { PageHeader, Button, SettingsSkeleton, Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Input } from '@/components';
import type { SettingsValues } from '@/types';

export default function SettingsPage() {
  const { settings, isLoading, updateSetting, isUpdating: isSubmitting } = useSettings();

  const settingsMap: Record<string, any> = {};
  if (Array.isArray(settings)) {
    settings.forEach((s: any) => {
      settingsMap[s.key] = s.value;
    });
  }

  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsFormSchema),
    values: Object.keys(settingsMap).length > 0 ? settingsMap as any : { ...DEFAULT_SYSTEM_SETTINGS },
  });

  const onSubmit = async (values: SettingsValues) => {
    try {
      for (const [key, value] of Object.entries(values)) {
        await updateSetting({ key, value: String(value) });
      }
    } catch (_) {}
  };

  if (isLoading) return <SettingsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        subtitle="Configure global parameters for the tracking system"
      />

      <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              <FormField control={form.control} name="max_team_size" render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-base font-semibold text-foreground">Maximum Team Size</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormDescription className="text-neutral-sm">
                    Maximum number of students allowed in a single project team.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="min_team_size" render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-base font-semibold text-foreground">Minimum Team Size</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormDescription className="text-neutral-sm">
                    Minimum number of students required to form a project team.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="abstract_max_words" render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-base font-semibold text-foreground">Abstract Max Words</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormDescription className="text-neutral-sm">
                    Maximum word limit for project abstract submissions.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="plagiarism_threshold" render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-base font-semibold text-foreground">Plagiarism Threshold (%)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormDescription className="text-neutral-sm">
                    Percentage threshold for flagging similarity in submitted documents.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

            </div>

            <div className="flex justify-end pt-4 border-t border-border">
              <Button type="submit" isLoading={isSubmitting} loadingText="Saving All Settings..." className="btn-primary h-11 px-8">
                <Save className="w-4 h-4 mr-2" /> 
                Save All Settings
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
