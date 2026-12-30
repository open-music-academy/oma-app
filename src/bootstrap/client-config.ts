import type { ClientConfigValues } from './server-config.ts';

// The values are assigned in the constructor
// biome-ignore lint/correctness/noUnusedVariables: adds the properties of the type to the class below
interface ClientConfig extends ClientConfigValues {}

class ClientConfig {
  constructor(configValues: Partial<ClientConfigValues> = {}) {
    Object.assign(this, configValues);
  }
}

export default ClientConfig;
