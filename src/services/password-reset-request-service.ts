import PasswordResetRequestStore from '../stores/password-reset-request-store.ts';

class PasswordResetRequestService {
  static dependencies = [PasswordResetRequestStore];

  passwordResetRequestStore: PasswordResetRequestStore;

  constructor(passwordResetRequestStore: PasswordResetRequestStore) {
    this.passwordResetRequestStore = passwordResetRequestStore;
  }

  getRequestById(id: string) {
    return this.passwordResetRequestStore.getRequestById(id);
  }
}

export default PasswordResetRequestService;
