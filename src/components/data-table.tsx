import { cn } from 'cn';
import React, { useState } from 'react';
import { Spin } from './spin.tsx';
import { Button } from './ui/button.tsx';
import { Checkbox } from './ui/checkbox.tsx';
import { useTranslation } from 'react-i18next';
import type { CSSProperties, ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select.tsx';
import {
  ArrowDownIcon,
  ArrowsDownUpIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon
} from './icons/icons.tsx';
import {
  createPaginatedRowModel,
  createSortedRowModel,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable
} from '@tanstack/react-table';
import type {
  Column,
  ColumnDef,
  ExpandedState,
  Header,
  PaginationState,
  Row,
  RowData,
  RowSelectionState,
  SortingState,
  Updater
} from '@tanstack/react-table';

/*
 * A table with TanStack Table (D-055) in shadcn/ui's Data Table look (Phase 5, step 12, D-068), in place of antd's
 * Table. Columns are TanStack's own column definitions; what antd's columns said about the layout goes into `meta`.
 * A column sorts by clicking its header when it has an accessor and names a `sortFn` (the registered `text` and
 * `basic`, or a function); the cycle is ascending, descending, unsorted, as in antd, and the header announces it with
 * `aria-sort`. Pagination is controlled by the caller (the page is kept in the address); with `total` the data is
 * one page delivered by the server. Selected rows are given and reported as row ids (`getRowId`).
 */

export type DataTableColumnMeta = {
  align?: 'left' | 'center' | 'right';
  width?: number | string;
  // For the header and the body cells
  className?: string;
  // The column (or a column group) is hidden on screens narrower than this breakpoint (antd's `responsive`)
  minScreen?: keyof typeof HIDDEN_BELOW;
};

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowExpandingFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { text: sortFn_text, basic: sortFn_basic },
  columnMeta: {} as DataTableColumnMeta
});

export type DataTableFeatures = typeof features;
export type DataTableColumn<TData extends RowData> = ColumnDef<DataTableFeatures, TData>;
type DataTableRow<TData extends RowData> = Row<DataTableFeatures, TData>;

// antd's breakpoints
const HIDDEN_BELOW = { sm: 'max-[575.98px]:hidden', md: 'max-[767.98px]:hidden', lg: 'max-[991.98px]:hidden' };
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };
const DEFAULT_PAGE_SIZES = [10, 20, 50, 100];
const GROUPED_HEADER_STYLE = { '--table-separator-height': '80%' } as CSSProperties;

export type DataTablePagination = {
  // 1-based, as in the application's addresses
  page: number;
  pageSize: number;
  onChange: (page: number, pageSize: number) => void;
  // The number of all rows when `data` is only the current page, delivered by the server
  total?: number;
  // Shown at the left of the page controls
  showTotal?: (total: number) => ReactNode;
};

export type DataTableRowSelection = {
  selectedRowIds: readonly string[];
  onChange: (selectedRowIds: string[]) => void;
  // Keeps the ids of selected rows that are no longer in the data (filtered out), as antd's `preserveSelectedRowKeys`
  preserveSelected?: boolean;
};

type DataTableProps<TData extends RowData> = {
  columns: DataTableColumn<TData>[];
  data: TData[];
  getRowId?: (row: TData, index: number) => string;
  initialSorting?: SortingState;
  // Controlled pages; 'local': pages of 10 rows kept by the table itself (antd's default); none: all rows
  pagination?: DataTablePagination | 'local';
  rowSelection?: DataTableRowSelection;
  // A row that can expand gets a button in a first column; its content is shown in a row below it
  renderExpandedRow?: (row: TData) => ReactNode;
  canExpandRow?: (row: TData) => boolean;
  loading?: boolean;
  // Shows the loading indicator only if loading takes longer than this (ms)
  loadingDelay?: number;
  emptyText?: ReactNode;
  rowClassName?: (row: TData) => string | undefined;
  onRowClick?: (row: TData) => void;
  onRowDoubleClick?: (row: TData) => void;
  // The table, header included, scrolls within this height; the header stays on top
  maxHeight?: number | string;
  // Column widths from `meta.width` and equal shares of the rest, whatever the content (antd's layout for `ellipsis`)
  fixedLayout?: boolean;
  className?: string;
};

const alwaysTrue = () => true;

/*
 * A column's header or cell: a value, or a function of its context that is called, not rendered as a component.
 * TanStack's FlexRender renders a function as a component; the application builds its columns in every render, so
 * each render would bring a new component type and remount the cell's content (a text field would lose its focus
 * after every key, a search field its results). Called like antd's `render`, cell functions must not use hooks.
 */
