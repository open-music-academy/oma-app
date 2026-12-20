// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { DataTable } from './data-table.tsx';
import type { DataTableColumn, DataTablePagination } from './data-table.tsx';

type Item = { id: string; name: string; count: number; read: number; write: number };

const items: Item[] = Array.from({ length: 25 }, (_, index) => ({
  id: `item-${index}`,
  name: `Name ${String(index).padStart(2, '0')}`,
  count: index,
  read: index * 2,
  write: index * 3
}));

const noop = () => {};

const columns: DataTableColumn<Item>[] = [
  { id: 'name', accessorKey: 'name', header: 'Name', sortFn: 'text' },
  { id: 'count', accessorKey: 'count', header: 'Count', meta: { align: 'center', width: 100 } },
  {
    id: 'requests',
    header: 'Requests',
    meta: { minScreen: 'sm' },
    columns: [
      { id: 'read', accessorKey: 'read', header: 'Read' },
      { id: 'write', accessorKey: 'write', header: 'Write' }
    ]
  }
];

function render(props: Partial<React.ComponentProps<typeof DataTable<Item>>> = {}) {
  const html = renderToStaticMarkup(
    <DataTable<Item> columns={columns} data={items} getRowId={item => item.id} {...props} />
  );
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const bodyRows = [...doc.querySelectorAll('tbody tr')];
  return {
    doc,
    headerRows: [...doc.querySelectorAll('thead tr')],
    bodyRows,
    firstCells: bodyRows.map(row => row.querySelector('td')?.textContent)
  };
}

describe('DataTable', () => {
  it('draws a grouped header in two rows, with ungrouped columns spanning both', () => {
    const { headerRows } = render();
    expect(headerRows).toHaveLength(2);
    const topCells = [...headerRows[0].querySelectorAll('th')];
    expect(topCells.map(cell => cell.textContent)).toEqual(['Name', 'Count', 'Requests']);
    expect(topCells.map(cell => cell.getAttribute('rowspan'))).toEqual(['2', '2', '1']);
    expect(topCells[2].getAttribute('colspan')).toBe('2');
    expect([...headerRows[1].querySelectorAll('th')].map(cell => cell.textContent)).toEqual(['Read', 'Write']);
  });

  it('hides the columns of a group with the group below its breakpoint', () => {
    const { headerRows, bodyRows } = render();
    const groupCell = headerRows[0].querySelectorAll('th')[2];
    expect(groupCell.className).toContain('max-[575.98px]:hidden');
    for (const cell of headerRows[1].querySelectorAll('th')) {
      expect(cell.className).toContain('max-[575.98px]:hidden');
    }
    expect(bodyRows[0].querySelectorAll('td')[2].className).toContain('max-[575.98px]:hidden');
  });

  it('applies alignment and width from the column meta', () => {
    const { headerRows, bodyRows } = render();
    const countHeader = headerRows[0].querySelectorAll('th')[1] as HTMLElement;
    expect(countHeader.style.width).toBe('100px');
    expect(bodyRows[0].querySelectorAll('td')[1].className).toContain('text-center');
  });

  it('shows all rows without pagination', () => {
    expect(render().bodyRows).toHaveLength(25);
  });

  it('sorts only columns that name a sort function, starting with the initial sorting', () => {
    const { headerRows, firstCells } = render({ initialSorting: [{ id: 'name', desc: true }] });
    const [nameHeader, countHeader] = [...headerRows[0].querySelectorAll('th')];
    expect(nameHeader.getAttribute('aria-sort')).toBe('descending');
    expect(nameHeader.querySelector('button')).not.toBeNull();
    expect(countHeader.hasAttribute('aria-sort')).toBe(false);
    expect(countHeader.querySelector('button')).toBeNull();
    expect(firstCells[0]).toBe('Name 24');
  });

  it('shows the given page of the rows', () => {
    const pagination: DataTablePagination = { page: 2, pageSize: 10, onChange: noop };
    const { firstCells, doc } = render({ pagination });
    expect(firstCells).toEqual(items.slice(10, 20).map(item => item.name));
    expect(doc.querySelector('[data-slot="data-table-pagination"]')?.textContent).toContain('pageOfPages');
  });

  it('shows the last page when the given page is beyond it', () => {
    const { firstCells } = render({ pagination: { page: 9, pageSize: 10, onChange: noop } });
    expect(firstCells).toEqual(items.slice(20).map(item => item.name));
  });

  it('shows the data as it is when the server delivered one page', () => {
    const { firstCells } = render({
      data: items.slice(0, 5),
      pagination: { page: 3, pageSize: 5, total: 100, onChange: noop }
    });
    expect(firstCells).toEqual(items.slice(0, 5).map(item => item.name));
  });

  it('pages by 10 rows by itself with local pagination', () => {
    expect(render({ pagination: 'local' }).bodyRows).toHaveLength(10);
  });

  it('marks the selected rows and adds a selection column', () => {
    const { bodyRows } = render({ rowSelection: { selectedRowIds: ['item-1'], onChange: noop } });
    expect(bodyRows[1].getAttribute('data-state')).toBe('selected');
    expect(bodyRows[0].hasAttribute('data-state')).toBe(false);
    expect(bodyRows[0].querySelectorAll('[role="checkbox"]')).toHaveLength(1);
  });

  it('gives expand buttons only to rows that can expand', () => {
    const { bodyRows } = render({
      renderExpandedRow: item => item.name,
      canExpandRow: item => item.count % 2 === 0
    });
    expect(bodyRows[0].querySelector('button[aria-expanded="false"]')).not.toBeNull();
    expect(bodyRows[1].querySelector('button[aria-expanded]')).toBeNull();
  });

  it('shows the empty text in one cell over all columns', () => {
    const { bodyRows } = render({ data: [], emptyText: 'Nothing here' });
    expect(bodyRows).toHaveLength(1);
    const cell = bodyRows[0].querySelector('td');
    expect(cell?.textContent).toBe('Nothing here');
    expect(cell?.getAttribute('colspan')).toBe('4');
  });

  it('keeps the content of cells when the columns are built again in the next render', async () => {
    // As the application's tables do: columns with new cell functions in every render
    const createColumns = (): DataTableColumn<Item>[] => [
      { id: 'name', header: 'Name', cell: ({ row }) => <input aria-label={row.original.name} /> }
    ];
    const container = document.createElement('div');
    const root = createRoot(container);
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    try {
      await act(() => root.render(<DataTable<Item> columns={createColumns()} data={items.slice(0, 1)} />));
      const input = container.querySelector('input');
      await act(() => root.render(<DataTable<Item> columns={createColumns()} data={items.slice(0, 1)} />));
      expect(container.querySelector('input')).toBe(input);
    } finally {
      await act(() => root.unmount());
      // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
      delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
    }
  });
});
