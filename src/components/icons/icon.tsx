import React from 'react';
import { cn } from 'cn';
import type { ComponentProps, ComponentType } from 'react';

export type IconProps = Omit<ComponentProps<'span'>, 'children'> & {
  // The SVG to show. It sizes itself, usually 1em, and draws in `currentColor`.
  component: ComponentType;
  // Rotates the icon continuously, as for a loading indicator.
  spin?: boolean;
};

/*
 * The application's icon, in place of antd's `Icon` (Phase 5, D-053): a span with the role `img` around an SVG
 * component, in the current text color. An icon that should be announced gets an `aria-label`.
 *
 * The span keeps antd's class names (`anticon`, `anticon-spin`) until antd is removed (Phase 5, step 14): antd's
 * components style the icons inside them by these classes (spacing in buttons, menus and text fields), and antd's
 * global icon styles apply to them. The Tailwind classes repeat those global styles; being in a cascade layer, they
 * only take effect once antd's styles are gone.
 */
export function Icon({ component: Component, className, spin = false, tabIndex, onClick, ...props }: IconProps) {
  return (
    <span
      role="img"
      {...props}
      tabIndex={tabIndex ?? (onClick ? -1 : undefined)}
      onClick={onClick}
      className={cn(
        'anticon inline-flex items-center align-[-0.125em] leading-[0] not-italic text-center normal-case',
        '[&>*]:leading-none [&_svg]:inline-block [&[tabindex]]:cursor-pointer',
        spin && 'anticon-spin inline-block animate-spin',
        className
      )}
    >
      <Component />
    </span>
  );
}
