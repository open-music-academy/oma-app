import HttpClient from './http-client.ts';
import urlUtils from '../utils/url-utils.ts';
import { WIKIMEDIA_API_FILE_TYPE, WIKIMEDIA_COMMONS_API_URL } from '../utils/wikimedia-utils.ts';

class WikimediaApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  queryMediaFiles({
    searchText,
    fileTypes = Object.values(WIKIMEDIA_API_FILE_TYPE),
    thumbnailHeight = 180,
    limit = 50,
    offset = 0
  }: {
    searchText: string;
    fileTypes?: string[];
    thumbnailHeight?: number;
    limit?: number;
    offset?: number;
  }) {
    const queryString = urlUtils.composeQueryString({
      action: 'query',
      format: 'json',
      uselang: 'en',
      generator: 'search',
      gsrsearch: `filetype:${fileTypes.join('|')} ${searchText}`,
      gsrlimit: limit,
      gsroffset: offset,
      gsrnamespace: '*',
      prop: 'info|imageinfo',
      inprop: 'url',
      iiprop: 'url|size|mime',
      iiurlheight: thumbnailHeight,
      origin: '*'
    });

    return this.httpClient
      .get(`${WIKIMEDIA_COMMONS_API_URL}?${queryString}`, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default WikimediaApiClient;
