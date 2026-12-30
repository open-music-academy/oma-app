import { isMac, noop } from './helpers.ts';
import { DEFAULT_STARTUP_GRACE_PERIOD, DockerContainer, type DockerContainerOptions } from './docker-container.ts';

const DEFAULT_TUNNEL_PROXY_IMAGE = 'educandu/inlets:1.0.0';
const DEFAULT_TUNNEL_PROXY_CONTAINER_NAME = 'tunnel-proxy';

type TunnelProxyContainerOptions = Partial<DockerContainerOptions> & {
  tunnelToken: string;
  tunnelDomain: string;
  localPort: number;
};

export class TunnelProxyContainer extends DockerContainer {
  constructor({
    tunnelToken,
    tunnelDomain,
    localPort,
    name = DEFAULT_TUNNEL_PROXY_CONTAINER_NAME,
    image = DEFAULT_TUNNEL_PROXY_IMAGE,
    env = {},
    onFirstRun = noop,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }: TunnelProxyContainerOptions) {
    super({
      name,
      image,
      startupGracePeriod,
      env,
      netHost: !isMac(),
      cmd: [
        'client',
        '--token',
        tunnelToken,
        '--url',
        `wss://${tunnelDomain}`,
        '--upstream',
        `http://${isMac() ? 'host.docker.internal' : 'localhost'}:${localPort}`
      ],
      onFirstRun
    });
  }
}
