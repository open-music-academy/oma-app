import { noop } from './helpers.ts';
import { ensureMinioBucketExists, type MinioConnection } from './minio-helper.ts';
import { DEFAULT_STARTUP_GRACE_PERIOD, DockerContainer, type DockerContainerOptions } from './docker-container.ts';

const DEFAULT_MINIO_CONTAINER_NAME = 'minio';
const DEFAULT_MINIO_IMAGE = 'educandu/minio:2023.12.6';

type MinioContainerOptions = Partial<DockerContainerOptions> &
  Partial<MinioConnection> &
  Pick<MinioConnection, 'accessKey' | 'secretKey'> & { frontendPort?: number; initialBuckets?: string[] };

export class MinioContainer extends DockerContainer {
  constructor({
    accessKey,
    secretKey,
    endPoint = 'localhost',
    port = 9000,
    frontendPort = 9001,
    useSSL = false,
    region = 'eu-central-1',
    initialBuckets = [],
    name = DEFAULT_MINIO_CONTAINER_NAME,
    image = DEFAULT_MINIO_IMAGE,
    env = {},
    netHost = false,
    cmd = [],
    onFirstRun = noop,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }: MinioContainerOptions) {
    super({
      name,
      image,
      startupGracePeriod,
      portMappings: [`${port}:9000`, `${frontendPort}:9001`],
      env: {
        MINIO_ROOT_USER: accessKey,
        MINIO_ROOT_PASSWORD: secretKey,
        ...env
      },
      netHost,
      cmd,
      onFirstRun: () =>
        Promise.all([
          ...initialBuckets.map(bucketName =>
            ensureMinioBucketExists({
              bucketName,
              endPoint,
              port,
              useSSL,
              region,
              accessKey,
              secretKey
            })
          ),
          onFirstRun
        ])
    });
  }
}
