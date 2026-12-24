// The files that the resource selector's screens and viewers show (formerly the prop-types shapes commonMediaFileShape,
// mediaLibraryItemShape and wikimediaFileShape in src/ui/default-prop-types.js)

type UserRef = { _id: string; displayName: string };

export type CommonMediaFile = {
  _id: string;
  name: string;
  url: string;
  portableUrl: string;
  createdOn: string;
  size: number;
};

export type MediaLibraryItem = CommonMediaFile & {
  resourceType: string;
  contentType: string;
  createdBy: UserRef;
  updatedBy: UserRef;
  updatedOn: string;
  shortDescription: string;
  languages: string[];
  licenses: string[];
  allRightsReserved: boolean;
  tags: string[];
};

export type WikimediaFile = {
  pageId: number;
  pageUrl: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  updatedOn?: string;
  size: number;
  mimeType: string;
};
