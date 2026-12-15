# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Deeper analysis in `docs/analysis/`

Before doing non-trivial work, read the matching file(s) in [docs/analysis/](docs/analysis/):

- [architecture.md](docs/analysis/architecture.md) – DI, controllers, SSR/hydration, job scheduler
- [security.md](docs/analysis/security.md) – auth, permissions, sessions, uploads, validation
- [plugins.md](docs/analysis/plugins.md) – plugin contract and registration
- [open-issues.md](docs/analysis/open-issues.md) – known caveats and gaps

**Keep them current.** When your change invalidates a statement in one of those files, update the file in the same PR and bump the `Stand:` / `Commit:` header. Rules: [docs/analysis/README.md](docs/analysis/README.md).

## Project Overview

`oma-app` is the application behind openmusic.academy, the Open Music Academy (OMA), an OER learning platform for music. Since Phase 2 of the modernization it holds everything that used to be separate repositories, with their histories:

- `src/` – the application: the server entry `src/index.js`, the client entry `src/main.js`, the style entry `src/main.less`, server, services, stores, React components and plugins. It was the npm package `@educandu/educandu`; the application shell of `oma-web` (page and homepage templates, header, logo, OMA texts, static files) was merged into it in Phase 2b
- `src/plugins/<name>/` – the 11 OMA plugins (`list`, `music-mapping`, `piano`, `charts`, `embedded-html`, `flipbook`, `mei-studio`, `gap-genius`, `orchestration-assistant`, `pitch-analyzer`, `progression-models`), next to the built-in plugins; some have their own `CLAUDE.md`
- `src/utils/abc-tools/`, `src/utils/multitrack-audio-player/` – MusicXML/ABC conversion and the multitrack audio player, formerly the npm packages `@educandu/abc-tools` and `@educandu/multitrack-audio-player` (Phase 2d)
- `src/vendor/` – third-party code under its own license (`xml2abc.cjs`, LGPL): keep it unchanged and mark any change in the code; see `src/vendor/README.md`
- `dev-tools/` – build, Docker service, lint and migration helpers, formerly `@educandu/dev-tools`
- `tools/` – maintenance scripts `copy-data`, `dump-db`, `prune-env`, formerly the `tools` repository; never run them against staging or production without being asked

Nothing is an npm package any more: there is no package build, no `exports`, and nothing imports `@educandu/educandu`. There are no extension points for a host application either (custom resolvers, additional controllers, theme file and so on were removed in Phase 2b): the code is used only with its own configuration: the fixed values in `src/bootstrap/app-config.js` and the `OMA_*` environment variables read by `src/bootstrap/environment-config.js`.

## Common Commands

### Development
- `gulp` - Build and start the app in watch mode on port 3000 (default task; `--instances <n>`, `--tunnel`)
- `gulp test` - Run all tests with coverage
- `gulp lint` - Run eslint
- `gulp fix` - Run eslint in fixing mode

### Build
- `gulp build` - Build the app into `dist/` (JS bundle, CSS) and the translations, without pre-compression
- `gulp compressAssets` - Pre-compress `dist/` and `src/static/` (for the Docker image)
- `gulp clean` - Remove `dist/` and coverage

Node comes from `.node-version` (fnm), pnpm from corepack (`npx corepack@0.37.0 pnpm install`: Node 26 no longer ships corepack); the MongoDB, MinIO and Maildev services run in Docker (`gulp up`). The project uses gulp tasks only, no `package.json` scripts.

### Testing Individual Files
Use vitest directly:
```bash
pnpm exec vitest run path/to/file.spec.js
pnpm exec vitest watch path/to/file.spec.js
```

## Architecture

### Core Layers

**Bootstrap Layer** (`src/bootstrap/`)
- `server-bootstrapper.js` - Creates and configures the DI container, registers all services, stores, managers
- `client-bootstrapper.js` - Hydrates React app on client, sets up client-side DI container with managers (resources, theme, licenses, plugins), preloads modules and page components
- `server-config.js` - Validates and manages server configuration using Joi schemas
- `client-config.js` - Manages client-side configuration subset

**Server Layer** (`src/server/`)
- Express-based controllers handle HTTP requests
- `educandu-server.js` - Main Express app setup
- `controller-factory.js` - Registers and manages all controllers
- Controllers follow pattern: `{name}-controller.js` with corresponding routes

