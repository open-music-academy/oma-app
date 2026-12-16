import * as z from 'zod';
import React from 'react';
import TableIcon from './table-icon.jsx';
import TableDisplay from './table-display.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { HORIZONTAL_ALIGNMENT, PLUGIN_GROUP, VERTICAL_ALIGNMENT } from '../../domain/constants.js';
import { CELL_TYPE, COLUMN_DISTRIBUTION, createEmptyCell, createTableCellsFlat } from './table-utils.js';
import { validate } from '../../domain/validation.ts';

const DEFAULT_TABLE_ROW_COUNT = 3;
const DEFAULT_TABLE_COLUMN_COUNT = 3;

class TableInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'table';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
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
    return (await import('./table-editor.jsx')).default;
  }

  getDefaultContent() {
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

  validateContent(content) {
    const schema = z.strictObject({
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

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    for (const cell of redactedContent.cells) {
      cell.text = this.gfm.redactCdnResources(cell.text, url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : ''));
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    for (const cell of content.cells) {
      cdnResources.push(...this.gfm.extractCdnResources(cell.text));
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default TableInfo;
