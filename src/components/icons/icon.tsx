import React from 'react';
import { cn } from 'cn';
import type { ComponentPropsWithoutRef, ComponentType } from 'react';

export type IconSvgProps = ComponentPropsWithoutRef<'svg'>;

export type IconProps = IconSvgProps & {
  // The SVG to show: a component that renders an `svg` and passes the props it gets on to it. The SVG sizes itself,
  // usually 1em, and draws in `currentColor`.
  component: ComponentType<IconSvgProps>;
  // Rotates the icon continuously, as for a loading indicator.
  spin?: boolean;
};

// The layout antd's icon reset gave the span that wrapped an icon (Phase 5c, D-078): inline, on the text's baseline
// shifted down by an eighth of the font size, never shrunk in a flex row. The height is auto, so that the icon
// stretches in a flex row as the span did; the drawing (its viewBox) stays centered in the taller box. Padding is
// added to the size, as it was on the span.
export const iconClassName = 'box-content inline-block h-auto shrink-0 align-[-0.125em]';

// The attributes of an icon: one with an accessible name is an image, one without is decoration and hidden from
// assistive technology.
export function getIconSvgProps({
  className,
  spin = false,
  tabIndex,
  onClick,
  ...props
}: IconSvgProps & { spin?: boolean }) {
  const isNamed = props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined;
  return {
    role: isNamed ? 'img' : undefined,
    'aria-hidden': isNamed ? undefined : true,
    ...props,
    tabIndex: tabIndex ?? (onClick ? -1 : undefined),
    onClick,
    className: cn(iconClassName, spin && 'animate-spin', onClick && 'cursor-pointer', className)
  };
}

/*
 * The application's own SVG icons: renders the SVG component with the attributes of an icon (Phase 5, D-053; without
 * the span with antd's class names since Phase 5c, D-078). Tabler's icons are wrapped the same way in `icons.tsx`.
 */
export function Icon({ component: Component, ...props }: IconProps) {
  return <Component {...getIconSvgProps(props)} />;
}
