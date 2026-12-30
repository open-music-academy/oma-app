import mdiffNs from 'mdiff';
import unidiffNs from 'unidiff';
import cloneDeep from './clone-deep.ts';
import type { ValueOf } from '../domain/constants.ts';
import Logger from '../common/logger.ts';
import { prettyPrintValue } from './string-utils.ts';
import { parseDiff, tokenize, markEdits, type HunkData, type HunkTokens } from 'react-diff-view';
import type PluginRegistry from '../plugins/plugin-registry.ts';

// Depending on the bundler, a CommonJS module is the import itself or its default export
type Mdiff = (a: string[], b: string[]) => { getLcs(): string[] };
type Unidiff = typeof unidiffNs;

const mdiff: Mdiff = (mdiffNs as unknown as { default?: Mdiff }).default || (mdiffNs as unknown as Mdiff);
const unidiff: Unidiff = (unidiffNs as unknown as { default?: Unidiff }).default || (unidiffNs as unknown as Unidiff);

const logger = new Logger(import.meta.url);

export const SECTION_CHANGE_TYPE = {
  unchanged: 'unchanged',
  added: 'added',
  removed: 'removed',
  movedHere: 'movedHere',
  movedUp: 'movedUp',
  movedDown: 'movedDown'
} as const;

export type SectionChangeType = ValueOf<typeof SECTION_CHANGE_TYPE>;

// These must not be modified as the diff libraries also use those values!
export const DIFF_TYPE = {
  add: 'add',
  delete: 'delete',
  modify: 'modify'
} as const;

export type DiffType = ValueOf<typeof DIFF_TYPE>;

type Section = {
  key: string;
  type: string;
  content: unknown;
};

// A revision as the server maps it for the client
type DocumentRevision<S extends Section = Section> = {
  sections: S[];
  createdBy: { _id: string };
  publicContext?: { allowedEditors: { _id: string }[] } | null;
};

type RegisteredPlugin = NonNullable<ReturnType<PluginRegistry['getRegisteredPlugin']>>;

function mapSectionChangeTypeToDiffType(sectionChangeType: SectionChangeType) {
  switch (sectionChangeType) {
    case SECTION_CHANGE_TYPE.added:
      return DIFF_TYPE.add;
    case SECTION_CHANGE_TYPE.removed:
      return DIFF_TYPE.delete;
    default:
      return DIFF_TYPE.modify;
  }
}

export function getInterleavedSectionsChanges(oldSectionKeys: string[], newSectionKeys: string[]) {
  const oldSectionKeySet = new Set(oldSectionKeys);
  const newSectionKeySet = new Set(newSectionKeys);
  const orderedCommonKeysInOldSection = oldSectionKeys.filter(value => newSectionKeySet.has(value));
  const orderedCommonKeysInNewSection = newSectionKeys.filter(value => oldSectionKeySet.has(value));
  const longestCommonSubsequence = mdiff(orderedCommonKeysInOldSection, orderedCommonKeysInNewSection).getLcs();
  const nonMovedSectionKeySet = new Set(longestCommonSubsequence);
  const movedSectionKeySet = new Set(orderedCommonKeysInNewSection.filter(value => !nonMovedSectionKeySet.has(value)));

  const result: [sectionKey: string, changeType: SectionChangeType][] = [];
  const processedSectionKeys = new Set<string>();
  let indexInOldSections = 0;
  let indexInNewSections = 0;

  while (indexInOldSections < oldSectionKeys.length || indexInNewSections < newSectionKeys.length) {
    const oldSectionKey = oldSectionKeys[indexInOldSections] ?? null;
    const newSectionKey = newSectionKeys[indexInNewSections] ?? null;

    const hasSectionBeenInTheSamePlace = oldSectionKey === newSectionKey;
    const hasSectionBeenAdded = newSectionKey !== null && !oldSectionKeySet.has(newSectionKey);
    const hasSectionBeenDeleted = oldSectionKey !== null && !newSectionKeySet.has(oldSectionKey);
    const hasSectionBeenMovedToHere = newSectionKey !== null && movedSectionKeySet.has(newSectionKey);
    const hasSectionBeenMovedFromHere = oldSectionKey !== null && movedSectionKeySet.has(oldSectionKey);

    if (hasSectionBeenInTheSamePlace) {
      result.push([oldSectionKey, SECTION_CHANGE_TYPE.unchanged]);
      processedSectionKeys.add(oldSectionKey);
      indexInOldSections += 1;
      indexInNewSections += 1;
    } else if (hasSectionBeenAdded) {
      result.push([newSectionKey, SECTION_CHANGE_TYPE.added]);
      processedSectionKeys.add(newSectionKey);
      indexInNewSections += 1;
    } else if (hasSectionBeenDeleted) {
      result.push([oldSectionKey, SECTION_CHANGE_TYPE.removed]);
      processedSectionKeys.add(oldSectionKey);
      indexInOldSections += 1;
    } else if (hasSectionBeenMovedToHere) {
      result.push([newSectionKey, SECTION_CHANGE_TYPE.movedHere]);
      processedSectionKeys.add(newSectionKey);
      indexInNewSections += 1;
    } else if (hasSectionBeenMovedFromHere) {
      result.push([
        oldSectionKey,
        processedSectionKeys.has(oldSectionKey) ? SECTION_CHANGE_TYPE.movedUp : SECTION_CHANGE_TYPE.movedDown
      ]);
      processedSectionKeys.add(oldSectionKey);
      indexInOldSections += 1;
    } else {
      logger.fatal('Unexpected case while creating section diff', {
        oldSectionKeys,
        newSectionKeys,
        indexInOldSections,
        indexInNewSections
      });
      return [];
    }
  }

  return result;
}

