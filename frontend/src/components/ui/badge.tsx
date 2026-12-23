import { badgeVariants } from '@/constants';
import { cn } from '@/lib';
import type { BadgeProps } from '@/types';

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
export type { BadgeProps };
