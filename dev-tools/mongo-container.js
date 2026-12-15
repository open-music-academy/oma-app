import { noop } from './helpers.js';
import { DEFAULT_STARTUP_GRACE_PERIOD, DockerContainer } from './docker-container.js';

const DEFAULT_MONGO_CONTAINER_NAME = 'mongo';
const DEFAULT_MONGO_IMAGE = 'educandu/mongo:8.0.0';
// With Docker's default soft limit of 1024 open files, MongoDB crashes under the test suites
// ("Too many open files").
const DEFAULT_MONGO_ULIMITS = ['nofile=64000:64000'];

export class MongoContainer extends DockerContainer {
  constructor({
    rootUser,
    rootPassword,
    replicaSetName,
    replicaSetMode = 'primary',
    advertisedHostname = 'localhost',
    port = 27017,
    name = DEFAULT_MONGO_CONTAINER_NAME,
    image = DEFAULT_MONGO_IMAGE,
    env = {},
    netHost = false,
    ulimits = DEFAULT_MONGO_ULIMITS,
    cmd = [],
    onFirstRun = noop,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }) {
    const replicaSetEnvParams = replicaSetName
      ? {
          MONGODB_REPLICA_SET_KEY: replicaSetName,
          MONGODB_REPLICA_SET_NAME: replicaSetName,
          MONGODB_REPLICA_SET_MODE: replicaSetMode
        }
      : {};

    super({
      name,
      image,
      startupGracePeriod,
      portMappings: [`${port}:27017`],
      env: {
        MONGODB_ROOT_USER: rootUser,
        MONGODB_ROOT_PASSWORD: rootPassword,
        MONGODB_ADVERTISED_HOSTNAME: advertisedHostname,
        ...replicaSetEnvParams,
        ...env
      },
      netHost,
      ulimits,
      cmd,
      onFirstRun
    });
  }
}
