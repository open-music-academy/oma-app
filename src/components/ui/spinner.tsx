import * as React from 'react';
import { cn } from 'cn';
import { IconLoader } from '@tabler/icons-react';

// Adapted to antd's Spin (D-060): the primary color
function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <IconLoader
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={cn('size-4 animate-spin text-primary', className)}
      {...props}
    />
  );
}

export { Spinner };
