import HttpClient from './http-client.ts';

class StatisticsApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getTags() {
    return this.httpClient.get('/api/v1/statistics/tags', { responseType: 'json' }).then(res => res.data);
  }

  getTagDetails({ tag }: { tag: string }) {
    return this.httpClient
      .get(`/api/v1/statistics/tags/${encodeURIComponent(tag)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getStatisticsDocumentRequests({
    registeredFrom,
    registeredUntil,
    daysOfWeek
  }: {
    registeredFrom: number | null;
    registeredUntil: number | null;
    daysOfWeek: string | null;
  }) {
    return this.httpClient
      .get('/api/v1/statistics/document-requests', {
        params: { registeredFrom, registeredUntil, daysOfWeek },
        responseType: 'json'
      })
      .then(res => res.data);
  }

  getSearchRequests() {
    return this.httpClient.get('/api/v1/statistics/search-requests', { responseType: 'json' }).then(res => res.data);
  }

  getUserContributions({
    contributedFrom,
    contributedUntil
  }: {
    contributedFrom: number | null;
    contributedUntil: number | null;
  }) {
    return this.httpClient
      .get('/api/v1/statistics/user-contributions', {
        params: { contributedFrom, contributedUntil },
        responseType: 'json'
      })
      .then(res => res.data);
  }

  getUserContributionsDetails({
    userId,
    contributedFrom,
    contributedUntil
  }: {
    userId: string;
    contributedFrom: number | null;
    contributedUntil: number | null;
  }) {
    return this.httpClient
      .get(`/api/v1/statistics/user-contributions/${encodeURIComponent(userId)}`, {
        params: { contributedFrom, contributedUntil },
        responseType: 'json'
      })
      .then(res => res.data);
  }
}

export default StatisticsApiClient;
