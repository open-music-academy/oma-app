import React from 'react';
import { globSync } from 'glob';
import { EOL } from 'node:os';
import { readFileSync } from 'node:fs';
import { appPaths } from '../utils/app-paths.js';
import htmlescape from 'htmlescape';
import Root from '../components/root.jsx';
import { Container } from '../common/di.ts';
import ReactDOMServer from 'react-dom/server';
import cloneDeep from '../utils/clone-deep.js';
import requestUtils from '../utils/request-utils.js';
import PageResolver from '../domain/page-resolver.js';
import ServerConfig from '../bootstrap/server-config.js';
import { getFilesToPreload } from './page-files.js';
import { SUPPORTED_UI_LANGUAGES } from '../resources/ui-language.js';
import ClientConfig from '../bootstrap/client-config.js';
import LicenseManager from '../resources/license-manager.js';
import HtmlDocument from '../components/html-document.jsx';
import ClientDataMappingService from '../services/client-data-mapping-service.js';

// The build writes the client entry and the styles with hashed file names into dist/client/: one script and one
// style sheet (Tailwind CSS with the application's plain CSS)
const clientDir = appPaths.clientDir;
const hashedFiles = pattern => globSync(pattern.replace('[hash]', '[A-Z0-9]'.repeat(8)), { cwd: clientDir });
const entryPoints = {
  scripts: hashedFiles('main-[hash].js').map(fileName => `/${fileName}`),
  styles: hashedFiles('tailwind-[hash].css').map(fileName => `/${fileName}`)
};

// The translations of each language, which the browser loads and caches as a file of its own
const translationFiles = Object.fromEntries(
  SUPPORTED_UI_LANGUAGES.map(language => [
    language,
    hashedFiles(`translations-${language}-[hash].json`).map(fileName => `/${fileName}`)[0]
  ])
);

// Favicon and web manifest links, generated with "pnpm favicon:generate"
const faviconHeadHtml = JSON.parse(readFileSync(appPaths.faviconDataFile, 'utf8')).favicon.html_code;

class PageRenderer {
  static dependencies = [Container, ServerConfig, ClientConfig, ClientDataMappingService, LicenseManager, PageResolver];

  constructor(container, serverConfig, clientConfig, clientDataMappingService, licenseManager, pageResolver) {
    this.container = container;
    this.serverConfig = serverConfig;
    this.clientConfig = clientConfig;
    this.clientDataMappingService = clientDataMappingService;
    this.licenseManager = licenseManager;
    this.pageResolver = pageResolver;
  }

  renderHtml({
    uiLanguage,
    title,
    styles,
    scripts,
    modulePreloads,
    fetchPreloads,
    ContentRoot,
    contentProps,
    additionalHeadHtml
  }) {
    const content = ReactDOMServer.renderToString(<ContentRoot {...contentProps} />);

    const pageProps = {
      uiLanguage,
      title,
      content,
      styles,
      scripts,
      modulePreloads,
      fetchPreloads,
      additionalHeadHtml
    };
    const page = ReactDOMServer.renderToStaticMarkup(<HtmlDocument {...pageProps} />);

    return `<!DOCTYPE html>${EOL}${page}${EOL}`;
  }

  getHeaders({ xFrameOptions } = {}) {
    const headers = {
      'Cache-Control': 'max-age=0, no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': 'Wed, 11 Jan 1984 05:00:00 GMT'
    };

    if (xFrameOptions) {
      headers['X-Frame-Options'] = xFrameOptions;
    }

    return headers;
  }

  sendPage(req, res, pageName, initialState = {}) {
    const title = this.serverConfig.appName;
    const uiLanguage = req.uiLanguage;
    const settings = req.settings;
    const container = this.container;
    const clientConfig = this.clientConfig;
    const request = requestUtils.expressReqToRequest(req);
    const user = this.clientDataMappingService.mapWebsiteUser(req.user);
    const notificationsCount = req.notificationsCount;
    const licenses = this.licenseManager.getLicenses();

    const PageComponent = this.pageResolver.getCachedPageComponent(pageName);

    const props = {
      request: cloneDeep(request),
      user: cloneDeep(user),
      notificationsCount,
      container,
      initialState: cloneDeep(initialState),
      uiLanguage,
      pageName,
      settings: cloneDeep(settings),
      PageComponent
    };

    const inlineScript = [
      `window.__user__=${htmlescape(user)};`,
      `window.__notificationsCount__=${htmlescape(notificationsCount)};`,
      `window.__request__=${htmlescape(request)};`,
      `window.__pageName__=${htmlescape(pageName)};`,
      `window.__uiLanguage__=${htmlescape(uiLanguage)};`,
      `window.__settings__=${htmlescape(settings)};`,
      `window.__translationFiles__=${htmlescape(translationFiles)};`,
      `window.__initalState__=${htmlescape(initialState)};`,
      `window.__clientconfig__=${htmlescape(clientConfig)};`,
      `window.__licenses__=${htmlescape(licenses)};`
    ].join('');

    const styles = [...entryPoints.styles.map(style => ({ href: style }))];

    const scripts = [{ content: inlineScript }, ...entryPoints.scripts.map(script => ({ src: script }))];

    const modulePreloads = getFilesToPreload(pageName, initialState).map(fileName => `/${fileName}`);

    const html = this.renderHtml({
      uiLanguage,
      title,
      styles,
      scripts,
      modulePreloads,
      fetchPreloads: [translationFiles[uiLanguage]],
      ContentRoot: Root,
      contentProps: props,
      additionalHeadHtml: faviconHeadHtml
    });

    const headers = this.getHeaders({ xFrameOptions: this.serverConfig.xFrameOptions });

    return res.type('html').set(headers).send(html);
  }
}

export default PageRenderer;
