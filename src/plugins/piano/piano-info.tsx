import * as z from 'zod';
import React from 'react';
import PianoIcon from './icons/piano-icon.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { NoteSequence, PianoTest } from './piano-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  keyRange: z
    .strictObject({
      first: z.number().min(0).max(56),
      last: z.number().min(0).max(56)
    })
    .optional(),
  midiTrackTitle: z.string(),
  colors: z
    .strictObject({
      blackKey: z.string().min(1),
      whiteKey: z.string().min(1),
      activeKey: z.string().min(1),
      correct: z.string().min(1),
      answer: z.string().min(1),
      wrong: z.string().min(1)
    })
    .optional(),
  sampleType: z.string().min(1),
  tests: z.array(z.any())
});

export type PianoContent = Omit<z.infer<typeof contentSchema>, 'tests'> & { tests: PianoTest[] };

class PianoInfo implements PluginInfo<PianoContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'benewagner/educandu-plugin-piano';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('benewagner/educandu-plugin-piano:name');
  }

  getIcon() {
    return <PianoIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./piano-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./piano-editor.tsx')).default;
  }

  getDefaultCustomNoteSequence(): NoteSequence {
    return {
      abc: 'C',
      abcNoteNameSequence: ['C'],
      clef: 'treble',
      filteredAbc: 'C',
      midiNoteNameSequence: ['C4'],
      midiValueSequence: [60],
      noteRange: { first: 19, last: 39 }
    };
  }

  getDefaultTest(): PianoTest {
    const defaultIntervalCheckboxStates = {
      all: false,
      prime: false,
      second: {
        minor: true,
        major: true
      },
      third: {
        minor: true,
        major: true
      },
      fourth: true,
      tritone: false,
      fifth: true,
      sixth: {
        minor: true,
        major: true
      },
      seventh: {
        minor: true,
        major: true
      },
      octave: false
    };

    return {
      exerciseType: '',
      intervalNoteRange: { first: 12, last: 39 },
      chordNoteRange: { first: 12, last: 39 },
      noteSequenceNoteRange: { first: 19, last: 39 },
      whiteKeysOnly: false,
      numberOfNotes: 4,
      clef: 'treble',
      isCustomNoteSequence: false,
      customNoteSequences: [this.getDefaultCustomNoteSequence()],
      intervalAllowsLargeIntervals: false,
      chordAllowsLargeIntervals: false,
      noteSequenceAllowsLargeIntervals: false,
      directionCheckboxStates: {
        up: true,
        down: false
      },
      triadCheckboxStates: {
        majorTriad: true,
        minorTriad: true,
        diminished: false,
        augmented: false
      },
      seventhChordCheckboxStates: {
        majorTriadMinorSeventh: false,
        majorTriadMajorSeventh: false,
        minorTriadMinorSeventh: false,
        minorTriadMajorSeventh: false,
        halfDiminished: false,
        diminishedSeventh: false
      },
      inversionCheckboxStates: {
        fundamental: true,
        firstInversion: false,
        secondInversion: false,
        thirdInversion: false
      },
      intervalCheckboxStates: {
        ...defaultIntervalCheckboxStates
      },
      noteSequenceCheckboxStates: {
        ...defaultIntervalCheckboxStates
      }
    };
  }

  getDefaultContent(): PianoContent {
    return {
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
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: PianoContent) {
    return cloneDeep(content);
  }

  redactContent(content: PianoContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: PianoContent) {
    const cdnResources: string[] = [];

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default PianoInfo;
