import { cn } from 'cn';
import React, { Children, isValidElement, useEffect, useState } from 'react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';

/*
 * A table of labeled values with the props of antd's Descriptions that the application uses (Phase 5, step 11): the
 * bordered, small variant with labels on a light background, the number of columns per breakpoint (antd's: xs below
 * 576 px, sm, md from 768, lg from 992, xl from 1200, xxl from 1600 px).
 */

type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

type ItemProps = { label?: ReactNode; children?: ReactNode };

type DescriptionsProps = {
  column?: number | Partial<Record<Breakpoint, number>>;
  bordered?: boolean;
  size?: 'small' | 'default';
  style?: CSSProperties;
  className?: string;
  children?: ReactNode;
};

const BREAKPOINTS: [Breakpoint, number][] = [
  ['xxl', 1600],
  ['xl', 1200],
  ['lg', 992],
  ['md', 768],
  ['sm', 576],
  ['xs', 0]
];

function Item(_props: ItemProps) {
  return null;
}

function useBreakpoint(): Breakpoint {
  // On the server and before the first effect, the widest breakpoint, as antd renders it
  const [breakpoint, setBreakpoint] = useState<Breakpoint>('xxl');
  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      setBreakpoint((BREAKPOINTS.find(([, min]) => width >= min) ?? BREAKPOINTS[5])[0]);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return breakpoint;
}

function resolveColumns(column: DescriptionsProps['column'], breakpoint: Breakpoint) {
  if (typeof column === 'number') {
    return column;
  }
  const index = BREAKPOINTS.findIndex(([name]) => name === breakpoint);
  for (const [name] of BREAKPOINTS.slice(index)) {
    if (column?.[name]) {
      return column[name];
    }
  }
  return 3;
}

function Descriptions({
  column = 3,
  bordered = false,
  size = 'default',
  style,
  className,
  children
}: DescriptionsProps) {
  const breakpoint = useBreakpoint();
  const columns = resolveColumns(column, breakpoint) ?? 3;
  const items = Children.toArray(children).filter((child): child is ReactElement<ItemProps> => isValidElement(child));
  const rows: ReactElement<ItemProps>[][] = [];
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns));
  }
  const cell = size === 'small' ? 'px-4 py-2' : 'px-6 py-4';
  return (
    <div data-slot="descriptions" className={cn('text-sm text-foreground', className)} style={style}>
      <div className={cn(bordered && 'overflow-hidden rounded-lg border border-[rgba(25,25,25,0.1)]')}>
        <table className="w-full table-auto border-collapse">
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className={cn(bordered && 'not-last:border-b not-last:border-[rgba(25,25,25,0.1)]')}>
                {row.map((item, index) => (
                  <React.Fragment key={item.key ?? index}>
                    <th
                      data-slot-content
                      className={cn(
                        'text-start font-normal text-foreground',
                        bordered ? cn(cell, 'border-e border-[rgba(25,25,25,0.1)] bg-black/2') : 'pe-2 pb-4'
                      )}
                    >
                      {item.props.label}
                    </th>
                    <td
                      data-slot-content
                      colSpan={index === row.length - 1 ? (columns - row.length) * 2 + 1 : 1}
                      className={cn(
                        'break-words',
                        bordered ? cn(cell, 'not-last:border-e not-last:border-[rgba(25,25,25,0.1)]') : 'pb-4'
                      )}
                    >
                      {item.props.children}
                    </td>
                  </React.Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

Descriptions.Item = Item;

export { Descriptions };
