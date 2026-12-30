import type { ProgressionModelsContent } from './progression-models-info.tsx';

export function getDefaultContent(): Required<ProgressionModelsContent> {
  return {
    width: 70,
    transposeValue: 0,
    tempo: 120,
    measure: 'C|',
    invertRhythm: false,
    measuresPerLine: 6,
    stretchLastLine: false,
    showDescription: false,
    hideUpperSystem: false,
    hideLowerSystem: false,
    withTies: false,
    showExample: false,
    example: {
      name: '',
      abc: ''
    },
    selectedModel: 'cadence',
    modelTemplates: []
  };
}
