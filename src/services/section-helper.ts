import type PluginRegistry from '../plugins/plugin-registry.ts';
import type { DbDocumentSection } from '../domain/schemas/document-schemas.ts';
import deepEqual from 'fast-deep-equal';
import Logger from '../common/logger.ts';
import uniqueId from '../utils/unique-id.ts';
import cloneDeep from '../utils/clone-deep.ts';
import { consolidateCdnResourcesForSaving } from '../utils/cdn-resource-utils.ts';

const logger = new Logger(import.meta.url);

/** A section before its revision is created: the properties of a deletion and the revision can be missing */
export type SectionData = Pick<DbDocumentSection, 'key' | 'type' | 'content'> & Partial<DbDocumentSection>;

function checkPlausibility({
  section,
  ancestorSection = null
}: {
  section: SectionData;
  ancestorSection?: SectionData | null;
}) {
  if (!section.key || !section.type) {
    throw new Error('Section key and type must be specified');
  }

  if (ancestorSection && (!ancestorSection.key || !ancestorSection.type)) {
    throw new Error('Ancestor section key and type must be specified');
  }

  if (ancestorSection && ancestorSection.type !== section.type) {
    throw new Error(`Ancestor section has type ${ancestorSection.type} and cannot be changed to ${section.type}`);
  }
}

function createNewSectionRevisionFrom(data: SectionData): DbDocumentSection {
  const isDeleted = !data.content;
  return {
    revision: uniqueId.create(),
    key: data.key,
    deletedOn: isDeleted ? new Date(data.deletedOn!.getTime()) : null,
    deletedBy: isDeleted ? data.deletedBy! : null,
    deletedBecause: isDeleted ? data.deletedBecause! : null,
    type: data.type,
    content: isDeleted ? null : cloneDeep(data.content)
  };
}

export function createSectionRevision({
  section,
  ancestorSection = null,
  isRestoreOperation = false
}: {
  section: SectionData;
  ancestorSection?: DbDocumentSection | null;
  isRestoreOperation?: boolean;
}): DbDocumentSection {
  checkPlausibility({ section, ancestorSection });

  // If the section has no content, it could be ...
  if (!section.content) {
    // (a) ... the restore of a hard-deleted section
    if (isRestoreOperation) {
      // In this case the date, user and reason have to be defined:
      if (!section.deletedOn || !section.deletedBy || !section.deletedBecause) {
        throw new Error('Restoring a deleted section without deletion information is not allowed');
      }

      // If the deletion information is exactly the same as in the ancestor, we continue the revision:
      if (
        section.deletedOn.getTime() === ancestorSection?.deletedOn?.getTime()
        && section.deletedBy === ancestorSection?.deletedBy
        && section.deletedBecause === ancestorSection?.deletedBecause
      ) {
        logger.info(
          `Section has not changed compared to ancestor section with revision ${ancestorSection!.revision}, using the existing`
        );
        return cloneDeep(ancestorSection!);
      }

      // Otherwise we start a new revision:
      logger.info(`Creating new revision for section key ${section.key}`);
      return createNewSectionRevisionFrom(section);
    }

    // (b) ... the continuation of a hard-deleted ancestor section
    if (!isRestoreOperation && ancestorSection && !ancestorSection.content) {
      return cloneDeep(ancestorSection!);
    }

    // All other cases are not allowed
    throw new Error('Sections must specify a content');
  }

  // From here on we can be sure the new section has content!

  // If there is an ancestor section with the same key but the ancestor section has no content ...
  if (ancestorSection && !ancestorSection.content) {
    // ... it could be that we restore an earlier revision of a section before it has been hard-deleted
    if (isRestoreOperation) {
      // In this case we start a new revision:
      logger.info(`Creating new revision for section key ${section.key}`);
      return createNewSectionRevisionFrom(section);
    }

    // For all other cases we do not allow "reviving" sections
    throw new Error(`Ancestor section with key ${section.key} is deleted and cannot be changed`);
  }

  // From here on we can be sure the new section and the ancestor section (if existing) have content!

  // If there is an ancestor section with the same key and it has exactly the same content, we re-use the existing revision
  if (ancestorSection && deepEqual(ancestorSection.content, section.content)) {
    logger.info(
      `Section has not changed compared to ancestor section with revision ${ancestorSection!.revision}, using the existing`
    );
    return cloneDeep(ancestorSection!);
  }

  // Create a new section revision:
  logger.info(`Creating new revision for section key ${section.key}`);
  return createNewSectionRevisionFrom(section);
}

export function extractCdnResources(
  sections: Pick<DbDocumentSection, 'type' | 'content'>[],
  pluginRegistry: PluginRegistry
) {
  const rawCdnResources = sections.reduce<string[]>((cdnResources, section) => {
    const plugin = pluginRegistry.getRegisteredPlugin(section.type);
    return plugin && section.content
      ? [...cdnResources, ...plugin.info.getCdnResources(section.content).filter(resource => resource)]
      : cdnResources;
  }, []);

  return consolidateCdnResourcesForSaving(rawCdnResources);
}

export function validateSection(section: Pick<DbDocumentSection, 'type' | 'content'>, pluginRegistry: PluginRegistry) {
  if (section.content) {
    const plugin = pluginRegistry.getRegisteredPlugin(section.type);
    plugin?.info?.validateContent?.(section.content);
  }
}

export function validateSections(
  sections: Pick<DbDocumentSection, 'type' | 'content'>[],
  pluginRegistry: PluginRegistry
) {
  for (const section of sections) {
    validateSection(section, pluginRegistry);
  }
}

// The text is created synchronously, because Safari only lets a page write to the clipboard directly in the handler of
// a click. The origin makes sure that sections are only pasted on the site they were copied from.
export function createClipboardTextForSection(section: Pick<DbDocumentSection, 'type' | 'content'>, origin: string) {
  return JSON.stringify({ origin, type: section.type, content: section.content });
}

function _parseClipboardText(clipboardText: string) {
  try {
    return JSON.parse(clipboardText);
  } catch {
    return null;
  }
}

export function createNewSectionFromClipboardText(clipboardText: string, origin: string) {
  const clipboardObject = _parseClipboardText(clipboardText);
  const isValidSection =
    clipboardObject?.origin === origin
    && typeof clipboardObject.type === 'string'
    && typeof clipboardObject.content === 'object';

  return isValidSection
    ? { key: uniqueId.create(), type: clipboardObject.type, content: clipboardObject.content }
    : null;
}

export function redactSectionContent<Section extends Pick<DbDocumentSection, 'type' | 'content'>>({
  section,
  pluginRegistry,
  targetRoomId
}: {
  section: Section;
  pluginRegistry: PluginRegistry;
  targetRoomId: string | null;
}): Section {
  const plugin = pluginRegistry.getRegisteredPlugin(section.type);
  return plugin ? { ...section, content: plugin.info.redactContent(section.content, targetRoomId) } : section;
}
