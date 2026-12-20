import * as React from 'react';
import { cn } from 'cn';

// shadcn/ui's look (Phase 5, step 12, D-068), as generated, with these changes: the header has antd's light
// background and its short vertical separators between header cells, in the light border color (`data-no-separator`
// leaves one out; `--table-separator-height` on the table sets their height, 1.6em by default); the
// container takes its own class name and style (the data table's scrolling body sets a height on it, so that a
// sticky header sticks there); header and body cells wrap their text, as in antd (the application's tables give
// narrow widths to columns with long titles and hold titles, messages and lists)
function Table({
  className,
  containerClassName,
  containerStyle,
  ...props
}: React.ComponentProps<'table'> & { containerClassName?: string; containerStyle?: React.CSSProperties }) {
  return (
    <div
      data-slot="table-container"
      className={cn('relative w-full overflow-x-auto', containerClassName)}
      style={containerStyle}
    >
      <table data-slot="table" className={cn('w-full caption-bottom text-sm', className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn('bg-background-light [&_tr]:border-b', className)} {...props} />;
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('border-t bg-muted/50 font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted',
        className
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "relative h-10 px-2 text-left align-middle font-medium text-foreground not-last:not-data-no-separator:before:absolute not-last:not-data-no-separator:before:top-1/2 not-last:not-data-no-separator:before:right-0 not-last:not-data-no-separator:before:h-[var(--table-separator-height,1.6em)] not-last:not-data-no-separator:before:w-px not-last:not-data-no-separator:before:-translate-y-1/2 not-last:not-data-no-separator:before:bg-border-light not-last:not-data-no-separator:before:content-[''] [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return (
    <td data-slot="table-cell" className={cn('p-2 align-middle [&:has([role=checkbox])]:pr-0', className)} {...props} />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return (
    <caption data-slot="table-caption" className={cn('mt-4 text-sm text-muted-foreground', className)} {...props} />
  );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
