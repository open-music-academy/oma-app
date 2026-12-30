import * as z from 'zod';
import React from 'react';
import TableIcon from './table-icon.tsx';
import TableDisplay from './table-display.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { HORIZONTAL_ALIGNMENT, PLUGIN_GROUP, VERTICAL_ALIGNMENT } from '../../domain/constants.js';
import { CELL_TYPE, COLUMN_DISTRIBUTION, createEmptyCell, createTableCellsFlat } from './table-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  rowCount: z.number().min(1),
  columnCount: z.number().min(1),
  cells: z.array(
    z.strictObject({
      rowIndex: z.number().min(0),
      columnIndex: z.number().min(0),
      rowSpan: z.number().min(1),
      columnSpan: z.number().min(1),
      cellType: z.enum(CELL_TYPE),
      text: z.string(),
      verticalAlignment: z.enum(VERTICAL_ALIGNMENT),
      horizontalAlignment: z.enum(HORIZONTAL_ALIGNMENT)
    })
  ),
  columnDistribution: z.enum(COLUMN_DISTRIBUTION),
  width: z.number().min(0).max(100)
});

export type TableContent = z.infer<typeof contentSchema>;

const DEFAULT_TABLE_ROW_COUNT = 3;
const DEFAULT_TABLE_COLUMN_COUNT = 3;

class TableInfo implements PluginInfo<TableContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'table';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('table:name');
  }

  getIcon() {
    return <TableIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(TableDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./table-editor.tsx')).default;
  }

  getDefaultContent(): TableContent {
    return {
      rowCount: DEFAULT_TABLE_ROW_COUNT,
      columnCount: DEFAULT_TABLE_COLUMN_COUNT,
      cells: createTableCellsFlat(DEFAULT_TABLE_ROW_COUNT, DEFAULT_TABLE_COLUMN_COUNT, (rowIndex, columnIndex) =>
        createEmptyCell(rowIndex, columnIndex)
      ),
      columnDistribution: COLUMN_DISTRIBUTION.automatic,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: TableContent) {
    return cloneDeep(content);
  }

  redactContent(content: TableContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    for (const cell of redactedContent.cells) {
      cell.text = this.gfm.redactCdnResources(cell.text, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
    }

    return redactedContent;
  }

  getCdnResources(content: TableContent) {
    const cdnResources: string[] = [];

    for (const cell of content.cells) {
      cdnResources.push(...this.gfm.extractCdnResources(cell.text));
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default TableInfo;
