'use client';

import * as React from 'react';
import { cn } from 'cn';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

function RadioGroup({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn('grid w-full gap-2', className)} {...props} />;
}

// The look of a radio, also used by a radio outside a group (src/components/radio.tsx, Phase 5, step 9)
const radioGroupItemClassName =
  'group/radio-group-item peer relative flex aspect-square size-[17.5px] shrink-0 cursor-pointer rounded-full border border-input bg-background outline-none after:absolute after:-inset-x-3 after:-inset-y-2 not-disabled:hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-border disabled:cursor-not-allowed disabled:border-border disabled:bg-transparent aria-invalid:border-destructive aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary';

function RadioDot() {
  return (
    <span className="absolute top-1/2 left-1/2 size-[7.5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground" />
  );
}

// Adapted to antd's Radio (D-060): 17.5 px with a 7.5 px dot, hover border, focus outline, disabled look
function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(radioGroupItemClassName, className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="flex size-full items-center justify-center"
      >
        <RadioDot />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

export { RadioDot, RadioGroup, RadioGroupItem, radioGroupItemClassName };
