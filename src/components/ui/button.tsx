import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// Adapted to antd's buttons (D-060): variants default = antd's primary, outline = antd's default, ghost = antd's
// text, destructive = antd's danger, destructive-solid = antd's primary danger, field = the application's own (an
// outline button that looks like a field and opens a popover: only its border reacts to the pointer), link-destructive
// = the application's own (a link in the error color, the delete button); antd's heights, padding, radii,
// shadows, hover and disabled colors; the background fills the border box, as in antd. Icons are 1em large, in the
// button's font size, as in antd (step 5); the rule sizes Tabler's icons only, the application's own SVG icons keep
// their sizes (Phase 5c, D-078); the HTML type is "button" unless given, as in antd (a native button would
// submit its form).
const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-transparent text-sm font-normal whitespace-nowrap transition-all outline-none select-none focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-primary-border disabled:cursor-not-allowed disabled:border-border disabled:bg-transparent disabled:text-disabled disabled:shadow-none aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>svg.tabler-icon:not([class*='size-'])]:size-[1em]",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_2px_0_var(--color-primary-outline)] not-disabled:hover:bg-primary-hover',
        outline:
          'border-border bg-background text-foreground shadow-[0_2px_0_rgba(0,0,0,0.02)] not-disabled:hover:border-primary-hover not-disabled:hover:text-primary-hover aria-expanded:border-primary-hover aria-expanded:text-primary-hover',
        field:
          'border-border bg-background text-foreground shadow-[0_2px_0_rgba(0,0,0,0.02)] not-disabled:hover:border-primary-hover aria-expanded:border-primary-hover',
        secondary: 'bg-item-hover text-foreground not-disabled:hover:bg-black/6 aria-expanded:bg-black/6',
        ghost: 'text-foreground disabled:border-transparent not-disabled:hover:bg-black/6 aria-expanded:bg-black/6',
        'destructive-solid':
          'bg-destructive text-primary-foreground shadow-[0_2px_0_var(--color-destructive-outline)] focus-visible:outline-destructive-border not-disabled:hover:bg-destructive-hover',
        destructive:
          'border-destructive bg-background text-destructive shadow-[0_2px_0_var(--color-destructive-outline)] focus-visible:outline-destructive-border not-disabled:hover:border-destructive-border-hover not-disabled:hover:text-destructive-hover',
        link: 'text-foreground disabled:border-transparent',
        'link-destructive': 'text-destructive disabled:border-transparent not-disabled:hovered:text-[#ef4619]'
      },
      size: {
        default: 'h-8 px-[15px]',
        xs: 'h-6 gap-1 rounded-sm px-[7px] text-xs',
        sm: 'h-6 rounded-sm px-[7px]',
        lg: 'h-10 rounded-xl px-[15px] text-lg',
        icon: 'size-8',
        'icon-xs': 'size-6 rounded-sm text-xs',
        'icon-sm': 'size-6 rounded-sm',
        'icon-lg': 'size-10 rounded-xl'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
