import { Process, DEFAULT_ENV, DEFAULT_STDIO, DEFAULT_STARTUP_GRACE_PERIOD } from './process.js';

// --no-experimental-global-navigator: since Node 21, Node has a global "navigator". Libraries that take it as
// the sign of a browser (plyr runs its whole module only then, and needs "document") would break during
// server rendering, so the server runs without it, as on Node 20 (Phase 3, D-039)
const JSX_LOADER_NODE_FLAGS = [
  '--no-experimental-global-navigator',
  '--experimental-json-modules',
  '--experimental-loader',
  '@educandu/node-jsx-loader',
  '--enable-source-maps'
];

export class NodeProcess extends Process {
  constructor({
    script,
    jsx = false,
    env = DEFAULT_ENV,
    stdio = DEFAULT_STDIO,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }) {
    super({
      command: process.execPath,
      args: jsx ? [...JSX_LOADER_NODE_FLAGS, script] : [script],
      env,
      stdio,
      startupGracePeriod
    });
  }
}
