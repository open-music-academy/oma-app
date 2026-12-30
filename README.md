# oma-app

The application behind [openmusic.academy](https://openmusic.academy): the Open Music Academy (OMA), an OER learning platform for music. This repository holds the whole application: the server and client from the former `oma-web`, the educandu framework it was built on, its 11 OMA plugins, and the build and maintenance tooling. Each of these was its own repository; their histories are part of this one.

## Layout

| Folder | Content | Formerly |
| --- | --- | --- |
| `src/` | The application: server entry (`index.js`), client entry (`main.js`), style entry (`tailwind.css`), server, services, stores, React components (including the OMA page templates, header and logo), plugins, translations, static files and images (`static/`), favicon sources (`favicon/`) | `educandu` and `oma-web` |
| `src/plugins/<name>/` | The OMA plugins (`list`, `music-mapping`, `piano`, `charts`, `embedded-html`, `flipbook`, `mei-studio`, `gap-genius`, `orchestration-assistant`, `pitch-analyzer`, `progression-models`), next to the built-in ones | 11 plugin repositories |
| `src/utils/abc-tools/`, `src/utils/multitrack-audio-player/` | MusicXML to ABC conversion and transposition; the multitrack audio player (Web Audio API) | npm packages `@educandu/abc-tools`, `@educandu/multitrack-audio-player` |
| `src/vendor/` | Third-party code under its own license (`xml2abc.cjs`, LGPL) | `@educandu/abc-tools` |
| `migrations/` | MongoDB migrations (umzug) | `educandu` |
| `dev-tools/` | The development tasks (`tasks.ts`, run by the `package.json` scripts) and their build, Docker service, lint and migration helpers | `@educandu/dev-tools` |
| `tools/` | Maintenance scripts `copy-data`, `dump-db`, `prune-env`, see [tools/README.md](tools/README.md) | `tools` |
| `e2e/` | Playwright end-to-end tests and the screenshot comparison, see [e2e/README.md](e2e/README.md) | |
| `docs/` | [Architecture](docs/architecture.md), [plugins](docs/plugins.md), [security](docs/security.md), [testing](docs/testing.md), [recipes for common tasks](docs/recipes/README.md), [server configuration](docs/configuration.md), [changelogs of the former plugin repositories](docs/history/) | |

## Prerequisites

- Node.js in the version of `.node-version` (for example with fnm: `fnm use`)
- pnpm through corepack, in the version pinned in `package.json` (`packageManager`): Node 26 no longer ships corepack; run it without installing it: `npx corepack@0.37.0 pnpm install`. Build scripts of dependencies run only when listed under `allowBuilds` in `pnpm-workspace.yaml`
- Docker, for MongoDB, MinIO and Maildev

## Commands

The `package.json` scripts call the tasks in `dev-tools/tasks.js` through `node dev-tools/run.js <task>`; arguments follow the script name (`pnpm e2e --spec rooms`).

| Script | What it does |
| --- | --- |
| `pnpm dev` | Starts the containers, builds the client and runs the server from the sources (tsx) on port 3000; rebuilds and restarts on changes. `--instances 3` runs several instances behind a load balancer (ports 400x); `--tunnel` serves the app over a tunnel (needs `TUNNEL_TOKEN`, `TUNNEL_WEBSITE_DOMAIN`, `TUNNEL_WEBSITE_CDN_DOMAIN`) |
| `pnpm build` | Builds `dist/`: client bundle and CSS (`dist/client/`, served at `/`), translations (`dist/resources.json`), the compiled server (`dist/server/`) |
| `pnpm start` | Runs the compiled server with plain node (after `pnpm build`), as the Docker image does |
| `pnpm compress` | Pre-compresses `dist/client/` and `src/static/` (brotli and gzip, for the Docker image) |
| `pnpm clean` | Removes `dist/` and the coverage report |
| `pnpm lint` / `pnpm lint:fix` | Biome: lint rules and formatting, checking or fixing |
| `pnpm check` | Fast feedback: lint, type check and unit tests at the same time (about 20 seconds); `pnpm check src/plugins/charts` runs only the unit tests in that folder (about 3 seconds) |
| `pnpm test` / `pnpm test:watch` | Unit tests (Vitest), with coverage or in watch mode; starts the tests' own MongoDB (`mongo-test`, data in RAM; `pnpm mongo:test:up` alone) |
| `pnpm e2e` | End-to-end tests against a fresh build; more e2e scripts in [e2e/README.md](e2e/README.md) |
| `pnpm services:up` / `pnpm services:down` | Starts or removes all containers (`pnpm mongo:up` starts MongoDB only) |
| `pnpm migrate` | Runs the database migrations |
| `pnpm saml:certificate --domain <name>` | Creates a self-signed certificate for SAML (`--days`, `--dir` optional) |
| `pnpm favicon:generate` | Generates the favicons from `src/favicon/favicon.png` |
| `pnpm typecheck` | TypeScript: checks the `.ts` and `.tsx` files (`tsconfig.json`) |
| `pnpm verify` | Workflow check, lint, type check, unit tests and build, as in CI (`pnpm verify:workflows` alone) |

Local ports: 3000 app (400x for single instances with `--instances`), 10000 CDN proxy for room media, 9000 MinIO (UI at <http://localhost:9000>), 8000 Maildev UI (<http://localhost:8000>), 8025 Maildev SMTP, 27017 MongoDB, 27018 MongoDB of the unit tests.

## Docker image

`docker build -t openmusicacademy/oma-app .` builds the whole application inside the image (BuildKit; nothing from the host's `dist/` or `node_modules/` is used). The final stage holds only what the server reads at runtime: the compiled server, the pre-compressed client and static files, the migrations and the production dependencies. A file the server newly reads from `src/` at runtime (`src/utils/app-paths.js`) has to be added to the `Dockerfile`. `E2E_TARGET=oma-app-image pnpm e2e` runs the e2e suite against the image.

## Configuration

Everything that differs between environments comes from `OMA_*` environment variables (`src/bootstrap/environment-config.js`); the fixed values of the application, such as the enabled plugins, are in `src/bootstrap/app-config.js`. [docs/configuration.md](docs/configuration.md) describes both.

## CI

`.github/workflows/verify.yml` runs lint, type check, unit tests, build, a build of the Docker image (neither pushed nor run) and the e2e suite on every push; a new push to a branch cancels the branch's running check, except on `main`. Nothing is published or deployed from this repository (no npm package, Docker push or release); `pnpm verify:workflows` enforces this for all workflows.

## OERSI integration

The AMB endpoint (`OMA_AMB_API_KEY`, and the AMB metadata in `src/bootstrap/app-config.js`) integrates OMA into the OERSI platform: <https://oersi.org/resources/?provider=%5B%22Open+Music+Academy%22%5D>

---

## Third-party code

`src/vendor/` holds code written by others under their own licenses (today `xml2abc.cjs`, LGPL); see [src/vendor/README.md](src/vendor/README.md).

## OER learning platform for music

Funded by 'Stiftung Innovation in der Hochschullehre'

<img src="https://stiftung-hochschullehre.de/wp-content/uploads/2020/07/logo_stiftung_hochschullehre_screenshot.jpg)" alt="Logo der Stiftung Innovation in der Hochschullehre" width="200"/>

A Project of the 'Hochschule für Musik und Theater München' (University for Music and Performing Arts)

<img src="https://upload.wikimedia.org/wikipedia/commons/d/d8/Logo_Hochschule_f%C3%BCr_Musik_und_Theater_M%C3%BCnchen_.png" alt="Logo der Hochschule für Musik und Theater München" width="200"/>

Project owner: Hochschule für Musik und Theater München\
Project management: Ulrich Kaiser
