import urlUtils from './url-utils.ts';
import { MEDIA_SEARCH_RESOURCE_TYPE, type ValueOf } from '../domain/constants.ts';

const WIKIMEDIA_COMMONS_PAGE_URL_PREFIX = 'https://commons.wikimedia.org/wiki/File:';

export const WIKIMEDIA_COMMONS_API_URL = 'https://commons.wikimedia.org/w/api.php';

export const WIKIMEDIA_API_FILE_TYPE = {
  bitmap: 'bitmap',
  drawing: 'drawing',
  video: 'video',
  audio: 'audio',
  pdf: 'pdf'
} as const;

type WikimediaApiFileType = ValueOf<typeof WIKIMEDIA_API_FILE_TYPE>;

type WikimediaResponse = {
  continue?: { continue?: string; gsroffset?: number };
  query?: { pages?: Record<string, WikimediaPage> };
};

type WikimediaPage = {
  pageid: number;
  canonicalurl: string;
  title: string;
  touched: string;
  imageinfo?: { url: string; thumburl: string; size: number; mime: string }[];
};

export function mapSearchResourceTypeToWikimediaApiFileTypes(searchResourceType: string) {
  const fileTypes: WikimediaApiFileType[] = [];
  if (
    searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.image
    || searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.any
  ) {
    fileTypes.push(WIKIMEDIA_API_FILE_TYPE.bitmap);
    fileTypes.push(WIKIMEDIA_API_FILE_TYPE.drawing);
  }
  if (
    searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.video
    || searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.any
  ) {
    fileTypes.push(WIKIMEDIA_API_FILE_TYPE.video);
  }
  if (
    searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.audio
    || searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.any
  ) {
    fileTypes.push(WIKIMEDIA_API_FILE_TYPE.audio);
  }
  if (searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.pdf || searchResourceType === MEDIA_SEARCH_RESOURCE_TYPE.any) {
    fileTypes.push(WIKIMEDIA_API_FILE_TYPE.pdf);
  }
  return fileTypes;
}

export function processWikimediaResponse(responseData: WikimediaResponse) {
  const continueEntry = responseData.continue?.continue ?? '';
  const nextOffset = responseData.continue?.gsroffset ?? -1;
  const canContinue = continueEntry.includes('gsroffset') && typeof nextOffset === 'number' && nextOffset > 0;

  const files = Object.values(responseData.query?.pages || {})
    .flatMap(page => (page.imageinfo?.length ? [{ page, imageInfo: page.imageinfo[0] }] : []))
    .map(({ page, imageInfo }) => ({
      pageId: page.pageid,
      pageUrl: page.canonicalurl,
      name: page.title.replace(/^File:/, ''),
      url: imageInfo.url,
      thumbnailUrl: imageInfo.thumburl,
      updatedOn: page.touched,
      size: imageInfo.size,
      mimeType: imageInfo.mime
    }));

  return {
    canContinue,
    nextOffset,
    files
  };
}

export function getWikimediaPageFromUrl(url: string) {
  return `${WIKIMEDIA_COMMONS_PAGE_URL_PREFIX}${urlUtils.getFileName(url)}`;
}
