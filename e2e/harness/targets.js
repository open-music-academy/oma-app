import path from 'node:path';
import { promises as fs } from 'node:fs';
import { runToCompletion } from './processes.js';
import { workspaceDir } from './config.js';

const BUILD_MARKER_FILE = '.e2e-production-build';

// The application under test. Phase 1 tests the frozen oma-web (current production code). After the
// consolidation, an 'oma-app' target is added here and selected with E2E_TARGET=oma-app.
const targets = {
  'oma-web': {
    dir: path.resolve(workspaceDir, 'oma-web'),

    async ensureBuild({ log }) {
      const distDir = path.resolve(this.dir, 'dist');
      const markerFile = path.resolve(distDir, BUILD_MARKER_FILE);
      const distFiles = await fs.readdir(distDir).catch(() => []);
      const entryScripts = distFiles.filter(file => /^main-[A-Z0-9]{8}\.js$/.test(file));

      if (distFiles.includes(BUILD_MARKER_FILE) && entryScripts.length === 1) {
        log('oma-web: using existing production build');
        return;
      }

      // The production build of oma-web shares its dist folder with the oma-web dev server ("yarn start").
      // We build only JS and CSS; the pre-compression step of "gulp build" takes minutes and is not needed.
      log('oma-web: creating production build (JS and CSS)');
      const gulp = path.resolve(this.dir, 'node_modules/gulp/bin/gulp.js');
      await runToCompletion({ command: process.execPath, args: [gulp, 'clean'], cwd: this.dir, env: { NODE_ENV: 'production' } });
      await runToCompletion({ command: process.execPath, args: [gulp, 'buildJs', 'buildCss'], cwd: this.dir, env: { NODE_ENV: 'production' } });
      await fs.writeFile(markerFile, new Date().toISOString());
    },

    getAppProcess() {
      return {
        name: 'app',
        command: process.execPath,
        args: ['--experimental-json-modules', '--experimental-loader', '@educandu/node-jsx-loader', '--enable-source-maps', 'src/index.js'],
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
  }
};

export function getTarget() {
  const name = process.env.E2E_TARGET || 'oma-web';
  const target = targets[name];
  if (!target) {
    throw new Error(`Unknown E2E_TARGET '${name}'. Known targets: ${Object.keys(targets).join(', ')}`);
  }
  return { name, ...target };
}
