import { Loader2 } from 'lucide-react';
import { SPINNER_SIZE_MAP } from '@/constants';
import { cn } from '@/lib';
import type { SpinnerProps } from '@/types';

export default function Spinner({ size = 'md', className, message }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <Loader2 className={cn('animate-spin text-brand', SPINNER_SIZE_MAP[size], className)} />
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}

export { Spinner };