**Services Layer** (`src/services/`)
- Business logic and orchestration
- Services consume stores and implement domain operations
- Examples: `document-service.js`, `user-service.js`, `batch-service.js`
- `scheduling/job-scheduler.js` - Manages background jobs using toad-scheduler

**Stores Layer** (`src/stores/`)
- Direct database and CDN access
- `database.js` - MongoDB connection and operations
- `cdn.js` - AWS S3 CDN operations
- Individual stores: `document-store.js`, `user-store.js`, etc.
- `collection-specs/` - MongoDB collection schemas and indexes

**Domain Layer** (`src/domain/`)
- Constants, validation schemas, domain-specific middleware
- `validation.js` - Joi-based validation utilities
- `needs-authentication-middleware.js`, `needs-permission-middleware.js` - Auth guards
- `schemas/` - Joi validation schemas for API requests

### Frontend Architecture

**Components** (`src/components/`)
- React components organized by feature area
- `pages/` - Full page components (admin, dashboard, document, etc.)
- Context providers: `user-context.jsx`, `settings-context.js`, `container-context.js`
- Shared UI components for forms, media, navigation

**Plugins System** (`src/plugins/`)
- Extensible content plugin architecture
- Each plugin has:
  - `{name}-info.jsx` - Plugin metadata and registration
  - `{name}-display.jsx` - Component for displaying content to users
  - `{name}-editor.jsx` - Component for editing content
  - `{name}-icon.jsx` - Plugin icon component
  - `{name}.less` - Plugin-specific styles (optional)
  - `{name}.yml` - Plugin-specific translations (optional)
- `plugin-registry.js` - Lists all plugins (`builtInPluginInfos`): educandu's (markdown, image, video, audio, abc-notation, ear-training, interactive-media, etc.) and the 11 OMA plugins
- The `plugins` list in `src/bootstrap/app-config.js` enables plugins and sets the order in which they are offered (`annotation` is not enabled; `OMA_DISABLED_PLUGINS` disables more); styles and translations in a plugin folder are picked up by the globs of `src/main.less` and `gulp buildTranslations`
- Plugin type names (for example `musikisum/educandu-plugin-charts`), CSS class names and translation namespaces are stored in documents or used by existing content: never change them

**UI/API Layer**
- `src/ui/` - Client-side utilities (api-helper, mime-type-helper)
- `src/api-clients/` - Client-side API wrappers
- Server-side rendering support via `bootstrap/server-renderer.js`

### Data Flow

1. **Request Flow**: HTTP → Controller → Service → Store → Database/CDN
2. **DI Container** (`src/common/di.js`): Custom singleton-only dependency injection
   - Retrieve instances via `container.get(MyService)`
   - Most classes auto-instantiated with dependencies injected into constructor
   - Dependencies declared via static `dependencies` property on class
   - Complex instances (Database, Cdn, etc.) manually instantiated in in `server-bootstrapper.js` (server-side) or `client-bootstrapper.js` (client-side) and registered via `container.registerInstance()`
   - Detects circular dependencies automatically
3. **Client Hydration**: Server renders initial HTML with data in `window.__*__` globals (user, settings, resources, theme, etc.), then `client-bootstrapper.js` hydrates React app using `ReactDOMClient.hydrateRoot()`
4. **Migrations**: Database migrations in `migrations/` directory, managed by umzug
5. **Resources**: i18n translations in YAML files (`src/**/*.yml`), compiled to `src/resources/resources.json`
   - Translations use namespaced structure (namespace as top-level key)
   - Translation files placed next to the components that use them
   - `src/resources/common.yml` contains shared translations
   - Uses `i18next` and `i18next-icu` for ICU format support

### Configuration System

`src/bootstrap/environment-config.js` reads the values that differ between environments from `OMA_*` environment variables; `src/bootstrap/app-config.js` holds the fixed values (application name, plugin list, AMB metadata, SAML identity providers). `ServerConfig` (`src/bootstrap/server-config.js`) combines and validates both, and `src/index.js` starts the server. It includes:
- Database connection (MongoDB with replica set)
- CDN configuration (AWS S3)
- SMTP settings for emails
- Session/cookie configuration
- Plugin list to enable
- SAML authentication setup (optional)
- AMB endpoint configuration (optional)

See [docs/configuration.md](docs/configuration.md) for all configuration options.

