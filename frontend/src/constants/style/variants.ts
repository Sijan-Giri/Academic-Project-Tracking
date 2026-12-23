import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]',
  {
    variants: {
      variant: {
        default: 'btn-primary',
        destructive: 'badge-danger hover:opacity-90',
        outline: 'border border-border bg-card text-foreground hover:bg-secondary shadow-xs',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'text-muted-foreground hover:text-foreground hover:bg-secondary',
        link: 'text-accent-brand underline-offset-4 hover:underline',
        success: 'badge-success hover:opacity-90',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-12 rounded-lg px-8 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'badge-brand',
        secondary: 'badge-muted',
        destructive: 'badge-danger',
        outline: 'border-border text-foreground',
        success: 'badge-success',
        warning: 'badge-warning',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export const alertVariants = cva(
  'relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground',
  {
    variants: {
      variant: {
        default: 'bg-white/5 border-border text-foreground',
        destructive: 'border-red-500/50 bg-red-500/10 text-danger dark:border-red-500 [&>svg]:text-danger',
        warning: 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400 [&>svg]:text-yellow-400',
        success: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400 [&>svg]:text-emerald-400',
        info: 'border-indigo-500/50 bg-indigo-500/10 text-brand [&>svg]:text-brand',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export const labelVariants = cva(
  'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-foreground'
);
