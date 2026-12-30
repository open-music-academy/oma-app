import type { ModelProperties } from '../../../src/plugins/progression-models/progression-models-types.ts';
import type { MediaKey } from '../media.ts';
import type { FixtureFile, SectionDefinition, SeedContext } from '../types.ts';
import type { PluginContents, PluginType } from './types.ts';
import type { TableContent } from '../../../src/plugins/table/table-info.tsx';
import { fixtureId } from '../ids.ts';

// Content for one section of every enabled plugin (the plugin list of oma-web).
// The shapes follow each plugin's getDefaultContent(); all texts are synthetic and all media
// come from the fixture media library (ctx.media.<key>.portableUrl), so nothing depends on
// production data or on external sites.

const k = (plugin: string, name: string) => fixtureId(`plugin-${plugin}-${name}`);

const playback: { playbackRange: [number, number] } = { playbackRange: [0, 1] };
const noPoster = { posterImage: { sourceUrl: '' } };

const tableCell = (
  rowIndex: number,
  columnIndex: number,
  text: string,
  cellType: TableContent['cells'][number]['cellType'] = 'body'
): TableContent['cells'][number] => ({
  rowIndex,
  columnIndex,
  rowSpan: 1,
  columnSpan: 1,
  cellType,
  text,
  verticalAlignment: 'top',
  horizontalAlignment: 'left'
});

// A tiny draw.io diagram: one labelled box, stored uncompressed, plus a matching SVG preview.
const DIAGRAM_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="162" height="62" viewBox="-0.5 -0.5 162 62">'
  + '<rect x="1" y="1" width="160" height="60" fill="#dae8fc" stroke="#6c8ebf"/>'
  + '<text x="81" y="36" text-anchor="middle" font-family="Helvetica" font-size="12">E2E Diagram Box</text></svg>';
const DIAGRAM_XML =
  '<mxfile host="embed.diagrams.net" type="embed"><diagram id="e2e-diagram" name="Page-1">'
  + '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>'
  + '<mxCell id="2" value="E2E Diagram Box" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">'
  + '<mxGeometry x="0" y="0" width="160" height="60" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>';

const ABC_SCALE = 'X:1\nT:E2E Scale\nM:4/4\nL:1/4\nK:C\nC D E F | G A B c |]';
const ABC_CHORDS = 'X:1\nL:1/1\nK:C\n[CEG] | [GBd] | [CEG] |]';

// What the contents refer to
export type ContentContext = Pick<SeedContext, 'documents'> & {
  media: Record<MediaKey, Pick<FixtureFile, 'portableUrl'>> & { image: FixtureFile };
};

