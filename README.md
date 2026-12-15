# oma-app

The application behind [openmusic.academy](https://openmusic.academy): the Open Music Academy (OMA), an OER learning platform for music. This repository holds the whole application: the server and client from the former `oma-web`, the educandu framework it was built on, its 11 OMA plugins, and the build and maintenance tooling. Each of these was its own repository; their histories are part of this one.

## Layout

| Folder | Content | Formerly |
| --- | --- | --- |
| `src/` | The application: server entry (`index.js`), client entry (`main.js`), style entry (`main.less`), server, services, stores, React components (including the OMA page templates, header and logo), plugins, translations, static files and images (`static/`), favicon sources (`favicon/`) | `educandu` and `oma-web` |
| `src/plugins/<name>/` | The OMA plugins (`list`, `music-mapping`, `piano`, `charts`, `embedded-html`, `flipbook`, `mei-studio`, `gap-genius`, `orchestration-assistant`, `pitch-analyzer`, `progression-models`), next to the built-in ones | 11 plugin repositories |
| `src/utils/abc-tools/`, `src/utils/multitrack-audio-player/` | MusicXML to ABC conversion and transposition; the multitrack audio player (Web Audio API) | npm packages `@educandu/abc-tools`, `@educandu/multitrack-audio-player` |
| `src/vendor/` | Third-party code under its own license (`xml2abc.cjs`, LGPL) | `@educandu/abc-tools` |
| `migrations/` | MongoDB migrations (umzug) | `educandu` |
| `dev-tools/` | Build, Docker service, lint and migration helpers used by the gulpfile | `@educandu/dev-tools` |
| `tools/` | Maintenance scripts `copy-data`, `dump-db`, `prune-env`, see [tools/README.md](tools/README.md) | `tools` |
| `e2e/` | Playwright end-to-end tests and the screenshot comparison, see [e2e/README.md](e2e/README.md) | |
| `docs/` | [Server configuration](docs/configuration.md), [code analysis](docs/analysis/) | |

## Prerequisites

- Node.js in the version of `.node-version` (for example with fnm: `fnm use`)
- pnpm through corepack, in the version pinned in `package.json` (`packageManager`): `corepack pnpm install`. The corepack bundled with Node 20.17 cannot verify current pnpm releases; use a newer one without installing it: `npx corepack@0.37.0 pnpm install`. Build scripts of dependencies run only when listed under `allowBuilds` in `pnpm-workspace.yaml`
- Docker, for MongoDB, MinIO and Maildev
- gulp: the project uses gulp tasks only, no `package.json` scripts (`npx gulp <task>` works without a global install)

## Commands

| Task | What it does |
| --- | --- |
| `gulp` | Starts the containers, builds the app and runs it on port 3000 in watch mode. `--instances 3` runs several instances behind a load balancer (ports 400x); `--tunnel` serves the app over a tunnel (needs `TUNNEL_TOKEN`, `TUNNEL_WEBSITE_DOMAIN`, `TUNNEL_WEBSITE_CDN_DOMAIN`) |
| `gulp build` | Builds `dist/` (JS bundle, CSS) and the translations (`src/resources/resources.json`) |
| `gulp compressAssets` | Pre-compresses `dist/` and `src/static/` (for the Docker image) |
| `gulp clean` | Removes `dist/` and the coverage report |
| `gulp lint` / `gulp fix` | ESLint, checking or fixing |
| `gulp test` / `gulp testWatch` | Unit tests (Vitest), with coverage or in watch mode |
| `gulp e2e` | End-to-end tests against a fresh build; more e2e tasks in [e2e/README.md](e2e/README.md) |
| `gulp up` / `gulp down` | Starts or removes all containers; single ones with `mongoUp`, `minioUp`, `maildevUp` and their `Down` tasks |
| `gulp migrate` | Runs the database migrations |
| `gulp createSamlCertificate --domain <name>` | Creates a self-signed certificate for SAML (`--days`, `--dir` optional) |
| `gulp verify` | Workflow check, lint, unit tests and build, as in CI |

Local ports: 3000 app (400x for single instances with `--instances`), 10000 CDN proxy for room media, 9000 MinIO (UI at <http://localhost:9000>), 8000 Maildev UI (<http://localhost:8000>), 8025 Maildev SMTP, 27017 MongoDB.

## Configuration

Everything that differs between environments comes from `OMA_*` environment variables (`src/bootstrap/environment-config.js`); the fixed values of the application, such as the enabled plugins, are in `src/bootstrap/app-config.js`. [docs/configuration.md](docs/configuration.md) describes both.

## CI

`.github/workflows/verify.yml` runs lint, unit tests, build and the e2e suite on every push. Nothing is published or deployed from this repository (no npm package, Docker push or release); `gulp verifyWorkflows` enforces this for all workflows.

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
