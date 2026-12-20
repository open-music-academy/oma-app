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
import ClientConfig from '../bootstrap/client-config.js';
import ThemeManager from '../resources/theme-manager.js';
import LicenseManager from '../resources/license-manager.js';
import ResourceManager from '../resources/resource-manager.js';
import pageRendererUtils from '../utils/page-renderer-utils.js';
import HtmlDocument from '../components/html-document.jsx';
import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs';
import ClientDataMappingService from '../services/client-data-mapping-service.js';

// The build writes the client entry and the styles with hashed file names into dist/client/: one script, the
// Tailwind CSS styles and the LESS styles (the order does not matter: Tailwind's styles are in cascade layers)
const clientDir = appPaths.clientDir;
const hashedFiles = pattern => globSync(pattern.replace('[hash]', '[A-Z0-9]'.repeat(8)), { cwd: clientDir });
const entryPoints = {
  scripts: hashedFiles('main-[hash].js').map(fileName => `/${fileName}`),
  styles: [...hashedFiles('tailwind-[hash].css'), ...hashedFiles('main-[hash].css')].map(fileName => `/${fileName}`)
};

// Favicon and web manifest links, generated with "pnpm favicon:generate"
const faviconHeadHtml = JSON.parse(readFileSync(appPaths.faviconDataFile, 'utf8')).favicon.html_code;

class PageRenderer {
  static dependencies = [
    Container,
    ServerConfig,
    ClientConfig,
    ClientDataMappingService,
    ResourceManager,
    ThemeManager,
    LicenseManager,
    PageResolver
  ];

  constructor(
    container,
    serverConfig,
    clientConfig,
    clientDataMappingService,
    resourceManager,
    themeManager,
    licenseManager,
    pageResolver
  ) {
    this.container = container;
    this.serverConfig = serverConfig;
    this.clientConfig = clientConfig;
    this.clientDataMappingService = clientDataMappingService;
    this.resourceManager = resourceManager;
    this.themeManager = themeManager;
    this.licenseManager = licenseManager;
    this.pageResolver = pageResolver;
  }

  renderHtml({ uiLanguage, title, styles, scripts, ContentRoot, contentProps, additionalHeadHtml }) {
    const cache = createCache();

    const content = ReactDOMServer.renderToString(
      <StyleProvider cache={cache}>
        <ContentRoot {...contentProps} />
      </StyleProvider>
    );

    const themeText = extractStyle(cache);
    const themeStylesData = pageRendererUtils.parseThemeText(themeText);

    const pageProps = { uiLanguage, title, content, styles, themeStylesData, scripts, additionalHeadHtml };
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
    const resources = this.resourceManager.getResources();
    const theme = this.themeManager.getTheme();
    const licenses = this.licenseManager.getLicenses();

    const PageComponent = this.pageResolver.getCachedPageComponent(pageName);

    const props = {
      request: cloneDeep(request),
      user: cloneDeep(user),
      notificationsCount,
      container,
      initialState: cloneDeep(initialState),
      theme: cloneDeep(theme),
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
      `window.__resources__=${htmlescape(resources)};`,
      `window.__initalState__=${htmlescape(initialState)};`,
      `window.__clientconfig__=${htmlescape(clientConfig)};`,
      `window.__theme__=${htmlescape(theme)};`,
      `window.__licenses__=${htmlescape(licenses)};`
    ].join('');

    const styles = [...entryPoints.styles.map(style => ({ href: style }))];

    const scripts = [{ content: inlineScript }, ...entryPoints.scripts.map(script => ({ src: script }))];

    const html = this.renderHtml({
      uiLanguage,
      title,
      styles,
      scripts,
      ContentRoot: Root,
      contentProps: props,
      additionalHeadHtml: faviconHeadHtml
    });

    const headers = this.getHeaders({ xFrameOptions: this.serverConfig.xFrameOptions });

    return res.type('html').set(headers).send(html);
  }
}

export default PageRenderer;
