import { parseArgs } from 'node:util';

// The arguments of all tasks in tasks.js; unknown ones are ignored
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
    // check
    since: { type: 'string' },
    // e2e
    spec: { type: 'string', multiple: true },
    grep: { type: 'string' },
    workers: { type: 'string' },
    external: { type: 'boolean' }
  }
});

const toNumber = value => (value ? Number(value) : null);

export const cliArgs = {
  ...values,
  instances: toNumber(values.instances),
  days: toNumber(values.days)
};
