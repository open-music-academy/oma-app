import * as z from 'zod';
import React from 'react';
import ChartIcon from './chart-icon.jsx';
import uniqueId from '../../utils/unique-id.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { validate } from '../../domain/validation.ts';

export const BEHAVIOR = {
  static: 'static',
  expandable: 'expandable',
  collapsible: 'collapsible'
};

export const CHART_TYPE = {
  bar: 'bar',
  barHorizontal: 'barHorizontal',
  line: 'line',
  pie: 'pie',
  doughnut: 'doughnut',
  radar: 'radar',
  polarArea: 'polarArea'
};

export const AXIS_CHART_TYPES = new Set(['bar', 'barHorizontal', 'line', 'radar', 'polarArea']);

export const COLOR_PALETTE = {
  tableau: 'tableau',
  set2: 'set2'
};

const chartSchema = z
  .strictObject({
    mode: z.literal('chart'),
    behavior: z.enum(BEHAVIOR).optional(),
    title: z.string().optional(),
    width: z.number().min(0).max(100).optional(),
    chartType: z.enum(CHART_TYPE),
    axisMin: z.number().nullish(),
    axisMax: z.number().nullish(),
    colorPalette: z.enum(COLOR_PALETTE).optional(),
    chartData: z.strictObject({
      labels: z.array(z.string()),
      datasets: z.array(
        z.strictObject({
          label: z.string(),
          data: z.array(z.number())
        })
      )
    })
  })
  .refine(({ axisMin, axisMax }) => axisMin === null || axisMax === null || !(axisMin >= axisMax), {
    path: ['axisMax'],
    error: 'Must be greater than axisMin'
  });

const votingSchema = z.strictObject({
  mode: z.literal('voting'),
  behavior: z.enum(BEHAVIOR).optional(),
  title: z.string().optional(),
  width: z.number().min(0).max(100).optional(),
  votingId: z.string().min(1),
  ownerUserId: z.string().min(1).nullish(),
  ownerVotes: z.boolean().optional(),
  questions: z.array(
    z.strictObject({
      key: z.string().min(1),
      text: z.string(),
      multipleChoice: z.boolean().optional(),
      maxSelections: z.int().min(2).nullish(),
      options: z
        .array(
          z.strictObject({
            key: z.string().min(1),
            text: z.string()
          })
        )
        .min(1)
    })
  ),
  colorPalette: z.enum(COLOR_PALETTE).optional(),
  axisMin: z.number().nullish(),
  axisMax: z.number().nullish(),
  isLocked: z.boolean(),
  results: z.looseObject({}).nullable()
});

export function createDefaultVotingContent(ownerUserId = null) {
  return {
    mode: 'voting',
    behavior: BEHAVIOR.static,
    title: '',
    width: 100,
    votingId: uniqueId.create(),
    ownerUserId,
    ownerVotes: true,
    colorPalette: COLOR_PALETTE.tableau,
    axisMin: null,
    axisMax: null,
    questions: [],
    isLocked: false,
    results: null
  };
}

class ChartsInfo {
  static typeName = 'musikisum/educandu-plugin-charts';
  allowsInput = true;

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-charts:name');
  }

  getIcon() {
    return <ChartIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage, PLUGIN_GROUP.userInput, PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./charts-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./charts-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      mode: 'chart',
      behavior: BEHAVIOR.static,
      title: '',
      width: 100,
      chartType: CHART_TYPE.bar,
      axisMin: null,
      axisMax: null,
      colorPalette: COLOR_PALETTE.tableau,
      chartData: {
        labels: [],
        datasets: []
      }
    };
  }

  validateContent(content) {
    const schema = content?.mode === 'voting' ? votingSchema : chartSchema;
    validate(content, schema);
  }

  cloneContent(content) {
    if (content.mode !== 'voting') {
      return cloneDeep(content);
    }
    return {
      ...cloneDeep(content),
      votingId: uniqueId.create(),
      isLocked: false,
      results: null
    };
  }

  redactContent(content) {
    return cloneDeep(content);
  }

  getCdnResources() {
    return [];
  }
}

export default ChartsInfo;
