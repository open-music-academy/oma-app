import * as React from 'react';
import { cn } from 'cn';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { IconCheck } from '@tabler/icons-react';

// Adapted to antd's Checkbox (D-060): radius, hover border, focus outline, disabled look; the indeterminate state
// shows antd's filled square on a white box (Phase 5, step 9)
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'group/checkbox peer relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-input bg-background transition-colors outline-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 not-disabled:hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-border disabled:cursor-not-allowed disabled:border-border disabled:bg-transparent aria-invalid:border-destructive aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary data-[state=indeterminate]:border-input data-[state=indeterminate]:not-disabled:hover:border-primary',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none [&>svg]:size-3 [&>svg]:stroke-3"
      >
        <IconCheck className="group-data-[state=indeterminate]/checkbox:hidden" />
        <span className="hidden size-2 bg-primary group-data-[state=indeterminate]/checkbox:block group-disabled/checkbox:bg-black/25" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
