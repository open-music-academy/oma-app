import { cn } from 'cn';
import React, { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { IconChevronRight } from './icons/icons.tsx';
import { contentWidthClassName } from './utility-classes.ts';

// A box with a header (title and icon) above its content, which a click on the header shows and hides
// (`isCollapsible`); without a title and not collapsible, the content stands alone, with the icon beside it.
// `color` tints the header and a standalone content in one of the banner colors; `colorContentBorder` also gives the
// content below a header the color's border (the annotation plugin). `blockContent` keeps a standalone content a
// plain block, without the row of icon and children (the charts plugin).

export const COLLAPSIBLE_COLOR = {
  red: 'red',
  orange: 'orange',
  pink: 'pink',
  lila: 'lila',
  yellow: 'yellow',
  green: 'green',
  khaki: 'khaki',
  blue: 'blue'
} as const;

export type CollapsibleColor = (typeof COLLAPSIBLE_COLOR)[keyof typeof COLLAPSIBLE_COLOR];

// Border and background in the color (the music accentuation's editor shows them as choices)
export const COLLAPSIBLE_SURFACE_CLASSES: Record<CollapsibleColor, string> = {
  red: 'border-(--oma-banner-red-border) bg-(--oma-banner-red)',
  orange: 'border-(--oma-banner-orange-border) bg-(--oma-banner-orange)',
  pink: 'border-(--oma-banner-pink-border) bg-(--oma-banner-pink)',
  lila: 'border-(--oma-banner-lila-border) bg-(--oma-banner-lila)',
  yellow: 'border-(--oma-banner-yellow-border) bg-(--oma-banner-yellow)',
  green: 'border-(--oma-banner-green-border) bg-(--oma-banner-green)',
  khaki: 'border-(--oma-banner-khaki-border) bg-(--oma-banner-khaki)',
  blue: 'border-(--oma-banner-blue-border) bg-(--oma-banner-blue)'
};

const BORDER_CLASSES: Record<CollapsibleColor, string> = {
  red: 'border-(--oma-banner-red-border)',
  orange: 'border-(--oma-banner-orange-border)',
  pink: 'border-(--oma-banner-pink-border)',
  lila: 'border-(--oma-banner-lila-border)',
  yellow: 'border-(--oma-banner-yellow-border)',
  green: 'border-(--oma-banner-green-border)',
  khaki: 'border-(--oma-banner-khaki-border)',
  blue: 'border-(--oma-banner-blue-border)'
};

const DEFAULT_SURFACE_CLASSES = 'border-border-light bg-background-light';

type CollapsibleProps = {
  title?: ReactNode;
  icon?: ReactNode;
  color?: CollapsibleColor | null;
  colorContentBorder?: boolean;
  blockContent?: boolean;
  width?: number;
  children?: ReactNode;
  isCollapsible?: boolean;
  isCollapsed?: boolean;
};

export default function Collapsible({
  title = null,
  icon = null,
  color = null,
  colorContentBorder = false,
  blockContent = false,
  width = 100,
  children = null,
  isCollapsible = true,
  isCollapsed = true
}: CollapsibleProps) {
  const [isExpanded, setIsExpanded] = useState((isCollapsible && !isCollapsed) || !isCollapsed);

  const handleHeaderClick = () => {
    setIsExpanded(!isExpanded);
  };

  const renderIcon = ({ standalone }: { standalone: boolean }) => {
    if (!icon) {
      return null;
    }

    const iconClasses = cn('flex', standalone ? 'self-center text-[28px]' : 'text-[1.5em]');

    return <div className={iconClasses}>{icon}</div>;
  };

  const renderContent = ({ standalone }: { standalone: boolean }) => {
    const contentClasses = cn(
      'overflow-x-hidden border p-4',
      standalone
        ? [
            'rounded-md',
            blockContent ? 'block' : 'grid grid-flow-col items-center [justify-content:start] gap-content',
            color ? COLLAPSIBLE_SURFACE_CLASSES[color] : DEFAULT_SURFACE_CLASSES
          ]
        : ['rounded-b-md border-t-0', color && colorContentBorder ? BORDER_CLASSES[color] : 'border-border-light']
    );

    return (
      <div className={contentClasses}>
        {!!standalone && renderIcon({ standalone: true })}
        {children}
      </div>
    );
  };

  const headerClasses = cn(
    'grid grid-flow-col grid-cols-[auto_1fr_auto] items-center gap-control-wide overflow-x-hidden rounded-md border px-4 py-3 text-foreground no-underline',
    color ? COLLAPSIBLE_SURFACE_CLASSES[color] : DEFAULT_SURFACE_CLASSES,
    (isExpanded || (!isCollapsible && title)) && 'rounded-b-none'
  );

  return (
    <div className={cn(contentWidthClassName(width), 'mx-auto my-0')}>
      {!isCollapsible && !title && renderContent({ standalone: true })}

      {!isCollapsible && !!title && (
        <Fragment>
          <div className={headerClasses}>
            {renderIcon({ standalone: false })}
            {title}
          </div>
          {renderContent({ standalone: false })}
        </Fragment>
      )}

      {!!isCollapsible && (
        <Fragment>
          <a className={headerClasses} onClick={handleHeaderClick}>
            {renderIcon({ standalone: false })}
            {title}
            <IconChevronRight
              className={cn(
                'mr-0 ml-auto inline-block text-(length:--oma-font-size-sm) [transition:all_0.3s_ease]',
                isExpanded && '[transform:rotate(90deg)]'
              )}
            />
          </a>
          {!!isExpanded && renderContent({ standalone: false })}
        </Fragment>
      )}
    </div>
  );
}
