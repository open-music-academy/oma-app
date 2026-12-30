import HttpClient from './http-client.ts';

class NotificationsApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getNotificationGroups() {
    return this.httpClient.get('/api/v1/notifications/groups', { responseType: 'json' }).then(res => res.data);
  }

  removeNotifications(notificationIds: string[]) {
    return this.httpClient
      .delete('/api/v1/notifications', {
        data: { notificationIds },
        responseType: 'json'
      })
      .then(res => res.data);
  }
}

export default NotificationsApiClient;