### Testing

- Test files: `*.spec.js` alongside source files
- Files that contain JSX end in `.jsx` (since Phase 3); all other JavaScript files end in `.js`
- Test framework: Vitest with coverage via `@vitest/coverage-v8`
- Mocking: Sinon for stubs/spies, `node-mocks-http` for HTTP mocking
- Run specific tests: `pnpm exec vitest run path/to/file.spec.js`
- The specs run without Node's global `navigator` (`--no-experimental-global-navigator` in `vitest.config.js`), like the server: libraries such as plyr take it as the sign of a browser

### End-to-end tests (Playwright)

The suite in `e2e/` is the safety net for the modernization; read [e2e/README.md](e2e/README.md) before changing it.

- Run from the repo root with the pinned Node: `gulp e2e [--spec path] [--grep title]`. It starts the Docker services and its own environment (ports 3100/10100, database `e2e-educandu-db`, bucket `e2e-educandu-cdn`). Other tasks: `e2eUi` (Playwright UI mode), `e2eDebug` (Inspector), `e2eServe`, `e2eReport`, and `e2eGallery` / `e2eGalleryUpdate` (screenshot comparison with a local baseline taken from `oma-web`; run it after changes that can affect rendering).
- While iterating: `gulp e2eServe` in one terminal, `gulp e2e --external …` in another.
- The project uses gulp tasks only, no `package.json` scripts.
- CI (`.github/workflows/verify.yml`) runs lint, unit tests, build and `gulp e2e` as parallel jobs on every push.
- The suite tests this repository (`E2E_TARGET=oma-app`, the default; see `e2e/harness/targets.js`). The `oma-web` target (the frozen checkout next to this repo) is only needed to take the screenshot baseline.
- Tests create their own data with the helpers in `e2e/support/`; the fixture is read-only. Selectors use roles, labels and text.
- A behavior change in the app that breaks a test needs a deliberate decision: fix the app, or change the test and say why in the commit.

### GitHub workflows

Workflows may only lint, test and build. Nothing is published or deployed from this repository until the cutover: no npm publish, Docker push, releases or deployments, also not when workflows come in with imported repositories (decision D-021). `gulp verifyWorkflows` enforces this in CI for all workflows and local actions in `.github/`. The package is marked `private`.

### Build System

- Build tool: Gulp with tasks defined in `gulpfile.js`
- Bundling: esbuild bundles `src/main.js`
- Styles: LESS compilation of `src/main.less`, which imports all styles below `src/` with two globs (base styles and components, then plugins)
- Translations: YAML → JSON merging via `dev-tools/` (the build, Docker service, lint and migration helpers used by the gulpfile; formerly `@educandu/dev-tools`)
- Output: `dist/` (served at `/` together with the static files of `src/static/`, which include the images in `src/static/images/`)

### Local Development Environment

Required services (Docker containers):
- **MongoDB** (port 27017) - Main database with replica set
- **MinIO** (port 9000) - S3-compatible CDN storage, UI at http://localhost:9000
- **Maildev** (ports 8025 SMTP, 8000 UI) - Email testing at http://localhost:8000
- **OMA app** (port 3000 or 400x for multiple instances)

### Key Technical Details

- **Node.js version**: 26 (`.node-version`). The server runs with `--no-experimental-global-navigator` (see `dev-tools/node-process.js`). The native addons `canvas` and `gl`, which only optional dependencies wanted for running fabric, pdf.js and OpenSheetMusicDisplay in Node, are not installed (`overrides` in `pnpm-workspace.yaml`)
- **React**: ~18.2.0 (server-side and client-side rendering)
- **Database**: MongoDB with replica set required
- **Authentication**: Passport.js with local and SAML strategies
- **File uploads**: Multer with S3 storage
- **Styling**: LESS with Ant Design theming
  - CSS follows SuitCSS naming conventions
  - LESS files placed side-by-side with React components
  - Component parts nested inside parent component class in LESS
- **i18n**: i18next with ICU format support (i18next-icu)
  - Translation YAML files co-located with components
  - Namespaced translation structure
- **Module system**: ES modules (type: "module")
- **Package manager**: pnpm (through corepack, pinned in `package.json`), strict layout: code can only import packages declared in `package.json`. Version overrides and the dependencies allowed to run build scripts (`allowBuilds`) are in `pnpm-workspace.yaml`
