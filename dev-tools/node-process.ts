import { Process, type ProcessOptions, DEFAULT_ENV, DEFAULT_STDIO, DEFAULT_STARTUP_GRACE_PERIOD } from './process.ts';

// Node flags for running the server.
// --no-experimental-global-navigator: since Node 21, Node has a global "navigator". Libraries that take it as
// the sign of a browser (plyr runs its whole module only then, and needs "document") would break during
// server rendering, so the server runs without it, as on Node 20 (Phase 3, D-039).
export const SERVER_NODE_ARGS = ['--no-experimental-global-navigator', '--enable-source-maps'];

// Development: tsx compiles the sources (JSX, later TypeScript) while Node loads them
export const SERVER_SOURCE_NODE_ARGS = [...SERVER_NODE_ARGS, '--import', 'tsx'];

export type NodeProcessOptions = Omit<ProcessOptions, 'command' | 'args'> & { script: string; nodeArgs?: string[] };

export class NodeProcess extends Process {
  constructor({
    script,
    nodeArgs = [],
    env = DEFAULT_ENV,
    stdio = DEFAULT_STDIO,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }: NodeProcessOptions) {
    super({
      command: process.execPath,
      args: [...nodeArgs, script],
      env,
      stdio,
      startupGracePeriod
    });
  }
}
