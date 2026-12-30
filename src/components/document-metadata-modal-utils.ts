import type { ValueOf } from '../domain/constants.ts';
import type { ClientRoom } from '../ui/client-types.ts';
import type { TFunction } from 'i18next';
import type { UiLanguage } from '../resources/ui-language.ts';
import inputValidators from '../utils/input-validators.ts';
import {
  maxDocumentShortDescriptionLength,
  maxDocumentTagLength,
  minDocumentTagLength
} from '../domain/validation-constants.ts';

export type DocumentMetadataModalMode = ValueOf<typeof DOCUMENT_METADATA_MODAL_MODE>;

export type CloningStrategy = ValueOf<typeof CLONING_STRATEGY>;

type FieldValidation = { required?: boolean; validateStatus: 'success' | 'error'; help: string | null };

export const DOCUMENT_METADATA_MODAL_MODE = {
  create: 'create',
  update: 'update',
  clone: 'clone',
  publish: 'publish'
} as const;

export const CLONING_STRATEGY = {
  none: 'none',
  cloneWithinArea: 'cloneWithinArea',
  crossCloneIntoRoom: 'crossCloneIntoRoom',
  crossCloneIntoPublicArea: 'crossCloneIntoPublicArea'
} as const;

export function getCloningOptions({
  mode,
  documentToClone,
  availableRooms,
  t
}: {
  mode: DocumentMetadataModalMode;
  documentToClone: { roomId?: string | null } | null;
  availableRooms: Pick<ClientRoom, '_id' | 'name'>[];
  t: TFunction;
}): { strategyOptions: { label: string; value: CloningStrategy }[]; roomOptions: { label: string; value: string }[] } {
  if (mode !== DOCUMENT_METADATA_MODAL_MODE.clone) {
    return {
      strategyOptions: [{ label: '', value: CLONING_STRATEGY.none }],
      roomOptions: []
    };
  }

  const roomOptions = availableRooms
    .filter(room => room._id !== documentToClone!.roomId)
    .map(room => ({
      label: room.name,
      value: room._id
    }));

  const strategyOptions: { label: string; value: CloningStrategy }[] = [];

  if (documentToClone!.roomId) {
    strategyOptions.push({
      label: t('cloningStrategy_cloneWithinArea_fromRoom'),
      value: CLONING_STRATEGY.cloneWithinArea
    });
  }

  strategyOptions.push({
    label: documentToClone!.roomId
      ? t('cloningStrategy_crossCloneIntoRoom_fromRoom')
      : t('cloningStrategy_crossCloneIntoRoom_fromPublicArea'),
    value: CLONING_STRATEGY.crossCloneIntoRoom
  });

  if (documentToClone!.roomId) {
    strategyOptions.push({
      label: t('cloningStrategy_crossCloneIntoPublicArea'),
      value: CLONING_STRATEGY.crossCloneIntoPublicArea
    });
  }

  return { strategyOptions, roomOptions };
}

export function getValidationState({
  cloningStrategy,
  cloningTargetRoomId,
  title,
  shortDescription,
  slug,
  tags,
  t
}: {
  cloningStrategy: CloningStrategy;
  cloningTargetRoomId: string;
  title: string;
  shortDescription: string;
  slug: string;
  tags: string[];
  t: TFunction;
}): Record<'cloningTargetRoomId' | 'title' | 'shortDescription' | 'slug' | 'tags', FieldValidation> {
  const isValidCloningTargetRoomId = cloningStrategy !== CLONING_STRATEGY.crossCloneIntoRoom || !!cloningTargetRoomId;
  const isValidTitle = !!title.trim();
  const isValidShortDescription = shortDescription.length <= maxDocumentShortDescriptionLength;
  const isValidSlug = !slug || inputValidators.isValidSlug(slug);
  const areValidTags = tags.every((tag: string) => inputValidators.isValidTag({ tag }));

  return {
    cloningTargetRoomId: {
      required: true,
      validateStatus: isValidCloningTargetRoomId ? 'success' : 'error',
      help: isValidCloningTargetRoomId ? null : t('roomRequired')
    },
    title: {
      required: true,
      validateStatus: isValidTitle ? 'success' : 'error',
      help: isValidTitle ? null : t('titleRequired')
    },
    shortDescription: {
      validateStatus: isValidShortDescription ? 'success' : 'error',
      help: isValidShortDescription ? null : t('descriptionTooLong', { maxChars: maxDocumentShortDescriptionLength })
    },
    slug: {
      validateStatus: isValidSlug ? 'success' : 'error',
      help: isValidSlug ? null : t('common:invalidSlug')
    },
    tags: {
      validateStatus: areValidTags ? 'success' : 'error',
      help: areValidTags ? null : t('invalidTags', { minChars: minDocumentTagLength, maxChars: maxDocumentTagLength })
    }
  };
}

