import Cdn from '../stores/cdn.ts';
import Logger from '../common/logger.ts';
import { promises as fs } from 'node:fs';
import { Container } from '../common/di.ts';
import Database from '../stores/database.ts';
import ServerConfig from './server-config.ts';
import { APP_CONFIG } from './app-config.ts';
import ClientConfig from './client-config.ts';
import spdxLicenseList from 'spdx-license-list';
import PageResolver from '../domain/page-resolver.ts';
import PluginRegistry from '../plugins/plugin-registry.ts';
import LicenseManager from '../resources/license-manager.ts';
import { ensureDragAndDropIsLoaded } from '../components/lazy-drag-and-drop-container.tsx';
import { appPaths } from '../utils/app-paths.ts';
import ResourceManager from '../resources/resource-manager.ts';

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
    pageResolver.ensureAllPagesAreCached(),
    pluginRegistry.ensureAllComponentsAreLoaded(),
    ensureDragAndDropIsLoaded()
  ]);

  return container;
}

export function disposeContainer(container: Container) {
  return container.dispose();
}
