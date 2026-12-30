import { Docker } from 'docker-cli-js';
import { delay, isMac, noop } from './helpers.ts';

const docker = new Docker({ echo: false });

export const DEFAULT_STARTUP_GRACE_PERIOD = isMac() ? 4000 : 2000;

type DockerContainerSettings = {
  name: string;
  image: string;
  portMappings: string[];
  env: Record<string, string>;
  netHost: boolean;
  ulimits: string[];
  tmpfs: string[];
  volumes: string[];
  cmd: string[];
  onFirstRun: () => unknown;
  startupGracePeriod: number;
};

export type DockerContainerOptions = Pick<DockerContainerSettings, 'name' | 'image'> & Partial<DockerContainerSettings>;

export class DockerContainer implements DockerContainerSettings {
  name: string;
  image: string;
  portMappings: string[];
  env: Record<string, string>;
  netHost: boolean;
  ulimits: string[];
  tmpfs: string[];
  volumes: string[];
  cmd: string[];
  onFirstRun: () => unknown;
  startupGracePeriod: number;

  constructor({
    name,
    image,
    portMappings = [],
    env = {},
    netHost = false,
    ulimits = [],
    tmpfs = [],
    volumes = [],
    cmd = [],
    onFirstRun = noop,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }: DockerContainerOptions) {
    this.name = name;
    this.image = image;
    this.portMappings = portMappings;
    this.env = env;
    this.netHost = netHost;
    this.ulimits = ulimits;
    this.tmpfs = tmpfs;
    this.volumes = volumes;
    this.cmd = cmd;
    this.onFirstRun = onFirstRun;
    this.startupGracePeriod = startupGracePeriod;
  }

  async ensureIsRunning() {
    const container = await this._getContainer();
    if (!container) {
      await this.run();
    } else if (!container.status.startsWith('Up')) {
      await this.restart();
    }
  }

  async ensureIsRemoved() {
    if (await this._getContainer()) {
      await this.remove();
    }
  }

  async run() {
    let dockerCmd = `run -d --name ${this.name}`;
    if (this.netHost) {
      dockerCmd += ' --net host';
    }
    this.ulimits.forEach(ulimit => {
      dockerCmd += ` --ulimit ${ulimit}`;
    });
    this.tmpfs.forEach(directory => {
      dockerCmd += ` --tmpfs ${directory}`;
    });
    this.volumes.forEach(volume => {
      dockerCmd += ` -v "${volume}"`;
    });
    this.portMappings.forEach(portMapping => {
      dockerCmd += ` -p ${portMapping}`;
    });
    Object.entries(this.env).forEach(([key, value]) => {
      dockerCmd += ` -e ${key}="${value}"`;
    });
    dockerCmd += ` ${this.image}`;
    this.cmd.forEach(token => {
      dockerCmd += ` ${token}`;
    });
    await docker.command(dockerCmd);
    await delay(this.startupGracePeriod);
    await this.onFirstRun();
  }

  async restart() {
    await docker.command(`restart ${this.name}`);
    await delay(this.startupGracePeriod);
  }

  async remove() {
    await docker.command(`rm -f ${this.name}`);
    await delay(1000);
  }

  async _getContainer() {
    const data = await docker.command('ps -a');
    return data.containerList.find((c: { names: string; status: string }) => c.names === this.name);
  }
}
