import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import { buttonVariants } from '@/constants';
import { cn } from '@/lib/utils';
import type { IMasterButtonProps } from '@/types';

export { buttonVariants };
export type { IMasterButtonProps };

const MasterButton = React.forwardRef<HTMLButtonElement, IMasterButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      isLoading = false,
      loadingText,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isPending = loading || isLoading;

    if (asChild) {
      const Comp = Slot;
      return (
        <Comp
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        >
          {children}
        </Comp>
      );
    }

    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isPending}
        {...props}
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" />
            {loadingText || children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

MasterButton.displayName = "MasterButton";

export default MasterButton;
export { MasterButton };
