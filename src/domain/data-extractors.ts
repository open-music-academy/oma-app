import type { DbRoomMediaItem } from './schemas/room-media-item-schemas.ts';
import type { DbMediaTrashItem } from './schemas/media-trash-item-schemas.ts';
import type { DbMediaLibraryItem } from './schemas/media-library-item-schemas.ts';
import type { DbDocument, DbDocumentRevision, DbDocumentSection } from './schemas/document-schemas.ts';

// Projections of documents and revisions do not have all of the properties
type DocumentOrRevision = Partial<
  Pick<DbDocument, 'createdBy' | 'updatedBy' | 'contributors'> & Pick<DbDocumentRevision, 'publicContext'>
> & { sections?: Pick<DbDocumentSection, 'deletedBy'>[] };

type MediaLibraryItem = Pick<DbMediaLibraryItem, 'createdBy' | 'updatedBy'>;
type MediaTrashItem = Pick<DbMediaTrashItem, 'createdBy'> & { originalItem: MediaLibraryItem };
type RoomMediaItem = Pick<DbRoomMediaItem, 'createdBy'>;

const fillUserIdSetForDocOrRevision = (docOrRev: DocumentOrRevision, set: Set<string>) => {
  if (docOrRev.createdBy) {
    set.add(docOrRev.createdBy);
  }
  if (docOrRev.updatedBy) {
    set.add(docOrRev.updatedBy);
  }
  if (docOrRev.contributors) {
    docOrRev.contributors.forEach(contributor => set.add(contributor));
  }
  if (docOrRev.sections) {
    docOrRev.sections.forEach(section => {
      if (section.deletedBy) {
        set.add(section.deletedBy);
      }
    });
  }
  if (docOrRev.publicContext) {
    docOrRev.publicContext.allowedEditors.forEach(allowedEditor => set.add(allowedEditor));
  }
  return set;
};

export const extractUserIdsFromDocsOrRevisions = (docsOrRevisions: DocumentOrRevision[]) => {
  const idsSet = docsOrRevisions.reduce(
    (set, docOrRev) => fillUserIdSetForDocOrRevision(docOrRev, set),
    new Set<string>()
  );
  return [...idsSet];
};

const fillUserIdSetForMediaLibraryItems = (mediaLibraryItem: MediaLibraryItem, set: Set<string>) => {
  set.add(mediaLibraryItem.createdBy);
  set.add(mediaLibraryItem.updatedBy);
  return set;
};

const fillUserIdSetForMediaTrashItems = (mediaTrashItem: MediaTrashItem, set: Set<string>) => {
  set.add(mediaTrashItem.createdBy);
  set.add(mediaTrashItem.originalItem.createdBy);
  set.add(mediaTrashItem.originalItem.updatedBy);
  return set;
};

export const extractUserIdsFromMediaLibraryItems = (mediaLibraryItems: MediaLibraryItem[]) => {
  const idsSet = mediaLibraryItems.reduce(
    (set, item) => fillUserIdSetForMediaLibraryItems(item, set),
    new Set<string>()
  );
  return [...idsSet];
};

export const extractUserIdsFromMediaTrashItems = (mediaTrashItems: MediaTrashItem[]) => {
  const idsSet = mediaTrashItems.reduce((set, item) => fillUserIdSetForMediaTrashItems(item, set), new Set<string>());
  return [...idsSet];
};

const fillUserIdSetForRoomMediaItems = (roomMediaItem: RoomMediaItem, set: Set<string>) => {
  set.add(roomMediaItem.createdBy);
  return set;
};

export const extractUserIdsFromRoomMediaItems = (roomMediaItems: RoomMediaItem[]) => {
  const idsSet = roomMediaItems.reduce((set, item) => fillUserIdSetForRoomMediaItems(item, set), new Set<string>());
  return [...idsSet];
};
