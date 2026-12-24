import { cn } from 'cn';
import React, { Children, isValidElement, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactElement, ReactNode } from 'react';
import { IconChevronRight } from './icons/icons.tsx';

/*
 * Collapsible panels with the props of antd's Collapse that the application uses (Phase 5, step 11), in the look of
 * shadcn/ui's Accordion as adapted to antd's (D-060). Not Radix's Accordion: Radix unmounts a closed panel's content,
 * antd renders it at the first opening and keeps it (a form, a player or an editor inside keeps its state). As in
 * antd, the header is an element with the role "button" (its extra part holds buttons), opened by a click or Enter,
 * and the arrow is decorative; with `collapsible: 'icon'` or `'header'` only the arrow or the header text toggles the
 * panel (the arrow then takes the header text as its name). In accordion mode one panel is open at a time, and the panels are tabs.
 * The parts are marked with data-slot (collapse, collapse-item, collapse-header, collapse-expand-icon,
 * collapse-header-text, collapse-extra, collapse-content, collapse-content-box) for the application's styles.
 * The application's own props: `headerAlign="center"` centers the arrow, text and extra part vertically (antd aligns
 * them at the top), `flushHeader` leaves out the header's padding, `flushContent` the content's padding at the sides
 * (the history panels), `headerVariant="light"` draws the header on the light background with rounded top corners
 * (the item panels).
 */

type CollapseKey = string | number;
type Collapsible = 'header' | 'icon' | 'disabled';

export type CollapseItem = {
  key?: CollapseKey;
  label?: ReactNode;
  children?: ReactNode;
  extra?: ReactNode;
  className?: string;
  collapsible?: Collapsible;
  showArrow?: boolean;
  forceRender?: boolean;
};

type ExpandIconProps = { isActive: boolean };

type CollapseProps = {
  items?: CollapseItem[];
  children?: ReactNode;
  activeKey?: CollapseKey | CollapseKey[];
  defaultActiveKey?: CollapseKey | CollapseKey[];
  onChange?: (keys: string[]) => void;
  accordion?: boolean;
  ghost?: boolean;
  size?: 'small' | 'middle';
  collapsible?: Collapsible;
  expandIconPosition?: 'start' | 'end';
  expandIcon?: (props: ExpandIconProps) => ReactNode;
  headerAlign?: 'start' | 'center';
  flushHeader?: boolean;
  flushContent?: boolean;
  headerVariant?: 'default' | 'light';
  className?: string;
  style?: CSSProperties;
};

type PanelProps = {
  header?: ReactNode;
  extra?: ReactNode;
  children?: ReactNode;
  className?: string;
  collapsible?: Collapsible;
  showArrow?: boolean;
  forceRender?: boolean;
};

// antd's former way of declaring panels as children (`<Collapse.Panel key header extra>`), still used in one place
function Panel(_props: PanelProps) {
  return null;
}

function toKeys(value: CollapseKey | CollapseKey[] | undefined) {
  if (value === undefined || value === null) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).map(String);
}

function itemsFromChildren(children: ReactNode): CollapseItem[] {
  return Children.toArray(children)
    .filter((child): child is ReactElement<PanelProps> => isValidElement(child) && child.type === Panel)
    .map((child, index) => {
      const { header, ...rest } = child.props;
      const key = child.key === null ? String(index) : String(child.key).replace(/^\.\$/, '');
      return { key, label: header, ...rest };
    });
}

const DURATION = 200;

