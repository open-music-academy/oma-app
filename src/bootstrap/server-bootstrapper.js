import Cdn from '../stores/cdn.js';
import Logger from '../common/logger.js';
import { promises as fs } from 'node:fs';
import { Container } from '../common/di.ts';
import Database from '../stores/database.js';
import ServerConfig from './server-config.js';
import { APP_CONFIG } from './app-config.js';
import ClientConfig from './client-config.js';
import spdxLicenseList from 'spdx-license-list';
import PageResolver from '../domain/page-resolver.js';
import ThemeManager from '../resources/theme-manager.js';
import lessVariablesToJson from 'less-variables-to-json';
import PluginRegistry from '../plugins/plugin-registry.js';
import LicenseManager from '../resources/license-manager.js';
import { appPaths } from '../utils/app-paths.js';
import ResourceManager from '../resources/resource-manager.js';
import { parseDesignValues, toLessDeclarations } from '../utils/design-values.ts';
import { ensurePreResolvedModulesAreLoaded } from '../utils/pre-resolved-modules.js';

const logger = new Logger(import.meta.url);

export async function createContainer(environmentValues = {}, appConfig = APP_CONFIG) {
  logger.info('Creating container');
  const container = new Container();

  const serverConfig = new ServerConfig(environmentValues, appConfig);
  container.registerInstance(ServerConfig, serverConfig);

  const clientConfig = new ClientConfig(serverConfig.exportClientConfigValues());
  container.registerInstance(ClientConfig, clientConfig);

  logger.info('Establishing database connection');
  const database = await Database.create({
    connectionString: serverConfig.mongoConnectionString
  });

  logger.info('Registering database');
  container.registerInstance(Database, database);

  logger.info('Creating Cdn');
  const cdn = await Cdn.create({
    endpoint: serverConfig.cdnEndpoint,
    region: serverConfig.cdnRegion,
    accessKey: serverConfig.cdnAccessKey,
    secretKey: serverConfig.cdnSecretKey,
    bucketName: serverConfig.cdnBucketName,
    rootUrl: serverConfig.cdnRootUrl
  });

  logger.info('Registering CDN');
  container.registerInstance(Cdn, cdn);

  logger.info('Registering resource manager');
  const builtInResources = await fs.readFile(appPaths.resourcesFile, 'utf8').then(JSON.parse);
  const resourceManager = new ResourceManager();
  resourceManager.setResourcesFromTranslations([builtInResources]);
  container.registerInstance(ResourceManager, resourceManager);

  logger.info('Registering theme manager');
  const themeManager = new ThemeManager();
  // The LESS variables build on OMA's design values in theme.css, which come first as LESS variables (D-058)
  const designValues = await fs.readFile(appPaths.themeFile, 'utf8').then(parseDesignValues);
  const globalVariablesLess = await fs.readFile(appPaths.globalVariablesFile, 'utf8');
  const globalVariables = await lessVariablesToJson(toLessDeclarations(designValues) + globalVariablesLess);
  themeManager.setThemeFromLessVariables(globalVariables);
  container.registerInstance(ThemeManager, themeManager);

  logger.info('Registering license manager');
  const licenseManager = new LicenseManager();
  licenseManager.setLicensesFromSpdxLicenseList(spdxLicenseList, serverConfig.allowedLicenses);
  container.registerInstance(LicenseManager, licenseManager);

  logger.info('Registering page resolver');
  const pageResolver = new PageResolver();
  container.registerInstance(PageResolver, pageResolver);

  logger.info('Registering plugins');
  const pluginRegistry = new PluginRegistry();
  pluginRegistry.setPlugins(container, clientConfig.plugins);
  container.registerInstance(PluginRegistry, pluginRegistry);

  logger.info('Preloading modules');
  await Promise.all([
    ensurePreResolvedModulesAreLoaded(),
    pageResolver.ensureAllPagesAreCached(),
    pluginRegistry.ensureAllComponentsAreLoaded()
  ]);

  return container;
}

export function disposeContainer(container) {
  return container.dispose();
}
