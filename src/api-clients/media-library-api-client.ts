import type { z } from 'zod';
import type { mediaLibraryItemMetadataBodySchema } from '../domain/schemas/media-library-item-schemas.ts';
import HttpClient from './http-client.ts';
import urlUtils from '../utils/url-utils.ts';

type MediaLibraryItemMetadata = z.infer<typeof mediaLibraryItemMetadataBodySchema>;

class MediaLibraryApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  queryMediaLibraryItems({ query, resourceTypes }: { query: string; resourceTypes: string[] }) {
    return this.httpClient
      .get(`/api/v1/media-library/items?${urlUtils.composeQueryString({ query, resourceTypes })}`, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  findMediaLibraryItem({ url }: { url: string }) {
    return this.httpClient
      .get(`/api/v1/media-library/items/${encodeURIComponent(url)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  createMediaLibraryItem({
    file,
    shortDescription,
    languages,
    allRightsReserved,
    licenses,
    tags
  }: { file: File } & MediaLibraryItemMetadata) {
    const formData = new FormData();
    formData.append('metadata', JSON.stringify({ shortDescription, languages, allRightsReserved, licenses, tags }));
    formData.append('file', file, file.name);

    const request = this.httpClient.post('/api/v1/media-library/items', formData, {
      responseType: 'json'
    });

    return request.then(res => res.data);
  }

  updateMediaLibraryItem({
    mediaLibraryItemId,
    shortDescription,
    languages,
    allRightsReserved,
    licenses,
    tags
  }: { mediaLibraryItemId: string } & MediaLibraryItemMetadata) {
    return this.httpClient
      .patch(
        `/api/v1/media-library/items/${encodeURIComponent(mediaLibraryItemId)}`,
        { shortDescription, languages, allRightsReserved, licenses, tags },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  deleteMediaLibraryItem({ mediaLibraryItemId }: { mediaLibraryItemId: string }) {
    return this.httpClient
      .delete(`/api/v1/media-library/items/${encodeURIComponent(mediaLibraryItemId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getMediaLibraryTagSuggestions(query: string) {
    return this.httpClient
      .get(`/api/v1/media-library/tags?query=${encodeURIComponent(query)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getMediaLibraryItemUsage({ mediaLibraryItemName }: { mediaLibraryItemName: string }) {
    return this.httpClient
      .get(`/api/v1/media-library/items/usage/${encodeURIComponent(mediaLibraryItemName)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getContentManagementMediaLibraryItems({ fromTrash }: { fromTrash: boolean }) {
    return this.httpClient
      .get(`/api/v1/media-library/items/content-management?fromTrash=${encodeURIComponent(fromTrash)}`, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  getStatisticsMediaLibraryItems() {
    return this.httpClient
      .get('/api/v1/media-library/items/statistics', { responseType: 'json' })
      .then(res => res.data);
  }
}

export default MediaLibraryApiClient;
