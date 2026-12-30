# dev-tools

The development tasks of oma-app and their helpers. They were the npm package `@educandu/dev-tools`
and the gulpfile of `oma-web`; since Phase 3 of the modernization they are plain Node scripts in this
repository, run by the `package.json` scripts (see the Commands section of the root README).

| File | Purpose |
| --- | --- |
| `tasks.ts` | The tasks (async functions): build, development server, lint, tests, e2e, Docker services, migrations, favicon |
| `run.ts` | Runs one task: `node dev-tools/run.ts <task> [arguments]` |
| `esbuild.ts`, `esbuild-plugin-*.js` | Client bundle, server transpilation into `dist/server/`, the verovio and package-redirect plugins |
| `compression.ts`, `compression-worker.ts` | Pre-compression (brotli, gzip) in worker threads |
| `biome.ts`, `typescript.ts`, `vitest.ts` | Run Biome, the TypeScript compiler (type check only) and Vitest with the current Node |
| `docker-container.ts`, `mongo-container.ts`, `minio-container.ts`, `minio-helper.ts`, `maildev-container.ts`, `tunnel-proxy-container.ts` | The Docker services of the development environment |
| `node-process.ts`, `process.ts`, `load-balanced-node-process-group.ts`, `load-balancer.ts` | Starting and restarting the server, also as several instances behind a load balancer |
| `migrations.ts` | Interactive database migrations (`pnpm migrate`) |
| `cli.ts`, `env.ts`, `helpers.ts` | Command-line arguments, environment variables, small helpers |

The license of the former package is in `LICENSE`.
