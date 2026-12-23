'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Accordion as AccordionPrimitive } from 'radix-ui';
import { IconChevronRight } from '@tabler/icons-react';

// Adapted to antd's Collapse (D-060): a bordered box on a light background, items 12 × 16 px padded with the arrow on
// the left, the open content on white. The content's inner box keeps its own height (Phase 5a fixes): shadcn/ui pinned
// it to Radix' measured height, which came out too small and cut off the bottom; the animation runs on the outer box

function Accordion({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn('flex w-full flex-col overflow-hidden rounded-xl border border-input bg-black/2', className)}
      {...props}
    />
  );
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn('not-last:border-b not-last:border-input', className)}
      {...props}
    />
  );
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group/accordion-trigger relative flex flex-1 cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm font-normal text-foreground transition-all outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-border disabled:pointer-events-none disabled:text-disabled **:data-[slot=accordion-trigger-icon]:size-5 **:data-[slot=accordion-trigger-icon]:stroke-[1.5]',
          className
        )}
        {...props}
      >
        <IconChevronRight
          data-slot="accordion-trigger-icon"
          className="pointer-events-none shrink-0 transition-transform group-aria-expanded/accordion-trigger:rotate-90"
        />
        {children}
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="overflow-hidden border-t border-input bg-background text-sm data-open:animate-accordion-down data-closed:animate-accordion-up"
      {...props}
    >
      <div
        className={cn(
          'p-4 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4',
          className
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
