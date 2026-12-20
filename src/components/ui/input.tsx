import * as React from 'react';
import { cn } from 'cn';

// Adapted to antd's Input (D-060): padding, placeholder, hover and focus colors, 2 px focus halo, disabled look
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-8 w-full min-w-0 rounded-md px-[11px] py-1 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground border border-input bg-background text-sm text-foreground transition-all outline-none placeholder:text-placeholder not-disabled:hover:border-primary-hover focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-outline disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled aria-invalid:border-destructive aria-invalid:not-disabled:hover:border-destructive-border-hover aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:ring-destructive-outline',
        className
      )}
      {...props}
    />
  );
}

export { Input };
