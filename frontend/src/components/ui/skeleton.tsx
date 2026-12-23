import { SKELETON_LINE_WIDTHS } from '@/constants';
import { cn } from '@/lib';
import type {
  SkeletonBadgeProps,
  SkeletonBlockProps,
  SkeletonCircleProps,
  SkeletonProps,
  SkeletonRowProps,
  SkeletonTextProps,
} from '@/types';

export type { SkeletonProps };

function Skeleton({ className, shimmer = true, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        'rounded-md bg-secondary/80',
        shimmer ? 'animate-shimmer' : 'animate-pulse bg-secondary',
        className
      )}
      {...props}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className,
  lineHeight = 'h-3.5',
}: SkeletonTextProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(lineHeight, SKELETON_LINE_WIDTHS[i % SKELETON_LINE_WIDTHS.length])}
        />
      ))}
    </div>
  );
}

export function SkeletonCircle({ size = 'w-9 h-9', className }: SkeletonCircleProps) {
  return <Skeleton className={cn('rounded-full shrink-0', size, className)} />;
}

export function SkeletonBadge({ width = 'w-20', className }: SkeletonBadgeProps) {
  return <Skeleton className={cn('h-5 rounded-md shrink-0', width, className)} />;
}

export function SkeletonBlock({
  height = 'h-10',
  width = 'w-full',
  radius = 'rounded-lg',
  className,
}: SkeletonBlockProps) {
  return <Skeleton className={cn(height, width, radius, className)} />;
}

export function SkeletonRow({ cols = 4, className }: SkeletonRowProps) {
  return (
    <div className={cn('flex items-center gap-4 py-3.5 px-4 border-b border-border/60', className)}>
      <SkeletonCircle size="w-7 h-7" />
      <div className="flex-1 space-y-1">
        <Skeleton className="h-4 w-[45%]" />
        <Skeleton className="h-3 w-[25%]" />
      </div>
      {Array.from({ length: cols - 1 }).map((_, i) => (
        <SkeletonBadge key={i} width={i % 2 === 0 ? 'w-16' : 'w-24'} />
      ))}
    </div>
  );
}

export { Skeleton };
