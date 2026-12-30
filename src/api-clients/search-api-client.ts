import HttpClient from './http-client.ts';

export default class SearchApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  search(query: string) {
    return this.httpClient
      .get(`/api/v1/search?query=${encodeURIComponent(query)}`, { responseType: 'json' })
      .then(res => res.data);
  }
}
