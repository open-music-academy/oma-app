import { nanoid } from 'nanoid';
import Oboe from './instruments/oboe.ts';
import Horn from './instruments/horn.ts';
import Tuba from './instruments/tuba.ts';
import Harp from './instruments/harp.ts';
import Piano from './instruments/piano.ts';
import Viola from './instruments/viola.ts';
import Flute from './instruments/flute.ts';
import Guitar from './instruments/guitar.ts';
import Violin from './instruments/violin.ts';
import Bassoon from './instruments/bassoon.ts';
import Trumpet from './instruments/trumpet.ts';
import Timpani from './instruments/timpani.ts';
import Clarinet from './instruments/clarinet.ts';
import Trombone from './instruments/trombone.ts';
import ElectricBass from './instruments/e-bass.ts';
import DoubleBass from './instruments/double-bass.ts';
import CorAnglais from './instruments/cor-anglais.ts';
import Violoncello from './instruments/violoncello.ts';
import AltoRecorder from './instruments/a-recorder.ts';
import AltoSaxophone from './instruments/a-saxophone.ts';
import BassClarinet from './instruments/bass-clarinet.ts';
import SopranoRecorder from './instruments/s-recorder.ts';
import PiccoloFlute from './instruments/piccolo-flute.ts';
import TenorSaxophone from './instruments/t-saxophone.ts';
import ContraBassoon from './instruments/contra-bassoon.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import defaultInstrument from './instruments/default-instrument.ts';
import type { Instrument } from './orchestration-assistant-types.ts';

type InstrumentCollection = Record<string, Instrument>;

// section of instrument collections
const strings: InstrumentCollection = {
  violin: Violin,
  viola: Viola,
  violoncello: Violoncello,
  doublebass: DoubleBass,
  guitar: Guitar,
  electricbass: ElectricBass,
  piano: Piano,
  harp: Harp
};

const winds: InstrumentCollection = {
  sopranorecorder: SopranoRecorder,
  altorecorder: AltoRecorder,
  flute: Flute,
  piccoloflute: PiccoloFlute,
  oboe: Oboe,
  coranglais: CorAnglais,
  clarinet: Clarinet,
  bassclarinet: BassClarinet,
  bassoon: Bassoon,
  contrabassoon: ContraBassoon,
  altosaxophone: AltoSaxophone,
  tenorsaxophone: TenorSaxophone
};

const brass: InstrumentCollection = {
  horn: Horn,
  trumpet: Trumpet,
  trombone: Trombone,
  tuba: Tuba
};

const other: InstrumentCollection = {
  timpani: Timpani
};

const collection = { ...strings, ...winds, ...brass, ...other };

// section for helper functions

const uniqueById = <T extends { id: string }>(list: T[]) => {
  const seen = new Set<string>();
  return list.filter(item => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      return true;
    }
    return false;
  });
};

const getModalSectionObjects = (section: string, instrumentsSelection?: Instrument[]) => {
  let source;
  switch (section) {
    case 'strings':
      source = strings;
      break;
    case 'winds':
      source = winds;
      break;
    case 'brass':
      source = brass;
      break;
    case 'other':
      source = other;
      break;
    default:
      source = collection;
  }
  return Object.values(source).map(instr => {
    const content = Array.isArray(instrumentsSelection) ? instrumentsSelection.find(it => it.id === instr.id) : null;

    let name: string;
    if (content && typeof content.name === 'string' && content.name.trim()) {
      name = content.name;
    } else if (typeof instr.name === 'string' && instr.name.trim()) {
      name = instr.name;
    } else {
      name = '(unnamed)';
    }
    return { id: instr.id, name };
  });
};

const includesAll = (set: Set<string>, ids: string[]) => {
  if (!(set instanceof Set) || !Array.isArray(ids)) {
    return false;
  }
  return ids.every(id => set.has(id));
};

const includesAny = (set: Set<string>, ids: string[]) => {
  if (!(set instanceof Set) || !Array.isArray(ids)) {
    return false;
  }
  return ids.some(id => set.has(id));
};

const getDefaultInstrument = (_id?: string | null, name?: string): Instrument => {
  return defaultInstrument(`custom-${nanoid(10)}`, name);
};

