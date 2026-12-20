import * as React from 'react';
import { cn } from 'cn';

// Adapted to antd's TextArea (D-060): as Input; the height follows the rows attribute, as in antd
function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex w-full rounded-md px-[11px] py-[2.8px] border border-input bg-background text-sm text-foreground transition-all outline-none placeholder:text-placeholder not-disabled:hover:border-primary-hover focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-outline disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled aria-invalid:border-destructive aria-invalid:not-disabled:hover:border-destructive-border-hover aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:ring-destructive-outline',
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
