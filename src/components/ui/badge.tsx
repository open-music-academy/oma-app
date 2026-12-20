import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// Adapted to antd's Tag (D-060): 13.5 px text, 7 px padding, 6 px radius, a light background and border; the variants
// secondary and destructive are antd's blue and red tags, count is antd's Badge count
const badgeVariants = cva(
  'group/badge inline-flex h-[24.5px] w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-[7px] text-xs font-normal whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-primary-border has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!',
  {
    variants: {
      variant: {
        default: 'border-input bg-background-light text-foreground [a]:hover:text-primary-hover',
        secondary: 'border-primary-border bg-primary-background text-primary-dark [a]:hover:text-primary',
        destructive:
          'border-destructive-border bg-destructive-background text-destructive [a]:hover:text-destructive-hover',
        outline: 'border-input bg-background text-foreground [a]:hover:text-primary-hover',
        count:
          'h-[22px] min-w-[22px] rounded-full border-0 bg-destructive px-1.5 text-primary-foreground shadow-[0_0_0_1px_var(--color-background)]',
        ghost: 'hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50',
        link: 'text-primary underline-offset-4 hover:underline'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

function Badge({
  className,
  variant = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