// The seed evaluates these factories once before any document exists (to list the keys) and again
// per document, so references to other documents must tolerate a missing entry.
export const PLUGIN_CONTENTS: { [Type in PluginType]: (ctx: ContentContext) => PluginContents[Type] } = {
  'markdown': () => ({
    text: '## E2E Markdown Heading\n\nA paragraph with **bold** text and a [link](https://example.org).',
    width: 100
  }),

  'markdown-with-image': ctx => ({
    text: '### E2E Text Beside Image\n\nThis text floats next to an image.',
    textOffsetInEm: 0,
    width: 100,
    image: {
      sourceUrl: ctx.media.svg.portableUrl,
      width: 30,
      position: 'left',
      copyrightNotice: 'E2E vector graphic, CC0'
    }
  }),

  'image': ctx => ({
    sourceUrl: ctx.media.image.portableUrl,
    copyrightNotice: 'E2E image copyright notice',
    width: 80,
    effectType: 'hover',
    hoverEffect: { sourceUrl: ctx.media.image2.portableUrl, copyrightNotice: '', hoverAction: 'switch' },
    revealEffect: {
      sourceUrl: '',
      copyrightNotice: '',
      revealAction: 'switch',
      startPosition: 0,
      orientation: 'horizontal'
    },
    clipEffect: { region: { x: 0, y: 0, width: 0, height: 0 } }
  }),

  'catalog': ctx => ({
    displayMode: 'image-tiles',
    title: 'E2E Catalog Title',
    width: 100,
    items: [
      {
        key: k('catalog', 'item-1'),
        title: 'E2E Tile One',
        image: { sourceUrl: ctx.media.image.portableUrl },
        link: {
          sourceType: 'documentId',
          sourceUrl: '',
          documentId: ctx.documents.harmony?._id ?? null,
          description: 'Leads to the harmony document'
        }
      },
      {
        key: k('catalog', 'item-2'),
        title: 'E2E Tile Two',
        image: { sourceUrl: ctx.media.image2.portableUrl },
        link: { sourceType: 'sourceUrl', sourceUrl: 'https://example.org', documentId: null, description: '' }
      }
    ],
    imageTilesConfig: { maxTilesPerRow: 2, hoverEffect: 'none' }
  }),

  'separator': () => ({ title: 'E2E Separator Title', titlePosition: 'center', colorIntensity: 'normal', width: 100 }),

  'music-accentuation': () => ({
    title: 'E2E Accentuation Title',
    icon: 'hint',
    colorScheme: 'blue',
    behavior: 'static',
    text: 'E2E accentuation body text.',
    width: 100
  }),

  'audio': ctx => ({
    sourceUrl: ctx.media.audio.portableUrl,
    copyrightNotice: 'E2E audio copyright notice',
    ...playback,
    initialVolume: 1,
    width: 100
  }),

  'video': ctx => ({
    sourceUrl: ctx.media.video.portableUrl,
    copyrightNotice: 'E2E video copyright notice',
    width: 100,
    aspectRatio: '16:9',
    ...noPoster,
    ...playback,
    initialVolume: 1
  }),

  'table': () => ({
    rowCount: 3,
    columnCount: 2,
    cells: [
      tableCell(0, 0, 'E2E Chord', 'header'),
      tableCell(0, 1, 'E2E Function', 'header'),
      tableCell(1, 0, 'C major'),
      tableCell(1, 1, 'Tonic'),
      tableCell(2, 0, 'G major'),
      tableCell(2, 1, 'Dominant')
    ],
    columnDistribution: 'automatic',
    width: 100
  }),

  'pdf-viewer': ctx => ({
    sourceUrl: ctx.media.pdf.portableUrl,
    initialPageNumber: 1,
    showTextOverlay: true,
    width: 100,
    caption: 'E2E PDF caption'
  }),

  'table-of-contents': () => ({ minLevel: 1, maxLevel: 6, text: '**E2E Table of Contents**' }),

  'matching-cards': () => ({
    size: '3x3',
    tilePairs: [
      ['C', 'Do'],
      ['D', 'Re'],
      ['E', 'Mi'],
      ['F', 'Fa']
    ].map(([left, right]) => [
      { text: `E2E ${left}`, sourceUrl: '', ...playback },
      { text: `E2E ${right}`, sourceUrl: '', ...playback }
    ]),
    width: 100
  }),

  'diagram-net': () => ({
    xml: DIAGRAM_XML,
    image: `data:image/svg+xml;base64,${Buffer.from(DIAGRAM_SVG).toString('base64')}`,
    width: 60
  }),

  // The CDN proxy serves media library files over plain HTTP, which keeps the frame local.
  'iframe': ctx => ({ url: ctx.media.image.url, width: 100, height: 200, isBorderVisible: true }),

  'abc-notation': () => ({
    abcCode: ABC_SCALE,
    playMidi: true,
    width: 100,
    copyrightNotice: 'E2E abc copyright notice'
  }),

  'music-xml-viewer': ctx => ({
    sourceUrl: ctx.media.musicXml.portableUrl,
    zoom: 1,
    width: 100,
    caption: 'E2E MusicXML caption'
  }),

  'quick-tester': () => ({
    title: 'E2E Quick Tester Title',
    teaser: 'E2E Quick Tester Teaser',
    tests: [
      { key: k('quick-tester', 'test-1'), question: 'E2E question one?', answer: 'E2E answer one.' },
      { key: k('quick-tester', 'test-2'), question: 'E2E question two?', answer: 'E2E answer two.' }
    ],
    testsOrder: 'given',
    width: 100
  }),

  'ear-training': ctx => ({
    title: 'E2E Ear Training Title',
    width: 100,
    tests: [
      {
        key: k('ear-training', 'test-1'),
        testMode: 'abcCode',
        questionImage: { sourceUrl: '', copyrightNotice: '' },
        answerImage: { sourceUrl: '', copyrightNotice: '' },
        questionAbcCode: 'X:1\nL:1/1\nK:C\nC | x |]',
        answerAbcCode: ABC_CHORDS,
        soundMode: 'abcMidi',
        sourceSound: { sourceUrl: '', copyrightNotice: '', ...playback, initialVolume: 1 },
        abcMidiSound: { initialVolume: 1 }
      },
      {
        key: k('ear-training', 'test-2'),
        testMode: 'image',
        questionImage: { sourceUrl: ctx.media.image.portableUrl, copyrightNotice: '' },
        answerImage: { sourceUrl: ctx.media.image2.portableUrl, copyrightNotice: '' },
        questionAbcCode: '',
        answerAbcCode: '',
        soundMode: 'source',
        sourceSound: { sourceUrl: ctx.media.audio.portableUrl, copyrightNotice: '', ...playback, initialVolume: 1 },
        abcMidiSound: { initialVolume: 1 }
      }
    ],
    testsOrder: 'given'
  }),

  'audio-waveform': ctx => ({
    sourceUrl: ctx.media.image.portableUrl,
    width: 100,
    displayMode: 'interactive',
    interactivityConfig: {
      penColor: '#69c0ff',
      baselineColor: '#e6f7ff',
      backgroundColor: '#003a8c',
      opacityWhenResolved: 0.5
    }
  }),

  'media-slideshow': ctx => ({
    sourceUrl: ctx.media.audio.portableUrl,
    copyrightNotice: 'E2E slideshow copyright notice',
    ...playback,
    width: 100,
    initialVolume: 1,
    chapters: [
      {
        key: k('media-slideshow', 'chapter-1'),
        startPosition: 0,
        type: 'image',
        image: { sourceUrl: ctx.media.image.portableUrl, fit: 'contain', copyrightNotice: '' },
        text: ''
      },
      {
        key: k('media-slideshow', 'chapter-2'),
        startPosition: 0.5,
        type: 'text',
        image: { sourceUrl: '', fit: 'contain', copyrightNotice: '' },
        text: 'E2E slideshow chapter text'
      }
    ]
  }),

  'interactive-media': ctx => ({
    sourceUrl: ctx.media.audio.portableUrl,
    copyrightNotice: 'E2E interactive media copyright notice',
    ...playback,
    aspectRatio: '16:9',
    showVideo: false,
    width: 100,
    initialVolume: 1,
    chapters: [
      {
        key: k('interactive-media', 'chapter-1'),
        startPosition: 0,
        title: 'E2E Chapter One',
        text: 'Listen first.',
        answers: [],
        correctAnswerIndex: -1
      },
      {
        key: k('interactive-media', 'chapter-2'),
        startPosition: 0.5,
        title: 'E2E Chapter Two',
        text: 'Which interval?',
        answers: ['Third', 'Fifth'],
        correctAnswerIndex: 1
      }
    ],
    ...noPoster
  }),

  'multitrack-media': ctx => ({
    tracks: [
      {
        key: k('multitrack-media', 'track-1'),
        name: 'E2E Track Sine',
        sourceUrl: ctx.media.audio.portableUrl,
        copyrightNotice: '',
        ...playback
      },
      {
        key: k('multitrack-media', 'track-2'),
        name: 'E2E Track Recorded',
        sourceUrl: ctx.media.audioWebm.portableUrl,
        copyrightNotice: '',
        ...playback
      }
    ],
    volumePresets: [{ name: 'E2E Preset', tracks: [1, 1] }],
    multitrackPlayerType: 'default',
    showVideo: false,
    aspectRatio: '16:9',
    ...noPoster,
    width: 100,
    initialVolume: 1
  }),

  'combined-multitrack-media': ctx => ({
    player1: {
      track: { sourceUrl: ctx.media.video.portableUrl, copyrightNotice: '', ...playback },
      showVideo: true,
      aspectRatio: '16:9',
      ...noPoster,
      initialVolume: 1
    },
    player2: {
      tracks: [
        {
          key: k('combined-multitrack-media', 'track-1'),
          name: 'E2E Combined Track',
          sourceUrl: ctx.media.audio.portableUrl,
          copyrightNotice: '',
          ...playback
        }
      ],
      volumePresets: [{ name: 'E2E Preset', tracks: [1] }],
      initialVolume: 1,
      multitrackPlayerType: 'default'
    },
    note: 'E2E combined player note',
    width: 100
  }),

  'media-analysis': ctx => ({
    sourceUrl: ctx.media.audio.portableUrl,
    copyrightNotice: 'E2E media analysis copyright notice',
    ...playback,
    chapters: [
      {
        key: k('media-analysis', 'chapter-1'),
        startPosition: 0,
        color: '#6D8BB1',
        title: 'E2E Intro',
        text: 'The beginning.'
      },
      {
        key: k('media-analysis', 'chapter-2'),
        startPosition: 0.5,
        color: '#ca1515',
        title: 'E2E Outro',
        text: 'The end.'
      }
    ],
    showVideo: false,
    aspectRatio: '16:9',
    ...noPoster,
    width: 100,
    initialVolume: 1
  }),

  'benewagner/educandu-plugin-piano': () => ({
    sourceUrl: '',
    keyRange: { first: 12, last: 39 },
    midiTrackTitle: '',
    colors: {
      blackKey: 'rgb(56, 56, 56)',
      whiteKey: 'rgb(255, 255, 255)',
      activeKey: '#82E2FF',
      correct: '#94F09D',
      answer: '#F9F793',
      wrong: '#FF8D8D'
    },
    sampleType: 'piano',
    tests: []
  }),

  'benewagner/educandu-plugin-music-mapping': () => {
    const answers = ['Allegro', 'Adagio'].map(text => ({ key: k('music-mapping', `answer-${text}`), text }));
    return {
      elements: [
        ...['Fast', 'Slow'].map((label, index) => ({
          key: k('music-mapping', `question-${index}`),
          label: `E2E ${label}`,
          type: 'question' as const,
          sourceUrl: '',
          text: `E2E question for ${label.toLowerCase()} tempo`,
          cardType: 'text' as const,
          abcCode: '',
          playMidi: false,
          ...playback,
          copyrightNotice: '',
          answers: [answers[index].key]
        })),
        ...answers.map(answer => ({
          key: answer.key,
          label: `E2E ${answer.text}`,
          type: 'answer' as const,
          sourceUrl: '',
          text: answer.text,
          cardType: 'text' as const,
          abcCode: '',
          playMidi: false,
          ...playback,
          copyrightNotice: ''
        }))
      ],
      // Each answer is a [key, label] pair.
      answers: answers.map(answer => [answer.key, `E2E ${answer.text}`])
    };
  },

  'text-field': () => ({ mode: 'singleLine', label: 'E2E Text Field Label', maxLength: 0, width: 100 }),

  'select-field': () => ({
    mode: 'singleSelection',
    label: 'E2E Select Field Label',
    maxColumns: 2,
    width: 100,
    items: ['Major', 'Minor'].map(text => ({ key: k('select-field', text), text: `E2E ${text}` }))
  }),

  'file-upload-field': () => ({ label: 'E2E File Upload Label', maxCount: 1, width: 100, allowDragAndDrop: true }),

  'whiteboard': ctx => ({
    label: 'E2E Whiteboard Label',
    width: 100,
    viewportWidth: 1000,
    aspectRatio: '16:9',
    image: { sourceUrl: ctx.media.image.portableUrl, copyrightNotice: '' },
    isBorderVisible: true
  }),

  'benewagner/educandu-plugin-list': () => ({
    csvData: [
      ['Composer', 'Era'],
      ['E2E Composer Alpha', 'Baroque'],
      ['E2E Composer Beta', 'Classical'],
      ['E2E Composer Gamma', 'Romantic']
    ],
    listName: 'E2E List Name',
    renderSearch: true
  }),

  'musikisum/educandu-plugin-progression-models': () => ({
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
    example: { name: '', abc: '' },
    selectedModel: 'cadence',
    modelTemplates: [
      {
        key: k('progression-models', 'template-1'),
        name: 'cadence',
        modelKey: 'C',
        availableKeys: [
          'E',
          'C#m',
          'A',
          'F#m',
          'D',
          'Bm',
          'G',
          'Em',
          'C',
          'Am',
          'F',
          'Dm',
          'Bb',
          'Gm',
          'Eb',
          'Cm',
          'Ab',
          'Fm'
        ],
        transposeValues: [0, 0, 0],
        voiceArrangement: [1, 2, 3],
        radioValue: 0,
        customDescription: '',
        showDescription: false,
        example: { name: 'cadence', abc: '' },
        // This model has only these of the properties
        addProps: {
          isBegin: [false, false],
          isFinal: [false, false],
          isDeceptiv: [false, false]
        } as Partial<ModelProperties> as ModelProperties
      }
    ]
  }),

  'musikisum/educandu-plugin-gap-genius': () => ({
    width: 100,
    text: 'E2E gap text: the (dominant)() leads to the tonic.',
    cacheText: '',
    footnotes: false,
    showExample: false,
    showFillIns: false,
    replacements: []
  }),

  'musikisum/educandu-plugin-orchestration-assistant': () => ({
    _v: '1.0.6',
    width: 100,
    from: 1,
    to: 50,
    instrumentsSelection: [
      {
        id: 'oap-default-violin',
        name: 'violin',
        begin: 19,
        end: 44,
        before: false,
        after: false,
        color: '#612500',
        de: 'E2E Violine',
        en: 'E2E violin range'
      }
    ],
    customInstrumentsCache: []
  }),

  'musikisum/educandu-plugin-pitch-analyzer': () => ({
    version: '1.1.84',
    width: 100,
    taskMode: 'none',
    taskWidth: 100,
    taskDescription: '',
    taskAbcCode: '',
    taskImage: { sourceUrl: '', copyrightNotice: '' },
    taskAudioType: 'none',
    taskAudioSourceUrl: '',
    chordMap: null,
    parsedScore: null
  }),

  'musikisum/educandu-plugin-embedded-html': () => ({
    html: '<div class="e2e-embedded"><h3>E2E Embedded Heading</h3><button id="e2e-embedded-button">Count</button><span id="e2e-embedded-count">0</span></div>',
    css: '.e2e-embedded { padding: 8px; border: 1px solid #6D8BB1; }',
    cssOriginal: null,
    js: 'document.getElementById("e2e-embedded-button").addEventListener("click", () => { const el = document.getElementById("e2e-embedded-count"); el.textContent = String(Number(el.textContent) + 1); });',
    width: 100,
    height: 200
  }),

  'musikisum/educandu-plugin-flipbook': ctx => ({
    pages: [
      {
        key: k('flipbook', 'page-1'),
        type: 'text',
        image: '',
        text: 'E2E flipbook page one',
        markdown: '**E2E flipbook page one**'
      },
      { key: k('flipbook', 'page-2'), type: 'image', image: ctx.media.image.portableUrl, text: '', markdown: '' }
    ],
    width: 100,
    height: 400,
    showCover: true,
    coverTitle: 'E2E Flipbook Cover',
    coverSubtitle: 'A synthetic book',
    coverEdition: 'CC0 | E2E',
    audioUrl: '',
    audioPlaybackRange: [0, 1],
    audioWidth: 100,
    audioTimecodes: []
  }),

  'musikisum/educandu-plugin-charts': () => ({
    mode: 'chart',
    behavior: 'static',
    title: 'E2E Chart Title',
    width: 100,
    chartType: 'bar',
    axisMin: null,
    axisMax: null,
    colorPalette: 'tableau',
    chartData: {
      labels: ['Major', 'Minor', 'Diminished'],
      datasets: [{ label: 'E2E Chords', data: [12, 7, 2] }]
    }
  }),

  'musikisum/educandu-plugin-mei-studio': ctx => ({
    sourceUrl: ctx.media.mei.portableUrl,
    zoom: 0.35,
    spacingSystem: 4,
    measuresPerLine: 0,
    width: 100,
    copyrightNotice: 'E2E MEI copyright notice',
    soundEnabled: true,
    playbackEnabled: false,
    tempo: 1,
    removeSilence: true,
    voiceVolumes: {},
    highlightColor: '#000000',
    hiddenVoices: []
  })
};

export const PLUGIN_TYPES = Object.keys(PLUGIN_CONTENTS) as PluginType[];

export function pluginSlug(pluginType: string) {
  return `e2e-plugin-${pluginType.replace(/^.*\/educandu-plugin-/, '')}`;
}

export function pluginTitle(pluginType: string) {
  return `E2E Plugin ${pluginType.replace(/^.*\/educandu-plugin-/, '')}`;
}

// Sections of the plugin document: a heading (so the table of contents has something to list)
// and the plugin section itself.
export function pluginSections(ctx: ContentContext, pluginType: PluginType): SectionDefinition[] {
  return [
    { key: k(pluginType, 'heading'), type: 'markdown', content: { text: `# ${pluginTitle(pluginType)}`, width: 100 } },
    { key: k(pluginType, 'section'), type: pluginType, content: PLUGIN_CONTENTS[pluginType](ctx) }
  ];
}
