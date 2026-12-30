import type { UiLanguage } from '../resources/ui-language.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { getPageSettings } from '../domain/page-settings.ts';
import type { DbExternalAccount } from '../domain/schemas/external-account-schemas.ts';

// What the controllers' middleware adds to the request and the session
declare global {
  namespace Express {
    // The user that passport puts into the request (deserialized in user-controller)
    interface User extends DbUser {}

    interface Request {
      uiLanguage: UiLanguage;
      notificationsCount: number;
      settings: ReturnType<typeof getPageSettings>;
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    // An account at an identity provider that is not connected to a user yet
    externalAccount: DbExternalAccount | null;
  }
}
