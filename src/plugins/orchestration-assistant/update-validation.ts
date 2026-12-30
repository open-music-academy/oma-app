import version from './version.ts';
import cloneDeep from '../../utils/clone-deep.js';
import { getDefaultContent } from './default-content.ts';
import type { Instrument } from './orchestration-assistant-types.ts';
import type { OrchestrationAssistantContent } from './orchestration-assistant-info.tsx';

// The content with all keys the current version knows
type CheckedContent = ReturnType<typeof getDefaultContent>;

// ---------- Helpers ----------
const MAJOR = version.MAJOR;
const MINOR = version.MINOR;
const PATCH = version.PATCH;
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

function sanitizeInstrumentItem(instrument: Instrument): Instrument {
  // These props have to match instruments props in instrumentselections of info file
  // Props can be added or deleted during major or minor updates here
  return {
    id: instrument.id,
    name: instrument.name,
    begin: instrument.begin,
    end: instrument.end,
    before: instrument.before,
    after: instrument.after,
    color: instrument.color,
    de: instrument.de,
    en: instrument.en
  };
}

// ---------- sanitize instruments ----------
function sanitizeInstrumentCollection(dbCollection: unknown) {
  if (!Array.isArray(dbCollection)) {
    return [];
  }
  const sanitizedColl: Instrument[] = [];
  for (let index = 0; index < dbCollection.length; index += 1) {
    const instrument = dbCollection[index];
    if (instrument && typeof instrument === 'object') {
      sanitizedColl.push(sanitizeInstrumentItem(instrument));
    }
  }
  return sanitizedColl;
}

function validateContentAfterUpdates(dbContent: OrchestrationAssistantContent, p: number) {
  const updatedContent: Record<string, unknown> = getDefaultContent();

  const dbClonedContent = cloneDeep(dbContent) as Record<string, unknown>;

  for (const key of Object.keys(updatedContent)) {
    if (key !== 'instrumentsSelection' && key !== 'customInstrumentsCache') {
      // add missing keys
      if (!Object.hasOwn(dbClonedContent, key)) {
        dbClonedContent[key] = updatedContent[key];
      }
    } else {
      // sanitize instrument collections
      dbClonedContent[key] = sanitizeInstrumentCollection(dbClonedContent[key]);
    }
  }

  // entferne unbekannte Keys
  for (const key of Object.keys(dbClonedContent)) {
    if (!Object.hasOwn(updatedContent, key)) {
      delete dbClonedContent[key];
    }
  }

  dbClonedContent._v = `${MAJOR}.${MINOR}.${p}`;
  return dbClonedContent as CheckedContent;
}

// ---------- Public API ----------
function checkContentAfterUpdate(dbContent: OrchestrationAssistantContent): CheckedContent {
  const v = dbContent?._v;

  if (typeof v === 'string') {
    const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
    if (m) {
      const [, majStr, minStr, patStr] = m;
      const major = Number.parseInt(majStr, 10);
      const minor = Number.parseInt(minStr, 10);
      const patch = Number.parseInt(patStr, 10);
      if (isNum(major) && isNum(minor) && isNum(patch) && major === MAJOR && minor === MINOR && patch === PATCH) {
        return dbContent as CheckedContent; // if version matching return
      }
    }
  }
  return validateContentAfterUpdates(dbContent, PATCH);
}

const updateValidation = {
  checkContentAfterUpdate
};
export default updateValidation;