function renderTemplate<TContext>(template: unknown, context: TContext): ReactNode {
  return typeof template === 'function'
    ? (template as (context: TContext) => ReactNode)(context)
    : (template as ReactNode);
}

function applyUpdater<T>(updater: Updater<T>, oldValue: T): T {
  return typeof updater === 'function' ? (updater as (old: T) => T)(oldValue) : updater;
}

// A column in a hidden group is hidden with it
function getColumnClassName<TData extends RowData>(column: Column<DataTableFeatures, TData, unknown>) {
  const meta = column.columnDef.meta;
  const minScreen = meta?.minScreen ?? column.parent?.columnDef.meta?.minScreen;
  return cn(meta?.align && ALIGN[meta.align], minScreen && HIDDEN_BELOW[minScreen], meta?.className);
}

function getMetaStyle(meta: DataTableColumnMeta | undefined): CSSProperties | undefined {
  return meta?.width === undefined ? undefined : { width: meta.width };
}

function SortIcon({ direction }: { direction: false | 'asc' | 'desc' }) {
  if (direction === 'asc') {
    return <ArrowUpIcon className="shrink-0" />;
  }
  if (direction === 'desc') {
    return <ArrowDownIcon className="shrink-0" />;
  }
  return <ArrowsDownUpIcon className="shrink-0 text-muted-foreground" />;
}

function HeaderCell<TData extends RowData>({
  header,
  rowSpan
}: {
  header: Header<DataTableFeatures, TData, unknown>;
  rowSpan: number;
}) {
  const { column } = header;
  const meta = column.columnDef.meta;
  // A placeholder (a column that is not in a group, drawn in the top row) has the column's header as sub-header
  const isGroup = !header.isPlaceholder && header.subHeaders.length > 0;
  const content = renderTemplate(column.columnDef.header, header.getContext());

  // Only columns that name a sort function sort by their header (TanStack's default column sets 'auto'); other
  // columns have an accessor for their value only, and tables with their own sorting control name none
  if (!column.getCanSort() || column.columnDef.sortFn === 'auto') {
    return (
      <TableHead
        colSpan={header.colSpan}
        rowSpan={rowSpan}
        style={getMetaStyle(meta)}
        className={cn(getColumnClassName(column), isGroup && 'border-b border-border-light text-center')}
      >
        {content}
      </TableHead>
    );
  }

  const direction = column.getIsSorted();
  const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;
  const ariaSort = direction ? ARIA_SORT[direction] : undefined;
  // The whole cell sorts (the e2e tests click the header's middle); the button inside gives keyboard access, and its
  // click bubbles up to the cell
  return (
    <TableHead
      colSpan={header.colSpan}
      rowSpan={rowSpan}
      aria-sort={ariaSort}
      style={getMetaStyle(meta)}
      className={cn('cursor-pointer select-none', getColumnClassName(column))}
      onClick={column.getToggleSortingHandler()}
    >
      <button
        type="button"
        className={cn(
          '-mx-2 inline-flex min-h-8 max-w-[calc(100%+1rem)] text-start cursor-pointer items-center gap-1.5 rounded-md px-2 font-medium outline-none hover:bg-black/6 focus-visible:ring-2 focus-visible:ring-primary-outline',
          meta?.align === 'right' && 'flex-row-reverse'
        )}
      >
        <span className="min-w-0">{content}</span>
        <SortIcon direction={direction} />
      </button>
    </TableHead>
  );
}

function TableHeaderRows<TData extends RowData>({
  headerGroups,
  leadingCells
}: {
  headerGroups: { id: string; headers: Header<DataTableFeatures, TData, unknown>[] }[];
  leadingCells: ReactNode;
}) {
  // A column that is not in a group spans all header rows: it is drawn where it first appears (as a placeholder in
  // the top row) and left out below
  const drawnColumnIds = new Set<string>();
  return headerGroups.map((headerGroup, rowIndex) => (
    <TableRow key={headerGroup.id} className="hover:bg-transparent">
      {rowIndex === 0 && leadingCells}
      {headerGroup.headers.map(header => {
        if (drawnColumnIds.has(header.column.id)) {
          return null;
        }
        drawnColumnIds.add(header.column.id);
        const rowSpan = header.isPlaceholder ? headerGroups.length - rowIndex : 1;
        return <HeaderCell key={header.id} header={header} rowSpan={rowSpan} />;
      })}
    </TableRow>
  ));
}

