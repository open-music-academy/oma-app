import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { stateDir } from './config.ts';

const logDir = path.resolve(stateDir, 'logs');

type CommandOptions = {
  command: string;
  args: string[];
  cwd: string;
  env?: Record<string, string>;
};

export type ProcessOptions = CommandOptions & { name: string };

export type RunningProcess = ReturnType<typeof startProcess>;

export function runToCompletion({ command, args, cwd, env = {} }: CommandOptions) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', data => {
      output += data;
    });
    child.stderr.on('data', data => {
      output += data;
    });
    child.on('error', reject);
    child.on('exit', code =>
      code === 0
        ? resolve(output)
        : reject(new Error(`'${[command, ...args].join(' ')}' exited with code ${code}\n${output}`))
    );
  });
}

// Starts a long-running process in its own process group and writes its output to e2e/.state/logs/<name>.log.
export function startProcess({ name, command, args, cwd, env = {} }: ProcessOptions) {
  mkdirSync(logDir, { recursive: true });
  const logFile = path.resolve(logDir, `${name}.log`);
  const logStream = createWriteStream(logFile, { flags: 'w' });

  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true
  });

  child.stdout.pipe(logStream);
  child.stderr.pipe(logStream);

  let exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null = null;
  child.on('exit', (code, signal) => {
    exitInfo = { code, signal };
  });

  return {
    name,
    logFile,
    get exitInfo() {
      return exitInfo;
    },
    async stop() {
      if (exitInfo) {
        return;
      }
      const exited = new Promise(resolve => {
        child.once('exit', resolve);
      });
      try {
        process.kill(-child.pid!, 'SIGTERM');
      } catch {
        return;
      }
      const timeout = new Promise(resolve => {
        setTimeout(() => resolve('timeout'), 10000);
      });
      if ((await Promise.race([exited, timeout])) === 'timeout') {
        try {
          process.kill(-child.pid!, 'SIGKILL');
        } catch {
          // already gone
        }
      }
    }
  };
}

export async function waitForUrl(
  url: string,
  {
    process: proc,
    timeoutMs = 120000,
    isReady = res => res.status === 200
  }: { process?: RunningProcess; timeoutMs?: number; isReady?: (res: Response) => boolean } = {}
) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (proc?.exitInfo) {
      throw new Error(
        `Process '${proc.name}' exited (${JSON.stringify(proc.exitInfo)}) before ${url} was ready. See ${proc.logFile}`
      );
    }
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (isReady(res)) {
        return;
      }
    } catch {
      // not listening yet
    }
    await new Promise(resolve => {
      setTimeout(resolve, 500);
    });
  }
  throw new Error(`Timed out after ${timeoutMs} ms waiting for ${url}${proc ? `. See ${proc.logFile}` : ''}`);
}

// Fails early when a port is taken, for example by a test environment that was not shut down.
// Otherwise the tests would silently run against the old processes.
export function assertPortIsFree(port: number) {
  return new Promise<void>((resolve, reject) => {
    const server = net.createServer();
    server.once('error', () =>
      reject(new Error(`Port ${port} is in use. Stop the process listening on it (e.g. a previous "pnpm e2eServe").`))
    );
    server.once('listening', () => server.close(() => resolve()));
    server.listen(port, '127.0.0.1');
  });
}
