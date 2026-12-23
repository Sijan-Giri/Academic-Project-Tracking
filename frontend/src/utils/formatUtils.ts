import { format, formatDistanceToNow, differenceInDays, isToday, isYesterday } from 'date-fns';

export function formatDate(date: string | Date | undefined | null): string {
  if (!date) return '—';
  try {
    return format(new Date(date), 'MMM d, yyyy');
  } catch {
    return '—';
  }
}

export function formatDateTime(date: string | Date | undefined | null): string {
  if (!date) return 'TBD';
  try {
    return format(new Date(date), 'MMM d, h:mm a');
  } catch {
    return 'TBD';
  }
}

export function formatRelativeTime(date: string | Date | undefined | null): string {
  if (!date) return '';
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return '';
  }
}

export function formatMessageTime(dateStr: string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return format(date, 'HH:mm');
  if (isYesterday(date)) return `Yesterday ${format(date, 'HH:mm')}`;
  return format(date, 'MMM d, HH:mm');
}

export function formatConvoTime(dateStr: string | null): string {
  if (!dateStr) return '';
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
}

export function getDaysUntil(deadline: string | Date): number {
  return differenceInDays(new Date(deadline), new Date());
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function slugToLabel(slug: string): string {
  return slug
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
}

export function toHtmlId(label: string, fallbackId?: string): string {
  return fallbackId || label.toLowerCase().replace(/\s+/g, '-');
}

export function getConfirmLoadingLabel(label: string, loadingLabel?: string): string {
  if (loadingLabel) return loadingLabel;
  const parts = label.split(' ');
  const firstWord = parts[0];
  const rest = parts.slice(1).join(' ');
  return `${firstWord}ing${rest ? ` ${rest}` : ''}...`;
}
