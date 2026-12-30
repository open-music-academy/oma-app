import * as z from 'zod';
import React from 'react';
import ChartIcon from './chart-icon.tsx';
import uniqueId from '../../utils/unique-id.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

export const BEHAVIOR = {
  static: 'static',
  expandable: 'expandable',
  collapsible: 'collapsible'
} as const;

export const CHART_TYPE = {
  bar: 'bar',
  barHorizontal: 'barHorizontal',
  line: 'line',
  pie: 'pie',
  doughnut: 'doughnut',
  radar: 'radar',
  polarArea: 'polarArea'
} as const;

export const AXIS_CHART_TYPES = new Set<string>(['bar', 'barHorizontal', 'line', 'radar', 'polarArea']);

export const COLOR_PALETTE = {
  tableau: 'tableau',
  set2: 'set2'
} as const;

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
  .refine(
    ({ axisMin, axisMax }) => typeof axisMin !== 'number' || typeof axisMax !== 'number' || !(axisMin >= axisMax),
    {
      path: ['axisMax'],
      error: 'Must be greater than axisMin'
    }
  );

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

export type ChartContent = z.infer<typeof chartSchema>;
export type VotingContent = z.infer<typeof votingSchema>;
export type ChartsContent = ChartContent | VotingContent;
export type Behavior = NonNullable<ChartsContent['behavior']>;
export type ColorPalette = NonNullable<ChartsContent['colorPalette']>;
export type ChartData = ChartContent['chartData'];
export type VotingQuestion = VotingContent['questions'][number];

// The keys of the chosen options by question: one key, or a list with multiple choice
export type Votes = Record<string, string | string[]>;
// A user's input: the votes by voting ID
export type VotingInput = Record<string, Votes>;
// The number of votes by question and option, stored when the voting is closed
export type VotingResults = Record<string, Record<string, number>>;

export function createDefaultVotingContent(ownerUserId: string | null = null): VotingContent {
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

class ChartsInfo implements PluginInfo<ChartsContent, VotingInput> {
  static typeName = 'musikisum/educandu-plugin-charts';
  allowsInput = true;

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-charts:name');
  }

  getIcon() {
    return <ChartIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage, PLUGIN_GROUP.userInput, PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./charts-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./charts-editor.tsx')).default;
  }

  getDefaultContent(): ChartsContent {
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

  validateContent(content: unknown) {
    const isVoting = (content as Partial<ChartsContent> | null | undefined)?.mode === 'voting';
    validate(content, isVoting ? votingSchema : chartSchema);
  }

  cloneContent(content: ChartsContent) {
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

  redactContent(content: ChartsContent) {
    return cloneDeep(content);
  }

  getCdnResources() {
    return [];
  }
}

export default ChartsInfo;
