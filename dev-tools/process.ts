import { delay } from './helpers.ts';
import { spawn, type ChildProcess, type StdioOptions } from 'node:child_process';

export type Env = Record<string, string | number | undefined>;

export const DEFAULT_ENV: Env = { ...process.env };
export const DEFAULT_STDIO: StdioOptions = 'inherit';
export const DEFAULT_STARTUP_GRACE_PERIOD = 250;

export type ProcessOptions = {
  command: string;
  args?: string[];
  env?: Env;
  stdio?: StdioOptions;
  startupGracePeriod?: number;
};

export class Process {
  command: string;
  args: string[];
  env: Env;
  stdio: StdioOptions;
  startupGracePeriod: number;
  _process: ChildProcess | null;

  constructor({
    command,
    args = [],
    env = DEFAULT_ENV,
    stdio = DEFAULT_STDIO,
    startupGracePeriod = DEFAULT_STARTUP_GRACE_PERIOD
  }: ProcessOptions) {
    this.command = command;
    this.args = args;
    this.env = env;
    this.stdio = stdio;
    this.startupGracePeriod = startupGracePeriod;
    this._process = null;
  }

  async start(env: Env = {}) {
    if (!this._process) {
      // Node turns numbers into text
      const options = { env: { ...this.env, ...env } as NodeJS.ProcessEnv, stdio: this.stdio };
      this._process = spawn(this.command, this.args, options);
      this._process.once('exit', () => {
        this._process = null;
      });
    }

    await delay(this.startupGracePeriod);
    return this._process;
  }

  async restart(env: Env = {}) {
    await Promise.all([this.waitForExit(), this.kill()]);
    return this.start(env);
  }

  async kill() {
    if (this._process) {
      this._process.kill();
      await delay(100);
    } else {
      await delay(0);
    }
  }

  waitForExit() {
    return new Promise<void>(resolve => {
      if (this._process) {
        this._process.once('exit', async () => {
          await delay(100);
          resolve();
        });
      } else {
        delay(0).then(resolve);
      }
    });
  }
}