const loadInstrumentsFromNames = (names: string[]) => {
  const selection: Instrument[] = [];
  if (Array.isArray(names) && names.length > 0) {
    names.forEach(name => {
      switch (name) {
        case 'tutti':
          selection.push(...Object.values(collection).map(item => cloneDeep(item)));
          break;
        case 'strings':
          selection.push(...Object.values(strings).map(item => cloneDeep(item)));
          break;
        case 'winds':
          selection.push(...Object.values(winds).map(item => cloneDeep(item)));
          break;
        case 'brass':
          selection.push(...Object.values(brass).map(item => cloneDeep(item)));
          break;
        default: {
          const instrument = collection?.[name];
          if (instrument) {
            selection.push(cloneDeep(instrument));
          }
          break;
        }
      }
    });
  }
  // Remove duplicates (first wins)
  const seen = new Set<string>();
  const unique = selection.filter(item => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
  return unique;
};

const loadInstrumentsFromIds = (ids?: string[] | null, contentList?: Instrument[]) => {
  if (!Array.isArray(ids) || ids.length === 0) {
    return [];
  }
  const selection = ids
    .filter(id => id && typeof id === 'string')
    .map(id => {
      const fromContent = Array.isArray(contentList) ? contentList.find(item => item?.id === id) : null;
      if (fromContent) {
        return fromContent;
      }
      const fromDefault = Object.values(collection).find(item => item?.id === id);
      return fromDefault && typeof fromDefault === 'object' ? cloneDeep(fromDefault) : null;
    })
    .filter(item => item !== null);
  return uniqueById(selection);
};

const getOrchestraSets: Record<string, string[]> = {
  orch1760: [
    'oap-default-flute',
    'oap-default-oboe',
    'oap-default-bassoon',
    'oap-default-horn',
    'oap-default-violin',
    'oap-default-viola',
    'oap-default-violoncello',
    'oap-default-doublebass'
  ],
  orch1810: [
    'oap-default-piccoloflute',
    'oap-default-flute',
    'oap-default-oboe',
    'oap-default-clarinet',
    'oap-default-bassoon',
    'oap-default-contrabassoon',
    'oap-default-horn',
    'oap-default-trumpet',
    'oap-default-trombone',
    'oap-default-timpani',
    'oap-default-violin',
    'oap-default-viola',
    'oap-default-violoncello',
    'oap-default-doublebass'
  ]
};

const getChamberSets: Record<string, string[]> = {
  string3: ['oap-default-violin', 'oap-default-viola', 'oap-default-violoncello'],
  piano3: ['oap-default-violin', 'oap-default-violoncello', 'oap-default-piano'],
  horn3: ['oap-default-horn', 'oap-default-violin', 'oap-default-piano'],
  piano4: ['oap-default-violin', 'oap-default-viola', 'oap-default-violoncello', 'oap-default-piano'],
  flute4: ['oap-default-flute', 'oap-default-violin', 'oap-default-viola', 'oap-default-violoncello'],
  clarinet5: ['oap-default-clarinet', 'oap-default-violin', 'oap-default-viola', 'oap-default-violoncello'],
  septett: [
    'oap-default-clarinet',
    'oap-default-horn',
    'oap-default-bassoon',
    'oap-default-violin',
    'oap-default-viola',
    'oap-default-violoncello'
  ],
  octett: [
    'oap-default-clarinet',
    'oap-default-horn',
    'oap-default-bassoon',
    'oap-default-violin',
    'oap-default-viola',
    'oap-default-violoncello',
    'oap-default-doublebass'
  ]
};

const getSets: Record<string, string[]> = { ...getOrchestraSets, ...getChamberSets };

const hasTheSameInstruments = (setA: string[], setB: string[]) => {
  return (
    Array.isArray(setA)
    && Array.isArray(setB)
    && setA.length === setB.length
    && setA.every(instr => setB.includes(instr))
  );
};

const instrumentsProvider = {
  getOrchestraSets,
  getChamberSets,
  getSets,
  uniqueById,
  includesAll,
  includesAny,
  getDefaultInstrument,
  hasTheSameInstruments,
  getModalSectionObjects,
  loadInstrumentsFromIds,
  loadInstrumentsFromNames
};

export default instrumentsProvider;
