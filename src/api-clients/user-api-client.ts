import type { Role, FavoriteType, EmailNotificationFrequency } from '../domain/constants.ts';
import HttpClient from './http-client.ts';

class UserApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getUsers() {
    return this.httpClient.get('/api/v1/users', { responseType: 'json' }).then(res => res.data);
  }

  searchUsers({ query }: { query: string }) {
    return this.httpClient
      .get(`/api/v1/users/search?query=${encodeURIComponent(query || '')}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getExternalAccounts() {
    return this.httpClient.get('/api/v1/users/external-accounts', { responseType: 'json' }).then(res => res.data);
  }

  deleteExternalAccount({ externalAccountId }: { externalAccountId: string }) {
    return this.httpClient
      .delete(`/api/v1/users/external-accounts/${encodeURIComponent(externalAccountId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  requestRegistration({ email, password, displayName }: { email: string; password: string; displayName: string }) {
    return this.httpClient
      .post('/api/v1/users/request-registration', { email, password, displayName }, { responseType: 'json' })
      .then(res => res.data);
  }

  completeRegistration({ userId, verificationCode }: { userId: string; verificationCode: string }) {
    return this.httpClient
      .post('/api/v1/users/complete-registration', { userId, verificationCode }, { responseType: 'json' })
      .then(res => res.data);
  }

  requestPasswordReset({ email, password }: { email: string; password: string }) {
    return this.httpClient
      .post('/api/v1/users/request-password-reset', { email, password }, { responseType: 'json' })
      .then(res => res.data);
  }

  completePasswordReset({
    passwordResetRequestId,
    verificationCode
  }: {
    passwordResetRequestId: string;
    verificationCode: string;
  }) {
    return this.httpClient
      .post(
        '/api/v1/users/complete-password-reset',
        { passwordResetRequestId, verificationCode },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  login({
    email,
    password,
    connectExternalAccount = false
  }: {
    email: string;
    password: string;
    connectExternalAccount?: boolean;
  }) {
    return this.httpClient
      .post('/api/v1/users/login', { email, password, connectExternalAccount }, { responseType: 'json' })
      .then(res => res.data);
  }

  abortExternalAccountConnection() {
    return this.httpClient
      .delete('/api/v1/users/abort-external-account-connection', { responseType: 'json' })
      .then(res => res.data);
  }

  saveUserRole({ userId, role }: { userId: string; role: Role }) {
    return this.httpClient
      .post(`/api/v1/users/${encodeURIComponent(userId)}/role`, { role }, { responseType: 'json' })
      .then(res => res.data);
  }

  saveUserAccount({ email }: { email: string }) {
    return this.httpClient.post('/api/v1/users/account', { email }, { responseType: 'json' }).then(res => res.data);
  }

  saveUserProfile({
    displayName,
    organization,
    profileOverview,
    shortDescription
  }: {
    displayName: string;
    organization: string;
    profileOverview: string;
    shortDescription: string;
  }) {
    return this.httpClient
      .post(
        '/api/v1/users/profile',
        { displayName, organization, profileOverview, shortDescription },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  saveUserNotificationSettings({
    emailNotificationFrequency,
    allowContactRequestEmails
  }: {
    emailNotificationFrequency: EmailNotificationFrequency;
    allowContactRequestEmails: boolean;
  }) {
    return this.httpClient
      .post(
        '/api/v1/users/notification-settings',
        { emailNotificationFrequency, allowContactRequestEmails },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  saveUserAccountLockedOnState({ userId, accountLockedOn }: { userId: string; accountLockedOn: string | null }) {
    return this.httpClient
      .post(
        `/api/v1/users/${encodeURIComponent(userId)}/accountLockedOn`,
        { accountLockedOn },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  saveUserStoragePlan({ userId, storagePlanId }: { userId: string; storagePlanId: string | null }) {
    return this.httpClient
      .post(`/api/v1/users/${encodeURIComponent(userId)}/storagePlan`, { storagePlanId }, { responseType: 'json' })
      .then(res => res.data);
  }

  addUserStorageReminder({ userId }: { userId: string }) {
    return this.httpClient
      .post(`/api/v1/users/${encodeURIComponent(userId)}/storageReminders`, null, { responseType: 'json' })
      .then(res => res.data);
  }

  deleteAllUserStorageReminders({ userId }: { userId: string }) {
    return this.httpClient
      .delete(`/api/v1/users/${encodeURIComponent(userId)}/storageReminders`, { responseType: 'json' })
      .then(res => res.data);
  }

  getFavorites() {
    return this.httpClient.get('/api/v1/users/favorites', { responseType: 'json' }).then(res => res.data);
  }

  addFavorite({ type, id }: { type: FavoriteType; id: string }) {
    return this.httpClient
      .post('/api/v1/users/favorites', { type, id }, { responseType: 'json' })
      .then(res => res.data);
  }

  removeFavorite({ type, id }: { type: FavoriteType; id: string }) {
    return this.httpClient
      .delete('/api/v1/users/favorites', { data: { type, id }, responseType: 'json' })
      .then(res => res.data);
  }

  addHiddenRoom({ roomId }: { roomId: string }) {
    return this.httpClient
      .post('/api/v1/users/hidden-rooms', { roomId }, { responseType: 'json' })
      .then(res => res.data);
  }

  removeHiddenRoom({ roomId }: { roomId: string }) {
    return this.httpClient
      .delete('/api/v1/users/hidden-rooms', { data: { roomId }, responseType: 'json' })
      .then(res => res.data);
  }

  getActivities() {
    return this.httpClient.get('/api/v1/users/activities', { responseType: 'json' }).then(res => res.data);
  }

  postContactRequest({ toUserId, contactEmailAddress }: { toUserId: string; contactEmailAddress: string }) {
    return this.httpClient
      .post('/api/v1/users/contact-requests', { toUserId, contactEmailAddress }, { responseType: 'json' })
      .then(res => res.data);
  }

  closeUserAccount() {
    return this.httpClient.delete('/api/v1/users/account', { responseType: 'json' }).then(res => res.data);
  }
}

export default UserApiClient;
