import type { ProcessOptions } from './processes.ts';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runToCompletion } from './processes.ts';
import { getAppEnv, repoDir, workspaceDir } from './config.ts';
import { SERVER_NODE_ARGS } from '../../dev-tools/node-process.ts';

const BUILD_MARKER_FILE = '.e2e-production-build';
const IMAGE_NAME = 'oma-app:e2e';
const OMA_WEB_NODE_VERSION = '20.17.0';

// oma-web needs Node 20, while the test tools need the Node version of this repository
function getOmaWebNodePath() {
  const args = ['exec', `--using=${OMA_WEB_NODE_VERSION}`, 'node', '--print', 'process.execPath'];
  return execFileSync('fnm', args, { encoding: 'utf8' }).trim();
}

export type Log = (message: string) => void;

type Target = {
  dir: string;
  ensureBuild(options: { log: Log }): Promise<void>;
  getAppProcess(): ProcessOptions;
  getCdnProxyProcess(): ProcessOptions;
};

// The application under test, selected with E2E_TARGET. The default is this repository ('oma-app').
// 'oma-app-image' is the same code as a Docker image, built from the Dockerfile.
// 'oma-web' is the frozen production code next to this repository; it is still needed to take the
// screenshot baseline (decision D-020).
const targets: Record<string, Target> = {
  'oma-app': {
    dir: repoDir,

    // Builds client, translations and server on every run: a build reused from an earlier run would test
    // stale code. With --external, the running environment of "pnpm e2e:serve" is used instead.
    async ensureBuild({ log }) {
      log('oma-app: creating production build');
      const run = path.resolve(this.dir, 'dev-tools/run.ts');
      await runToCompletion({
        command: process.execPath,
        args: [run, 'clean'],
        cwd: this.dir,
        env: { NODE_ENV: 'production' }
      });
      await runToCompletion({
        command: process.execPath,
        args: [run, 'build'],
        cwd: this.dir,
        env: { NODE_ENV: 'production' }
      });
    },

    // The compiled server with plain node, as in the Docker image ("pnpm start")
    getAppProcess() {
      return {
        name: 'app',
        command: process.execPath,
        args: [...SERVER_NODE_ARGS, 'dist/server/index.js'],
        cwd: this.dir
      };
    },

    getCdnProxyProcess() {
      return {
        name: 'cdn-proxy',
        command: process.execPath,
        args: ['node_modules/@educandu/rooms-auth-lambda/src/dev-server/run.js'],
        cwd: this.dir
      };
    }
  },

  'oma-app-image': {
    dir: repoDir,

    async ensureBuild({ log }) {
      log('oma-app-image: building the Docker image');
      await runToCompletion({ command: 'docker', args: ['build', '--tag', IMAGE_NAME, '.'], cwd: this.dir });
    },

    // On the host's network, so the app and its services have the same addresses as without a container.
    // "-e NAME" passes the variable on from the environment of the docker command.
    getAppProcess() {
      const envArgs = Object.keys(getAppEnv()).flatMap(name => ['-e', name]);
      return {
        name: 'app',
        command: 'docker',
        args: ['run', '--rm', '--network', 'host', ...envArgs, IMAGE_NAME],
        cwd: this.dir
      };
    },

    getCdnProxyProcess() {
      return targets['oma-app'].getCdnProxyProcess();
    }
  },

  'oma-web': {
    dir: path.resolve(workspaceDir, 'oma-web'),

    async ensureBuild({ log }) {
      const distDir = path.resolve(this.dir, 'dist');
      const markerFile = path.resolve(distDir, BUILD_MARKER_FILE);
      const distFiles = await fs.readdir(distDir).catch((): string[] => []);
      const entryScripts = distFiles.filter(file => /^main-[A-Z0-9]{8}\.js$/.test(file));

      if (distFiles.includes(BUILD_MARKER_FILE) && entryScripts.length === 1) {
        log('oma-web: using existing production build');
        return;
      }

      // The production build of oma-web shares its dist folder with the oma-web dev server ("yarn start").
      // We build only JS and CSS; the pre-compression step of "gulp build" takes minutes and is not needed.
      log('oma-web: creating production build (JS and CSS)');
      const gulp = path.resolve(this.dir, 'node_modules/gulp/bin/gulp.js');
      await runToCompletion({
        command: getOmaWebNodePath(),
        args: [gulp, 'clean'],
        cwd: this.dir,
        env: { NODE_ENV: 'production' }
      });
      await runToCompletion({
        command: getOmaWebNodePath(),
        args: [gulp, 'buildJs', 'buildCss'],
        cwd: this.dir,
        env: { NODE_ENV: 'production' }
      });
      await fs.writeFile(markerFile, new Date().toISOString());
    },

    getAppProcess() {
      return {
        name: 'app',
        command: getOmaWebNodePath(),
        args: [
          '--experimental-json-modules',
          '--experimental-loader',
          '@educandu/node-jsx-loader',
          '--enable-source-maps',
          'src/index.js'
        ],
        cwd: this.dir
      };
    },

    getCdnProxyProcess() {
      return {
        name: 'cdn-proxy',
        command: getOmaWebNodePath(),
        args: ['node_modules/@educandu/rooms-auth-lambda/src/dev-server/run.js'],
        cwd: this.dir
      };
    }
  }
};

export function getTarget() {
  const name = process.env.E2E_TARGET || 'oma-app';
  const target = targets[name];
  if (!target) {
    throw new Error(`Unknown E2E_TARGET '${name}'. Known targets: ${Object.keys(targets).join(', ')}`);
  }
  return { name, ...target };
}
