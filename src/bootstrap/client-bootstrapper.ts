import React from 'react';
import Root from '../components/root.tsx';
import Logger from '../common/logger.ts';
import { Container } from '../common/di.ts';
import ClientConfig from './client-config.ts';
import ReactDOMClient from 'react-dom/client';
import PageResolver from '../domain/page-resolver.ts';
import PluginRegistry from '../plugins/plugin-registry.ts';
import LicenseManager from '../resources/license-manager.ts';
import ResourceManager from '../resources/resource-manager.ts';

const logger = new Logger(import.meta.url);

export async function hydrateApp() {
  logger.info('Starting application');

  const request = window.__request__;
  const pageName = window.__pageName__;
  const initialState = window.__initalState__;

  const container = new Container();

  const clientConfig = new ClientConfig(window.__clientconfig__);
  container.registerInstance(ClientConfig, clientConfig);

  const resourceManager = new ResourceManager();
  resourceManager.setTranslationFiles(window.__translationFiles__);
  container.registerInstance(ResourceManager, resourceManager);

  const licenseManager = new LicenseManager();
  licenseManager.setLicenses(window.__licenses__);
  container.registerInstance(LicenseManager, licenseManager);

  const pageResolver = new PageResolver();
  container.registerInstance(PageResolver, pageResolver);

  const pluginRegistry = new PluginRegistry();
  pluginRegistry.setPlugins(container, clientConfig.plugins);
  container.registerInstance(PluginRegistry, pluginRegistry);

  logger.info('Preloading modules');
  await Promise.all([
    pageResolver.ensurePageIsCached(pageName),
    resourceManager.ensureLanguageIsLoaded(window.__uiLanguage__)
  ]);

  const PageComponent = pageResolver.getCachedPageComponent(pageName);

  const PreloaderType = PageComponent.clientPreloader;
  if (PreloaderType) {
    const preloader = container.get(PreloaderType);
    await preloader.preload({ initialState, request });
  }

  const props = {
    user: window.__user__,
    notificationsCount: window.__notificationsCount__,
    request,
    uiLanguage: window.__uiLanguage__,
    settings: window.__settings__,
    pageName,
    container,
    initialState,
    PageComponent
  };

  logger.info('Hydrating application');
  ReactDOMClient.hydrateRoot(document.getElementById('root')!, React.createElement(Root, props));
}