function DataTablePaginationBar({
  pagination,
  pageCount,
  rowCount,
  selectedCount,
  hasSelection
}: {
  pagination: DataTablePagination;
  pageCount: number;
  rowCount: number;
  selectedCount: number;
  hasSelection: boolean;
}) {
  const { t } = useTranslation('dataTable');
  const { page, pageSize, onChange, showTotal } = pagination;
  const pageSizes = DEFAULT_PAGE_SIZES.includes(pageSize)
    ? DEFAULT_PAGE_SIZES
    : [...DEFAULT_PAGE_SIZES, pageSize].sort((a, b) => a - b);

  const goTo = (newPage: number) => onChange(Math.min(Math.max(newPage, 1), pageCount), pageSize);
  const pageButton = (label: string, target: number, isDisabled: boolean, icon: ReactNode, className?: string) => (
    <Button
      variant="outline"
      size="icon"
      className={className}
      aria-label={label}
      title={label}
      disabled={isDisabled}
      onClick={() => goTo(target)}
    >
      {icon}
    </Button>
  );

  return (
    <div data-slot="data-table-pagination" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <div className="flex-1 text-sm text-nowrap text-muted-foreground">
        {!!hasSelection && t('selectedRows', { selectedCount, rowCount })}
        {!hasSelection && showTotal?.(rowCount)}
      </div>
      <div className="ms-auto flex flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8">
        <div className="flex items-center gap-2">
          <p className="m-0 text-sm font-medium text-nowrap">{t('rowsPerPage')}</p>
          <Select value={String(pageSize)} onValueChange={value => onChange(1, Number(value))}>
            <SelectTrigger aria-label={t('rowsPerPage')} className="w-[76px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizes.map(size => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {/* The page number and its buttons stay on one line when the bar wraps */}
        <div className="flex items-center gap-x-6 lg:gap-x-8">
          <div className="text-sm font-medium text-nowrap">{t('pageOfPages', { page, pageCount })}</div>
          <div className="flex items-center gap-2">
            {pageButton(t('firstPage'), 1, page <= 1, <ChevronsLeftIcon />, 'max-lg:hidden')}
            {pageButton(t('previousPage'), page - 1, page <= 1, <ChevronLeftIcon />)}
            {pageButton(t('nextPage'), page + 1, page >= pageCount, <ChevronRightIcon />)}
            {pageButton(t('lastPage'), pageCount, page >= pageCount, <ChevronsRightIcon />, 'max-lg:hidden')}
          </div>
        </div>
      </div>
    </div>
  );
}