function getMetadataTextRepresentation(documentRevision: DocumentRevision | null) {
  if (!documentRevision) {
    return '';
  }

  // biome-ignore lint/suspicious/noExplicitAny: the copy is changed to the form in which it is shown
  const clonedRevision: any = cloneDeep(documentRevision);

  delete clonedRevision.sections;
  clonedRevision.createdBy = clonedRevision.createdBy._id;
  if (clonedRevision.publicContext) {
    clonedRevision.publicContext.allowedEditors = clonedRevision.publicContext.allowedEditors.map(
      (editor: { _id: string }) => editor._id
    );
  }

  return prettyPrintValue(clonedRevision);
}

function getSectionTextRepresentation(section: Section | null | undefined, plugin: RegisteredPlugin | null) {
  if (!section?.content || !plugin) {
    return '';
  }

  return typeof plugin.info.getTextRepresentation === 'function'
    ? plugin.info.getTextRepresentation(section.content) || ''
    : prettyPrintValue(section.content);
}

function createHunksFromChangedText(oldText: string, newText: string): HunkData[] {
  const unifiedDiff = unidiff.formatLines(unidiff.diffLines(oldText, newText), { context: Number.MAX_VALUE });
  const [diff] = parseDiff(unifiedDiff, { nearbySequences: 'zip' });
  return diff.hunks;
}

function createPseudoHunksFromUnchangedText(text: string): HunkData[] {
  const changes = text.split('\n').map((line, index) => ({
    content: line,
    isNormal: true as const,
    newLineNumber: index + 1,
    oldLineNumber: index + 1,
    type: 'normal' as const
  }));
  return [
    {
      content: text,
      changes,
      isPlain: false,
      newLines: changes.length,
      newStart: 1,
      oldLines: changes.length,
      oldStart: 1
    } as HunkData
  ];
}

function createDiff(oldText: string, newText: string, type: DiffType) {
  let hunks: HunkData[];
  if (oldText !== newText) {
    hunks = createHunksFromChangedText(oldText, newText);
  } else if (oldText.length) {
    hunks = createPseudoHunksFromUnchangedText(oldText);
  } else {
    hunks = [];
  }

  let tokens: HunkTokens | null;
  try {
    tokens = hunks ? tokenize(hunks, { highlight: false, enhancers: [markEdits(hunks, { type: 'block' })] }) : null;
  } catch {
    tokens = null;
  }

  return { type, hunks, tokens };
}

export function createDocumentRevisionComparison<S extends Section>(
  oldDocumentRevision: DocumentRevision<S>,
  newDocumentRevision: DocumentRevision<S>,
  pluginRegistry: PluginRegistry
) {
  const oldSectionKeys = oldDocumentRevision.sections.map(section => section.key);
  const newSectionKeys = newDocumentRevision.sections.map(section => section.key);
  const oldSectionsByKey = new Map(oldDocumentRevision.sections.map(section => [section.key, section]));
  const newSectionsByKey = new Map(newDocumentRevision.sections.map(section => [section.key, section]));
  const interleavedSectionKeys = getInterleavedSectionsChanges(oldSectionKeys, newSectionKeys);

  const oldMetadataText = getMetadataTextRepresentation(oldDocumentRevision);
  const newMetadataText = getMetadataTextRepresentation(newDocumentRevision);
  const metadataDiff = createDiff(oldMetadataText, newMetadataText, DIFF_TYPE.modify);
  const metadata = {
    key: 'metadata',
    diff: metadataDiff
  };

  const sections = interleavedSectionKeys.map(([sectionKey, changeType]) => {
    const oldSection = changeType === SECTION_CHANGE_TYPE.added ? null : oldSectionsByKey.get(sectionKey);
    const newSection = changeType === SECTION_CHANGE_TYPE.removed ? null : newSectionsByKey.get(sectionKey);
    const sectionType = oldSection?.type || newSection!.type;
    const plugin = pluginRegistry.getRegisteredPlugin(sectionType) || null;
    const oldSectionText = getSectionTextRepresentation(oldSection, plugin);
    const newSectionText = getSectionTextRepresentation(newSection, plugin);
    const diffType = mapSectionChangeTypeToDiffType(changeType);
    const diff = createDiff(oldSectionText, newSectionText, diffType);

    return {
      key: [sectionKey, changeType].join('|'),
      targetKey: '',
      diff,
      plugin,
      changeType,
      oldSection,
      newSection,
      sectionType
    };
  });

  for (const section of sections) {
    if (section.changeType === SECTION_CHANGE_TYPE.movedDown || section.changeType === SECTION_CHANGE_TYPE.movedUp) {
      const targetSection = sections.find(s => s.changeType === SECTION_CHANGE_TYPE.movedHere);
      if (targetSection) {
        section.targetKey = targetSection.key;
        targetSection.targetKey = section.key;
      }
    }
  }

  return {
    oldDocumentRevision,
    newDocumentRevision,
    metadata,
    sections
  };
}
