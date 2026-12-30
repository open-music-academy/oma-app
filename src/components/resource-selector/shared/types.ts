import type { MEDIA_SEARCH_RESOURCE_TYPE, ValueOf } from '../../../domain/constants.ts';
import type { processWikimediaResponse } from '../../../utils/wikimedia-utils.ts';
import type { ClientMediaLibraryItem, ClientRoomMediaItem } from '../../../ui/client-types.ts';

// The files that the resource selector's screens and viewers show

export type CommonMediaFile = Pick<ClientRoomMediaItem, '_id' | 'name' | 'url' | 'portableUrl' | 'createdOn' | 'size'>;

export type MediaLibraryItem = ClientMediaLibraryItem;

export type WikimediaFile = ReturnType<typeof processWikimediaResponse>['files'][number];

export type MediaSearchParams = { searchTerm: string; searchResourceType: ValueOf<typeof MEDIA_SEARCH_RESOURCE_TYPE> };

/** The metadata of a media library item that the user enters */
export type MediaLibraryItemMetadata = Pick<
  MediaLibraryItem,
  'shortDescription' | 'languages' | 'licenses' | 'allRightsReserved' | 'tags'
>;
