import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.{js,ts,tsx}', 'migrations/**/*.spec.{js,ts}'],
    exclude: ['migrations/archived/**/*.spec.js'],
    setupFiles: ['src/test-setup.js'],
    globalSetup: ['vitest.global-setup.js'],
    // A worker keeps its loaded modules from one spec file to the next, which halves the time of a run: most
    // specs import the whole server. So a spec must undo what it changes in shared modules (sandbox.restore()).
    isolate: false,
    // Without Node's global "navigator", as the server runs (see dev-tools/node-process.js): libraries
    // that take it as the sign of a browser, such as plyr, would fail when a spec imports them (D-039)
    execArgv: ['--no-experimental-global-navigator'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{js,jsx,ts,tsx}'],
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
