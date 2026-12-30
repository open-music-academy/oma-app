import type HttpClient from '../../api-clients/http-client.ts';
import type ClientConfig from '../../bootstrap/client-config.ts';
import { isInternalSourceType } from '../../utils/source-utils.ts';

export default class MediaDownloader {
  httpClient: HttpClient;
  clientConfig: ClientConfig;

  constructor(httpClient: HttpClient, clientConfig: ClientConfig) {
    this.httpClient = httpClient;
    this.clientConfig = clientConfig;
  }

  async downloadMedia(sourceUrl: string) {
    const withCredentials = isInternalSourceType({
      url: sourceUrl,
      cdnRootUrl: this.clientConfig.cdnRootUrl
    });

    const response = await this.httpClient.get(sourceUrl, { responseType: 'arraybuffer', withCredentials });
    return response.data;
  }
}
