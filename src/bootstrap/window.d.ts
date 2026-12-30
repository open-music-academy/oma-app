import type { ClientRequest, CurrentUser, Settings } from '../ui/client-types.ts';
import type { PageName } from '../domain/page-name.ts';
import type { ClientConfigValues } from './server-config.ts';
import type { UiLanguage } from '../resources/ui-language.ts';
import type { License } from '../resources/license-manager.ts';

// What the server writes into the page for the client (page-renderer.tsx)
declare global {
  interface Window {
    __user__: CurrentUser | null;
    __notificationsCount__: number;
    __request__: ClientRequest;
    __pageName__: PageName;
    __uiLanguage__: UiLanguage;
    __settings__: Settings;
    __translationFiles__: Record<string, string>;
    // Every page has its own initial state
    // biome-ignore lint/suspicious/noExplicitAny: see above
    __initalState__: any;
    __clientconfig__: ClientConfigValues;
    __licenses__: License[];
  }
}
