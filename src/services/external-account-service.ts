import httpErrors from 'http-errors';
import Logger from '../common/logger.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import ExternalAccountStore from '../stores/external-account-store.ts';

const { BadRequest, NotFound } = httpErrors;

const logger = new Logger(import.meta.url);

export default class ExternalAccountService {
  static dependencies = [ExternalAccountStore, ServerConfig];

  externalAccountStore: ExternalAccountStore;
  serverConfig: ServerConfig;

  constructor(externalAccountStore: ExternalAccountStore, serverConfig: ServerConfig) {
    this.externalAccountStore = externalAccountStore;
    this.serverConfig = serverConfig;
  }

  getAllProviders() {
    return this.serverConfig.samlAuth?.identityProviders || [];
  }

  getProvider(providerKey: string) {
    const provider = this.getAllProviders().find(prov => prov.key === providerKey);
    if (!provider) {
      throw new NotFound();
    }
    return provider;
  }

  getAllExternalAccounts() {
    return this.externalAccountStore.getAllExternalAccounts();
  }

  deleteExternalAccount({ externalAccountId }: { externalAccountId: string }) {
    return this.externalAccountStore.deleteExternalAccount(externalAccountId);
  }

  createOrUpdateExternalAccountOnLogin({
    providerKey,
    externalUserId
  }: {
    providerKey: string;
    externalUserId: string;
  }) {
    if (!providerKey || !externalUserId) {
      throw new BadRequest();
    }

    const provider = this.getProvider(providerKey);

    const lastLoggedInOn = new Date();
    const expiryTimeoutInMs = provider.expiryTimeoutInDays * 24 * 60 * 60 * 1000;
    const expiresOn = new Date(lastLoggedInOn.getTime() + expiryTimeoutInMs);

    logger.info(
      `Creating or updating external account for provider ${providerKey} and external user ${externalUserId}`
    );
    return this.externalAccountStore.createOrUpdateExternalAccountByProviderKeyAndExternalUserId({
      providerKey,
      externalUserId,
      lastLoggedInOn,
      expiresOn
    });
  }

  updateExternalAccountUserId({ externalAccountId, userId }: { externalAccountId: string; userId: string | null }) {
    logger.info(`Linking external account ${externalAccountId} with user ${userId}`);
    return this.externalAccountStore.updateExternalAccountUserId({ externalAccountId, userId });
  }
}
