import { parseArgs } from 'node:util';

// The arguments of all tasks in tasks.ts; unknown ones are ignored
const { values } = parseArgs({
  args: process.argv.slice(2),
  strict: false,
  options: {
    // startServer
    instances: { type: 'string' },
    tunnel: { type: 'boolean' },
    // createSamlCertificate
    domain: { type: 'string' },
    days: { type: 'string' },
    dir: { type: 'string' },
    // e2e
    spec: { type: 'string', multiple: true },
    grep: { type: 'string' },
    workers: { type: 'string' },
    external: { type: 'boolean' }
  }
});

const toNumber = (value: string | undefined) => (value ? Number(value) : null);

// With "strict: false", parseArgs does not check the types: an option without its value comes as true
type Options = {
  tunnel?: boolean;
  domain?: string;
  dir?: string;
  spec?: string[];
  grep?: string;
  workers?: string;
  external?: boolean;
  instances?: string;
  days?: string;
};
const options = values as Options;

export const cliArgs = {
  ...options,
  instances: toNumber(options.instances),
  days: toNumber(options.days)
};
