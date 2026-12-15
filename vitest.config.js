import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: {
    loader: 'jsx',
    include: ['src/**/*.js'],
    exclude: []
  },
  test: {
    include: ['src/**/*.spec.js', 'migrations/**/*.spec.js'],
    exclude: ['migrations/archived/**/*.spec.js'],
    setupFiles: ['src/test-setup.js'],
    hookTimeout: 25000,
    // Without Node's global "navigator", as the server runs (see dev-tools/node-process.js): libraries
    // that take it as the sign of a browser, such as plyr, would fail when a spec imports them (D-039)
    poolOptions: {
      threads: { execArgv: ['--no-experimental-global-navigator'] },
      forks: { execArgv: ['--no-experimental-global-navigator'] }
    },
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['src/**'],
      exclude: [
        'src/api-clients/**',
        'src/components/**',
        'src/plugins/**',
        'src/stores/collection-specs/**',
        'src/test-helper.js',
        'src/test-setup.js'
      ]
    }
  }
});
