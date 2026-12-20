import * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import {
  IconAlertCircleFilled,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconInfoCircleFilled,
  IconLoader
} from '@tabler/icons-react';

// Adapted to antd's message (step 7): at the top center, 3 s, the light theme (the application has no dark mode,
// so next-themes is left out), antd's filled icons in the status colors, the overlay shadow and no border
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="top-center"
      duration={3000}
      className="toaster group"
      icons={{
        success: <IconCircleCheckFilled className="size-4 text-success" />,
        info: <IconInfoCircleFilled className="size-4 text-primary" />,
        warning: <IconAlertCircleFilled className="size-4 text-warning" />,
        error: <IconCircleXFilled className="size-4 text-destructive" />,
        loading: <IconLoader className="size-4 animate-spin text-primary" />
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'transparent',
          '--border-radius': 'var(--radius)'
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'cn-toast font-sans text-sm shadow-overlay! px-3! py-[9px]! gap-2!'
        }
      }}
      {...props}
    />
  );
};

export { Toaster };
