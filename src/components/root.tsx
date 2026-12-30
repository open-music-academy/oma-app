import type { ComponentType } from 'react';
import type { PageName } from '../domain/page-name.ts';
import type { UiLanguage } from '../resources/ui-language.ts';
import type { ClientRequest, CurrentUser, Settings } from '../ui/client-types.ts';
import React from 'react';
import { Toaster } from './ui/sonner.tsx';
import { Container } from '../common/di.ts';
import { UserProvider } from './user-context.tsx';
import { DialogProvider } from './dialog-context.tsx';
import { LocaleProvider } from './locale-context.tsx';
import { RequestProvider } from './request-context.ts';
import { SettingsProvider } from './settings-context.ts';
import { PageNameProvider } from './page-name-context.ts';
import { useReloadPersistedWindow } from '../ui/hooks.ts';
import { ContainerProvider } from './container-context.ts';
import { NotificationProvider } from './notification-context.tsx';

type RootProps = {
  // biome-ignore lint/suspicious/noExplicitAny: every page has its own initial state
  PageComponent: ComponentType<{ initialState: any }>;
  container: Container;
  initialState?: unknown;
  notificationsCount?: number;
  pageName: PageName;
  request: ClientRequest;
  settings: Settings;
  uiLanguage: UiLanguage;
  user?: CurrentUser | null;
};

function Root({
  request,
  user,
  notificationsCount,
  container,
  initialState = null,
  settings,
  uiLanguage,
  pageName,
  PageComponent
}: RootProps) {
  useReloadPersistedWindow();

  return (
    <ContainerProvider value={container}>
      <PageNameProvider value={pageName}>
        <LocaleProvider value={uiLanguage}>
          <SettingsProvider value={settings}>
            <RequestProvider value={request}>
              <UserProvider value={user}>
                <NotificationProvider value={notificationsCount}>
                  <DialogProvider>
                    <PageComponent initialState={initialState} />
                  </DialogProvider>
                  <Toaster />
                </NotificationProvider>
              </UserProvider>
            </RequestProvider>
          </SettingsProvider>
        </LocaleProvider>
      </PageNameProvider>
    </ContainerProvider>
  );
}

export default Root;