export function determineActualTemplateDocumentId({
  mode,
  documentToClone,
  useTemplateDocument,
  defaultTemplateDocumentId
}: {
  mode: DocumentMetadataModalMode;
  documentToClone: { _id: string } | null;
  useTemplateDocument: boolean;
  defaultTemplateDocumentId: string | null;
}) {
  switch (mode) {
    case DOCUMENT_METADATA_MODAL_MODE.clone:
      return documentToClone!._id;
    case DOCUMENT_METADATA_MODAL_MODE.create:
      return useTemplateDocument ? defaultTemplateDocumentId : null;
    case DOCUMENT_METADATA_MODAL_MODE.update:
    case DOCUMENT_METADATA_MODAL_MODE.publish:
      return null;
    default:
      throw new Error(`Invalid document metadata modal mode: '${mode}'`);
  }
}

export function determineDocumentRoomId({
  mode,
  initialDocumentMetadata,
  documentToClone,
  cloningStrategy,
  cloningTargetRoomId
}: {
  mode: DocumentMetadataModalMode;
  initialDocumentMetadata: { roomId?: string | null };
  documentToClone: { roomId?: string | null } | null;
  cloningStrategy: CloningStrategy;
  cloningTargetRoomId: string;
}) {
  switch (mode) {
    case DOCUMENT_METADATA_MODAL_MODE.clone:
      switch (cloningStrategy) {
        case CLONING_STRATEGY.cloneWithinArea:
          return documentToClone!.roomId || null;
        case CLONING_STRATEGY.crossCloneIntoRoom:
          return cloningTargetRoomId;
        case CLONING_STRATEGY.crossCloneIntoPublicArea:
          return null;
        default:
          throw new Error(`Invalid cloning strategy: '${cloningStrategy}'`);
      }
    case DOCUMENT_METADATA_MODAL_MODE.create:
    case DOCUMENT_METADATA_MODAL_MODE.update:
      return initialDocumentMetadata.roomId || null;
    case DOCUMENT_METADATA_MODAL_MODE.publish:
      return null;
    default:
      throw new Error(`Invalid document metadata modal mode: '${mode}'`);
  }
}

export function getDialogTitle(mode: DocumentMetadataModalMode, t: TFunction) {
  switch (mode) {
    case DOCUMENT_METADATA_MODAL_MODE.clone:
      return t('duplicateDocument');
    case DOCUMENT_METADATA_MODAL_MODE.create:
      return t('newDocument');
    case DOCUMENT_METADATA_MODAL_MODE.update:
      return t('editDocument');
    case DOCUMENT_METADATA_MODAL_MODE.publish:
      return t('publishDocument');
    default:
      throw new Error(`Invalid document metadata modal mode: '${mode}'`);
  }
}

export function getDialogOkButtonText(mode: DocumentMetadataModalMode, t: TFunction) {
  switch (mode) {
    case DOCUMENT_METADATA_MODAL_MODE.clone:
      return t('common:duplicate');
    case DOCUMENT_METADATA_MODAL_MODE.create:
      return t('common:create');
    case DOCUMENT_METADATA_MODAL_MODE.update:
      return t('common:save');
    case DOCUMENT_METADATA_MODAL_MODE.publish:
      return t('common:publish');
    default:
      throw new Error(`Invalid document metadata modal mode: '${mode}'`);
  }
}

export function getDefaultLanguageFromUiLanguage(uiLanguage: UiLanguage) {
  switch (uiLanguage) {
    case 'de':
      return 'de';
    default:
      return 'en';
  }
}
