import { fixtureId } from './ids.js';

// Builders for document sections. `keyName` must be unique per fixture document; it becomes a stable section key.
export function section(keyName, type, content) {
  return { key: fixtureId(`section-${keyName}`), type, content };
}

export function markdown(keyName, text, width = 100) {
  return section(keyName, 'markdown', { text, width });
}

export function image(keyName, sourceUrl, { copyrightNotice = 'E2E test image, CC0', width = 100 } = {}) {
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

export function textField(keyName, label, { mode = 'singleLine', maxLength = 0, width = 100 } = {}) {
  return section(keyName, 'text-field', { mode, label, maxLength, width });
}

export function selectField(keyName, label, items, { mode = 'singleSelection', maxColumns = 1, width = 100 } = {}) {
  return section(keyName, 'select-field', {
    mode,
    label,
    maxColumns,
    width,
    items: items.map((text, index) => ({ key: fixtureId(`${keyName}-item-${index}`), text }))
  });
}

export function fileUploadField(keyName, label, { maxCount = 2, width = 100, allowDragAndDrop = true } = {}) {
  return section(keyName, 'file-upload-field', { label, maxCount, width, allowDragAndDrop });
}

export function whiteboard(keyName, label, imageUrl = '') {
  return section(keyName, 'whiteboard', {
    label,
    width: 100,
    viewportWidth: 1000,
    aspectRatio: '16:9',
    image: { sourceUrl: imageUrl, copyrightNotice: '' },
    isBorderVisible: true
  });
}

export function chartsVoting(keyName, title, questions, { ownerUserId = null } = {}) {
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