const NO_SORTING: SortingState = [];

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  initialSorting = NO_SORTING,
  pagination: paginationProp,
  rowSelection,
  renderExpandedRow,
  canExpandRow = alwaysTrue,
  loading = false,
  loadingDelay = 0,
  emptyText,
  rowClassName,
  onRowClick,
  onRowDoubleClick,
  maxHeight,
  fixedLayout = false,
  className
}: DataTableProps<TData>) {
  const { t } = useTranslation('dataTable');
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [localPaging, setLocalPaging] = useState({ page: 1, pageSize: DEFAULT_PAGE_SIZES[0] });

  const pagination =
    paginationProp === 'local'
      ? { ...localPaging, onChange: (newPage: number, pageSize: number) => setLocalPaging({ page: newPage, pageSize }) }
      : paginationProp;

  const rowCount = pagination?.total ?? data.length;
  const pageCount = pagination ? Math.max(1, Math.ceil(rowCount / pagination.pageSize)) : 1;
  // A page beyond the last one (the rows were filtered) shows the last page, as in antd
  const page = pagination ? Math.min(pagination.page, pageCount) : 1;
  const paginationState: PaginationState = pagination
    ? { pageIndex: page - 1, pageSize: pagination.pageSize }
    : { pageIndex: 0, pageSize: data.length || 1 };
  const rowSelectionState: RowSelectionState = Object.fromEntries(
    (rowSelection?.selectedRowIds || []).map(id => [id, true])
  );

  const table = useTable({
    features,
    columns,
    data,
    getRowId,
    state: { sorting, pagination: paginationState, rowSelection: rowSelectionState, expanded },
    onSortingChange: setSorting,
    sortDescFirst: false,
    enableMultiSort: false,
    // Without pagination all rows are shown; with a total the server has already cut out the page
    manualPagination: !pagination || pagination.total !== undefined,
    rowCount,
    autoResetPageIndex: false,
    onPaginationChange: updater => {
      if (pagination) {
        const { pageIndex, pageSize } = applyUpdater(updater, paginationState);
        pagination.onChange(pageIndex + 1, pageSize);
      }
    },
    enableRowSelection: !!rowSelection,
    onRowSelectionChange: updater => {
      const newState = applyUpdater(updater, rowSelectionState);
      const rowIds = new Set(table.getCoreRowModel().rows.map(row => row.id));
      rowSelection?.onChange(
        Object.keys(newState).filter(id => newState[id] && (rowSelection.preserveSelected || rowIds.has(id)))
      );
    },
    getRowCanExpand: row => !!renderExpandedRow && canExpandRow(row.original),
    onExpandedChange: setExpanded
  });

  const leafColumns = table.getAllLeafColumns();
  const columnCount = leafColumns.length + (rowSelection ? 1 : 0) + (renderExpandedRow ? 1 : 0);
  const headerGroups = table.getHeaderGroups();
  const rows = table.getRowModel().rows;

  const leadingHeaderCells = (
    <>
      {!!renderExpandedRow && <TableHead rowSpan={headerGroups.length} data-no-separator className="w-10" />}
      {!!rowSelection && (
        <TableHead rowSpan={headerGroups.length} data-no-separator className="w-10">
          <Checkbox
            aria-label={t('selectAllRows')}
            checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
            disabled={!rows.length}
            onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
          />
        </TableHead>
      )}
    </>
  );

  const renderRow = (row: DataTableRow<TData>) => {
    const isExpanded = row.getIsExpanded();
    return (
      <React.Fragment key={row.id}>
        <TableRow
          data-state={row.getIsSelected() ? 'selected' : undefined}
          className={cn((onRowClick || onRowDoubleClick) && 'cursor-pointer', rowClassName?.(row.original))}
          onClick={onRowClick ? () => onRowClick(row.original) : undefined}
          onDoubleClick={onRowDoubleClick ? () => onRowDoubleClick(row.original) : undefined}
        >
          {!!renderExpandedRow && (
            <TableCell className="w-10">
              {!!row.getCanExpand() && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={isExpanded ? t('collapseRow') : t('expandRow')}
                  aria-expanded={isExpanded}
                  onClick={row.getToggleExpandedHandler()}
                >
                  <ChevronRightIcon className={cn('transition-transform', isExpanded && 'rotate-90')} />
                </Button>
              )}
            </TableCell>
          )}
          {!!rowSelection && (
            <TableCell className="w-10">
              <Checkbox
                aria-label={t('selectRow')}
                checked={row.getIsSelected()}
                onClick={event => event.stopPropagation()}
                onCheckedChange={value => row.toggleSelected(!!value)}
              />
            </TableCell>
          )}
          {row.getAllCells().map(cell => {
            const meta = cell.column.columnDef.meta;
            return (
              <TableCell key={cell.id} style={getMetaStyle(meta)} className={getColumnClassName(cell.column)}>
                {renderTemplate(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            );
          })}
        </TableRow>
        {!!isExpanded && !!renderExpandedRow && (
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableCell colSpan={columnCount} className="px-4 py-3">
              {renderExpandedRow(row.original)}
            </TableCell>
          </TableRow>
        )}
      </React.Fragment>
    );
  };

  return (
    <div data-slot="data-table" className={className}>
      <Spin spinning={loading} delay={loadingDelay} size="large">
        <Table
          className={cn(fixedLayout && 'table-fixed')}
          // In a grouped header, cells span one or two rows: separators of 80% of each cell's height mark them all
          style={headerGroups.length > 1 ? GROUPED_HEADER_STYLE : undefined}
          containerClassName={cn('rounded-md border', maxHeight !== undefined && 'overflow-y-auto')}
          containerStyle={maxHeight === undefined ? undefined : { maxHeight }}
        >
          <TableHeader className={cn(maxHeight !== undefined && 'sticky top-0 z-1')}>
            <TableHeaderRows headerGroups={headerGroups} leadingCells={leadingHeaderCells} />
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map(renderRow)
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="h-24 text-center text-muted-foreground">
                  {emptyText ?? t('noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Spin>
      {!!pagination && (
        <DataTablePaginationBar
          pagination={{ ...pagination, page }}
          pageCount={pageCount}
          rowCount={rowCount}
          selectedCount={rowSelection?.selectedRowIds.length ?? 0}
          hasSelection={!!rowSelection}
        />
      )}
    </div>
  );
}
