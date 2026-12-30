import HttpClient from './http-client.ts';

class RecentContributionsApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getDocuments({ page, pageSize }: { page: number; pageSize: number }) {
    const queryString = `page=${encodeURIComponent(page)}&pageSize=${encodeURIComponent(pageSize)}`;
    return this.httpClient
      .get(`/api/v1/recent-contributions/documents?${queryString}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getMediaLibraryItems({ page, pageSize }: { page: number; pageSize: number }) {
    const queryString = `page=${encodeURIComponent(page)}&pageSize=${encodeURIComponent(pageSize)}`;
    return this.httpClient
      .get(`/api/v1/recent-contributions/media-library-items?${queryString}`, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default RecentContributionsApiClient;
