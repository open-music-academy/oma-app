import type { SectionDefinition } from './types.ts';
import type { TextFieldContent } from '../../src/plugins/text-field/text-field-info.tsx';
import type { SelectFieldContent } from '../../src/plugins/select-field/select-field-utils.ts';
import { fixtureId } from './ids.ts';

// Builders for document sections. `keyName` must be unique per fixture document; it becomes a stable section key.
export function section(keyName: string, type: string, content: unknown): SectionDefinition {
  return { key: fixtureId(`section-${keyName}`), type, content };
}

export function markdown(keyName: string, text: string, width = 100) {
  return section(keyName, 'markdown', { text, width });
}

export function image(
  keyName: string,
  sourceUrl: string,
  { copyrightNotice = 'E2E test image, CC0', width = 100 } = {}
) {
  return section(keyName, 'image', {
    sourceUrl,
    copyrightNotice,
    width,
    effectType: 'none',
    hoverEffect: { sourceUrl: '', copyrightNotice: '', hoverAction: 'switch' },
    revealEffect: {
      sourceUrl: '',
      copyrightNotice: '',
      startPosition: 0,
      orientation: 'horizontal',
      revealAction: 'switch'
    },
    clipEffect: { region: { x: 0, y: 0, width: 100, height: 100 } }
  });
}

export function textField(
  keyName: string,
  label: string,
  { mode = 'singleLine', maxLength = 0, width = 100 }: Partial<TextFieldContent> = {}
) {
  return section(keyName, 'text-field', { mode, label, maxLength, width });
}

export function selectField(
  keyName: string,
  label: string,
  items: string[],
  { mode = 'singleSelection', maxColumns = 1, width = 100 }: Partial<SelectFieldContent> = {}
) {
  return section(keyName, 'select-field', {
    mode,
    label,
    maxColumns,
    width,
    items: items.map((text, index) => ({ key: fixtureId(`${keyName}-item-${index}`), text }))
  });
}

export function fileUploadField(
  keyName: string,
  label: string,
  { maxCount = 2, width = 100, allowDragAndDrop = true } = {}
) {
  return section(keyName, 'file-upload-field', { label, maxCount, width, allowDragAndDrop });
}

export function whiteboard(keyName: string, label: string, imageUrl = '') {
  return section(keyName, 'whiteboard', {
    label,
    width: 100,
    viewportWidth: 1000,
    aspectRatio: '16:9',
    image: { sourceUrl: imageUrl, copyrightNotice: '' },
    isBorderVisible: true
  });
}

export function chartsVoting(
  keyName: string,
  title: string,
  questions: { text: string; options: string[]; multipleChoice?: boolean }[],
  { ownerUserId = null }: { ownerUserId?: string | null } = {}
) {
  return section(keyName, 'musikisum/educandu-plugin-charts', {
    mode: 'voting',
    behavior: 'static',
    title,
    width: 100,
    votingId: fixtureId(`${keyName}-voting`),
    ownerUserId,
    ownerVotes: true,
    colorPalette: 'tableau',
    axisMin: null,
    axisMax: null,
    questions: questions.map((question, questionIndex) => ({
      key: fixtureId(`${keyName}-q-${questionIndex}`),
      text: question.text,
      multipleChoice: !!question.multipleChoice,
      maxSelections: question.multipleChoice ? question.options.length : null,
      options: question.options.map((text, optionIndex) => ({
        key: fixtureId(`${keyName}-q-${questionIndex}-o-${optionIndex}`),
        text
      }))
    })),
    isLocked: false,
    results: null
  });
}
