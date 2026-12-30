import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Files and folders the server reads at runtime. The server runs from the sources in src/ (development,
// unit tests) or compiled into dist/server/ (production), so paths relative to a module's own location
// would differ between the two; they are resolved from the application root, the nearest folder above
// this module with a package.json (server only).
function findAppRoot(startDir: string) {
  let dir = startDir;
  while (!existsSync(path.join(dir, 'package.json'))) {
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(`No package.json found above ${startDir}`);
    }
    dir = parent;
  }
  return dir;
}

const appRoot = findAppRoot(path.dirname(fileURLToPath(import.meta.url)));

export const appPaths = {
  // The client build (hashed JS and CSS files), served at "/"; the compiled server is in dist/server/
  clientDir: path.join(appRoot, 'dist/client'),
  // The client files that each page and each plugin's display need (dev-tools/esbuild-plugin-page-files.js)
  pageFilesFile: path.join(appRoot, 'dist/page-files.json'),
  // The merged translations (src/**/*.yml)
  resourcesFile: path.join(appRoot, 'dist/resources.json'),
  staticDir: path.join(appRoot, 'src/static'),
  faviconDataFile: path.join(appRoot, 'src/favicon/favicon-data.json'),
  migrationsDir: path.join(appRoot, 'migrations')
};
