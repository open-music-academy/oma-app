import React from 'react';
import PropTypes from 'prop-types';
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
import { userProps, requestProps, settingsProps, pageNameProps } from '../ui/default-prop-types.js';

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
}) {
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

Root.propTypes = {
  ...userProps,
  ...requestProps,
  ...settingsProps,
  ...pageNameProps,
  PageComponent: PropTypes.func.isRequired,
  container: PropTypes.instanceOf(Container).isRequired,
  initialState: PropTypes.any,
  uiLanguage: PropTypes.string.isRequired
};

export default Root;
