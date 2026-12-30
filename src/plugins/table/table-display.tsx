import { cn } from 'cn';
import React, { useMemo } from 'react';
import Markdown from '../../components/markdown.tsx';
import { HORIZONTAL_ALIGNMENT, VERTICAL_ALIGNMENT } from '../../domain/constants.js';
import {
  calculateEvenColumnWidthsInPercent,
  CELL_TYPE,
  COLUMN_DISTRIBUTION,
  createTableCellsInRows
} from './table-utils.ts';
import type { TableCell } from './table-utils.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { TableContent } from './table-info.tsx';

const VERTICAL_ALIGNMENT_CLASS_NAMES: Record<string, string> = {
  [VERTICAL_ALIGNMENT.top]: 'align-top',
  [VERTICAL_ALIGNMENT.middle]: 'align-middle',
  [VERTICAL_ALIGNMENT.bottom]: 'align-bottom'
};

const HORIZONTAL_ALIGNMENT_CLASS_NAMES: Record<string, string> = {
  [HORIZONTAL_ALIGNMENT.left]: 'text-left',
  [HORIZONTAL_ALIGNMENT.center]: 'text-center',
  [HORIZONTAL_ALIGNMENT.right]: 'text-right'
};

function TableDisplay({ content }: SectionDisplayProps<TableContent>) {
  const { rowCount, columnCount, cells, columnDistribution, width } = content;

  const rows = useMemo(() => {
    const fullCellMap = createTableCellsInRows<TableCell | null>(rowCount, columnCount, () => null);
    cells.forEach(cell => {
      fullCellMap[cell.rowIndex][cell.columnIndex] = cell;
    });

    return fullCellMap.map(row => row.filter(cell => cell !== null)).filter(row => row.length);
  }, [rowCount, columnCount, cells]);

  const columnWidths = useMemo(() => {
    switch (columnDistribution) {
      case COLUMN_DISTRIBUTION.even:
        return calculateEvenColumnWidthsInPercent(columnCount);
      default:
        return null;
    }
  }, [columnCount, columnDistribution]);

  const renderCell = (cell: TableCell) => {
    const isHeader = cell.cellType === CELL_TYPE.header;
    const props = {
      rowSpan: cell.rowSpan,
      colSpan: cell.columnSpan,
      className: cn(
        'border border-solid border-border p-[5px] font-normal text-foreground',
        isHeader ? 'bg-[color-mix(in_srgb,var(--oma-primary)_20%,transparent)]' : 'bg-white',
        VERTICAL_ALIGNMENT_CLASS_NAMES[cell.verticalAlignment],
        HORIZONTAL_ALIGNMENT_CLASS_NAMES[cell.horizontalAlignment]
      )
    };

    const key = `${cell.rowIndex}|${cell.columnIndex}`;
    const children = cell.text ? <Markdown>{cell.text}</Markdown> : <span>&nbsp;</span>;

    switch (cell.cellType) {
      case CELL_TYPE.header:
        return (
          <th key={key} {...props}>
            {children}
          </th>
        );
      case CELL_TYPE.body:
        return (
          <td key={key} {...props}>
            {children}
          </td>
        );
      default:
        throw new Error(`Invalid cell type: ${cell.cellType}`);
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className={`mx-auto my-0 border-collapse ${contentWidthClassName(width || 100)}`}>
        {!!columnWidths
          && columnWidths.map((value, index) => <colgroup key={index.toString()} style={{ width: `${value}%` }} />)}
        <tbody>
          {rows.map((row, index) => (
            <tr key={index.toString()}>{row.map(renderCell)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default TableDisplay;
