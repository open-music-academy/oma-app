import * as React from 'react';
import { cn } from 'cn';
import { Switch as SwitchPrimitive } from 'radix-ui';

// Adapted to antd's Switch (D-060): 48.66 × 24.33 px (antd's sizes for the font size 15.5 px), 20.33 px handle with
// shadow, unchecked color and hover colors, focus outline; children are rendered in the track (antd's checkedChildren,
// Phase 5, step 9)
function Switch({
  className,
  size = 'default',
  children,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: 'sm' | 'default';
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'peer group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full border-0 px-[2px] transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-border data-[size=default]:h-[24.33px] data-[size=default]:w-[48.66px] data-[size=sm]:h-4 data-[size=sm]:w-7 data-checked:bg-primary data-checked:not-data-disabled:hover:bg-primary-hover data-unchecked:bg-black/25 data-unchecked:not-data-disabled:hover:bg-black/45 data-disabled:cursor-not-allowed data-disabled:opacity-65',
        className
      )}
      {...props}
    >
      {children}
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rounded-full bg-background shadow-[0_2px_4px_0_rgba(0,35,11,0.2)] ring-0 transition-transform group-data-[size=default]/switch:size-[20.33px] group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[24.33px] group-data-[size=sm]/switch:data-checked:translate-x-3 dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 dark:data-unchecked:bg-foreground"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
