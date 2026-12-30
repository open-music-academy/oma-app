import NodeGraceful from 'node-graceful';
import Logger from './common/logger.ts';
import type { Container } from './common/di.ts';
import { ROLE } from './domain/constants.ts';
import UserService from './services/user-service.ts';
import ServerConfig from './bootstrap/server-config.ts';
import EducanduServer from './server/educandu-server.ts';
import JobScheduler from './services/scheduling/job-scheduler.ts';
import MaintenanceService from './services/maintenance-service.ts';
import { createContainer, disposeContainer } from './bootstrap/server-bootstrapper.ts';
import { getEnvironmentConfig } from './bootstrap/environment-config.ts';

const logger = new Logger(import.meta.url);

// A CommonJS package: node imports its class as the default export, its types describe a class within it
const Graceful = NodeGraceful as unknown as typeof NodeGraceful.default;

Graceful.captureExceptions = true;
Graceful.captureRejections = true;
Graceful.timeout = 10000;

async function start(environmentValues: ReturnType<typeof getEnvironmentConfig>) {
  let container: Container | null = null;

  Graceful.on('exit', async (signal, detail) => {
    logger.info(`Received ${signal} - Starting graceful exit process`);

    if (detail) {
      logger.warn(detail);
    }

    let hasError = false;
    if (container) {
      try {
        logger.info('Start disposing of container');
        await disposeContainer(container);
        logger.info('Container was sucessfully disposed');
      } catch (err) {
        logger.fatal(err);
        hasError = true;
      }
    }

    logger.info(`Graceful exit process has finished ${hasError ? 'with' : 'without'} errors`);

    process.exit(hasError ? 1 : 0);
  });

  try {
    container = await createContainer(environmentValues);
    const maintenanceService = container.get(MaintenanceService);
    const educanduServer = container.get(EducanduServer);
    const serverConfig = container.get(ServerConfig);
    const userService = container.get(UserService);

    logger.info('Starting application');

    const runMaintenance = !serverConfig.skipMaintenance;

    logger.info(`Starting server${runMaintenance ? ' in maintenance mode' : ''}`);
    const port = await educanduServer.listen({ maintenance: runMaintenance });

    if (runMaintenance) {
      logger.info('Running maintenance');
      await maintenanceService.runMaintenance();
    } else {
      logger.info('Skipping maintenance');
    }

    if (serverConfig.initialUser) {
      const existingUser = await userService.getActiveConfirmedUserByEmail(serverConfig.initialUser.email);
      if (existingUser) {
        logger.info('User with initial user email address already exists, skipping creation');
      } else {
        logger.info('Creating initial user');
        await userService.createUser({ ...serverConfig.initialUser, role: ROLE.admin, verified: true });
        logger.info('Initial user sucessfully created');
      }
    }

    if (!serverConfig.disableScheduling) {
      logger.info('Starting job scheduler');
      const jobScheduler = container.get(JobScheduler);
      jobScheduler.start();
    }

    if (runMaintenance) {
      logger.info('Exiting maintenance mode');
      educanduServer.exitMaintenanceMode();
    }

    logger.info('Application started successfully');
    logger.info(`Server listening on http://localhost:${port}`);
  } catch (err) {
    logger.fatal(err);
    Graceful.exit(1);
  }
}

start(getEnvironmentConfig());