// The content of one panel: rendered from its first opening on, hidden while closed; height and opacity animate as in antd
function PanelContent({
  id,
  role,
  isActive,
  forceRender,
  className,
  boxClassName,
  children
}: {
  id: string;
  role?: string;
  isActive: boolean;
  forceRender: boolean;
  className?: string;
  boxClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isRendered, setIsRendered] = useState(isActive || forceRender);
  const [isHidden, setIsHidden] = useState(!isActive);
  const wasActive = useRef(isActive);

  if ((isActive || forceRender) && !isRendered) {
    setIsRendered(true);
  }
  if (isActive && isHidden) {
    setIsHidden(false);
  }

  useLayoutEffect(() => {
    const element = ref.current;
    const hasChanged = wasActive.current !== isActive;
    wasActive.current = isActive;
    if (!hasChanged || !element) {
      return undefined;
    }
    const height = `${element.scrollHeight}px`;
    const frames = isActive
      ? [
          { height: '0px', opacity: 0 },
          { height, opacity: 1 }
        ]
      : [
          { height, opacity: 1 },
          { height: '0px', opacity: 0 }
        ];
    element.style.overflow = 'hidden';
    const animation = element.animate(frames, { duration: DURATION, easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' });
    animation.onfinish = () => {
      element.style.overflow = '';
      if (!isActive) {
        // At once, not with the next render: in the frame between, the panel would be open again without its animation
        element.hidden = true;
        setIsHidden(true);
      }
    };
    animation.oncancel = animation.onfinish;
    return () => animation.cancel();
  }, [isActive]);

  if (!isRendered) {
    return null;
  }

  return (
    <div
      ref={ref}
      id={id}
      role={role}
      data-slot="collapse-content"
      data-state={isActive ? 'open' : 'closed'}
      hidden={isHidden}
      className={cn('border-t border-input bg-background text-foreground', className)}
    >
      <div data-slot="collapse-content-box" data-slot-content className={cn('p-4', boxClassName)}>
        {children}
      </div>
    </div>
  );
}

function Collapse({
  items,
  children,
  activeKey,
  defaultActiveKey,
  onChange,
  accordion = false,
  ghost = false,
  size = 'middle',
  collapsible,
  expandIconPosition = 'start',
  expandIcon,
  headerAlign = 'start',
  flushHeader = false,
  flushContent = false,
  headerVariant = 'default',
  className,
  style
}: CollapseProps) {
  const baseId = useId();
  const [uncontrolledKeys, setUncontrolledKeys] = useState(() => toKeys(defaultActiveKey));
  const activeKeys = activeKey === undefined ? uncontrolledKeys : toKeys(activeKey);
  const isSmall = size === 'small';

  const toggle = (key: string) => {
    let newKeys: string[];
    if (accordion) {
      newKeys = activeKeys[0] === key ? [] : [key];
    } else {
      newKeys = activeKeys.includes(key) ? activeKeys.filter(k => k !== key) : [...activeKeys, key];
    }
    if (activeKey === undefined) {
      setUncontrolledKeys(newKeys);
    }
    onChange?.(newKeys);
  };

  const panels = items ?? itemsFromChildren(children);
  // Other children are rendered as they are inside the box, as antd's Collapse does with them
  const otherChildren = items
    ? null
    : Children.toArray(children).filter(child => !isValidElement(child) || child.type !== Panel);

  return (
    <div
      data-slot="collapse"
      role={accordion ? 'tablist' : undefined}
      className={cn(
        'text-sm text-foreground',
        ghost ? 'bg-transparent' : 'rounded-[10px] border border-input bg-black/2',
        className
      )}
      style={style}
    >
      {panels.map((item, index) => {
        const key = String(item.key ?? index);
        const isActive = accordion ? activeKeys[0] === key : activeKeys.includes(key);
        const itemCollapsible = item.collapsible ?? collapsible;
        const isDisabled = itemCollapsible === 'disabled';
        const contentId = `${baseId}-${key}`;
        const labelId = `${contentId}-label`;
        const isLast = index === panels.length - 1;

        const toggleProps = {
          role: accordion ? 'tab' : 'button',
          tabIndex: isDisabled ? -1 : 0,
          'aria-expanded': isActive,
          'aria-disabled': isDisabled,
          'aria-controls': contentId,
          onClick: () => !isDisabled && toggle(key),
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key === 'Enter' && !isDisabled) {
              toggle(key);
            }
          }
        };
        const isPartToggle = itemCollapsible === 'header' || itemCollapsible === 'icon';

        const icon = expandIcon ? (
          expandIcon({ isActive })
        ) : (
          <IconChevronRight
            className={cn('text-[13.5px] transition-transform duration-300', isActive && 'rotate-90')}
          />
        );

        return (
          <div
            key={key}
            data-slot="collapse-item"
            data-state={isActive ? 'open' : 'closed'}
            className={cn(!ghost && !isLast && 'border-b border-input', item.className)}
          >
            <div
              data-slot="collapse-header"
              className={cn(
                'relative flex flex-nowrap leading-[1.57] outline-none transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-border',
                headerAlign === 'center' ? 'items-center' : 'items-start',
                !flushHeader && (isSmall ? 'py-2 ps-2 pe-3' : 'px-4 py-3'),
                headerVariant === 'light' && 'rounded-t-md bg-background-light',
                isPartToggle ? 'cursor-default' : 'cursor-pointer',
                isDisabled && 'cursor-not-allowed text-disabled'
              )}
              {...(isPartToggle ? {} : toggleProps)}
            >
              {item.showArrow !== false && (
                <div
                  data-slot="collapse-expand-icon"
                  data-slot-content
                  className={cn(
                    'flex h-6 items-center',
                    expandIconPosition === 'end' ? 'order-1 ps-3' : 'pe-3',
                    isSmall && 'ms-1',
                    isPartToggle && 'cursor-pointer'
                  )}
                  {...(isPartToggle ? toggleProps : {})}
                  {...(itemCollapsible === 'icon' ? { 'aria-labelledby': labelId } : {})}
                >
                  {icon}
                </div>
              )}
              <span
                id={labelId}
                data-slot="collapse-header-text"
                data-slot-content
                className={cn('me-auto', itemCollapsible === 'header' ? 'flex-none cursor-pointer' : 'flex-auto')}
                {...(itemCollapsible === 'header' ? toggleProps : {})}
              >
                {item.label}
              </span>
              {item.extra !== null && item.extra !== undefined && typeof item.extra !== 'boolean' && (
                <div data-slot="collapse-extra" data-slot-content>
                  {item.extra}
                </div>
              )}
            </div>
            <PanelContent
              id={contentId}
              role={accordion ? 'tabpanel' : undefined}
              isActive={isActive}
              forceRender={item.forceRender ?? false}
              className={cn(ghost && 'border-0 bg-transparent', !ghost && isLast && 'rounded-b-[10px]')}
              boxClassName={cn(isSmall && 'p-3', ghost && 'py-3', flushContent && 'px-0')}
            >
              {item.children}
            </PanelContent>
          </div>
        );
      })}
      {otherChildren}
    </div>
  );
}

Collapse.Panel = Panel;

export { Collapse };
