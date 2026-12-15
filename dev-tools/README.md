# dev-tools

The development tasks of oma-app and their helpers. They were the npm package `@educandu/dev-tools`
and the gulpfile of `oma-web`; since Phase 3 of the modernization they are plain Node scripts in this
repository, run by the `package.json` scripts (see the Commands section of the root README).

| File | Purpose |
| --- | --- |
| `tasks.js` | The tasks (async functions): build, development server, lint, tests, e2e, Docker services, migrations, favicon |
| `run.js` | Runs one task: `node dev-tools/run.js <task> [arguments]` |
| `esbuild.js`, `esbuild-plugin-*.js` | Client bundle, server transpilation into `dist/server/`, the verovio and package-redirect plugins (D-033) |
| `less.js`, `less-plugin-fixed-file-import.js` | LESS compilation of `src/main.less` |
| `compression.js`, `compression-worker.js` | Pre-compression (brotli, gzip) in worker threads |
| `biome.js`, `typescript.js`, `vitest.js` | Run Biome, the TypeScript compiler (type check only) and Vitest with the current Node |
| `docker-container.js`, `mongo-container.js`, `minio-container.js`, `minio-helper.js`, `maildev-container.js`, `tunnel-proxy-container.js` | The Docker services of the development environment |
| `node-process.js`, `process.js`, `load-balanced-node-process-group.js`, `load-balancer.js` | Starting and restarting the server, also as several instances behind a load balancer |
| `migrations.js` | Interactive database migrations (`pnpm migrate`) |
| `cli.js`, `env.js`, `helpers.js` | Command-line arguments, environment variables, small helpers |
| `index.js` | Re-exports the helpers for the e2e harness and the maintenance tools |

The license of the former package is in `LICENSE`.
