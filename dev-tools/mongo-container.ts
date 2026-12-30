import { MongoClient } from 'mongodb';
import { delay, noop } from './helpers.ts';
import { DEFAULT_STARTUP_GRACE_PERIOD, DockerContainer, type DockerContainerOptions } from './docker-container.ts';

const DEFAULT_MONGO_CONTAINER_NAME = 'mongo';
const DEFAULT_MONGO_IMAGE = 'educandu/mongo:8.0.0';
// With Docker's default soft limit of 1024 open files, MongoDB crashes under the test suites
// ("Too many open files").
const DEFAULT_MONGO_ULIMITS = ['nofile=64000:64000'];

type MongoContainerOptions = Partial<DockerContainerOptions> & {
  rootUser: string;
  rootPassword: string;
  replicaSetName?: string;
  replicaSetMode?: string;
  advertisedHostname?: string;
  port?: number;
};

export class MongoContainer extends DockerContainer {
  port: number;
  rootUser: string;
  rootPassword: string;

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
    tmpfs = [],
    cmd = [],
    onFirstRun = noop,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }: MongoContainerOptions) {
    const replicaSetEnvParams: Record<string, string> = replicaSetName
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
      tmpfs,
      cmd,
      onFirstRun
    });

    this.port = port;
    this.rootUser = rootUser;
    this.rootPassword = rootPassword;
  }

  // Waits until the replica set has a primary, so the first client doesn't have to
  async waitUntilReady({ timeoutMs = 60000 } = {}) {
    const deadline = Date.now() + timeoutMs;
    while (!(await this._isWritablePrimary())) {
      if (Date.now() > deadline) {
        throw new Error(`MongoDB in container '${this.name}' was not ready after ${timeoutMs} ms`);
      }
      await delay(200);
    }
  }

  async _isWritablePrimary(): Promise<boolean> {
    // A new client for every attempt: one whose first connection failed does not recover
    const client = new MongoClient(`mongodb://localhost:${this.port}/?directConnection=true`, {
      auth: { username: this.rootUser, password: this.rootPassword },
      serverSelectionTimeoutMS: 1000
    });
    try {
      const { isWritablePrimary } = await client.db('admin').command({ hello: 1 });
      return isWritablePrimary;
    } catch {
      return false;
    } finally {
      await client.close();
    }
  }
}
