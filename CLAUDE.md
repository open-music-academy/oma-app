# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Deeper documentation in `docs/`

Before doing non-trivial work, read the matching file:

- [architecture.md](docs/architecture.md) – layers, dependency injection, requests and routes, server rendering, documents and revisions, database, jobs
- [plugins.md](docs/plugins.md) – plugin contract and registration
- [security.md](docs/security.md) – login, sessions, permissions, uploads, validation, and a checklist for changes
- [configuration.md](docs/configuration.md) – all configuration options

**Keep them current.** When a change makes a statement in one of these files wrong, correct it in the same commit. The repository is public: security problems never go into the docs, commits or comments.

## Project Overview

`oma-app` is the application behind openmusic.academy, the Open Music Academy (OMA), an OER learning platform for music. Since Phase 2 of the modernization it holds everything that used to be separate repositories, with their histories:

- `src/` – the application: the server entry `src/index.js`, the client entry `src/main.js`, the style entry `src/tailwind.css` (Tailwind CSS, shadcn/ui and the plain CSS files), server, services, stores, React components and plugins. It was the npm package `@educandu/educandu`; the application shell of `oma-web` (page and homepage templates, header, logo, OMA texts, static files) was merged into it in Phase 2b
- `src/plugins/<name>/` – the 11 OMA plugins (`list`, `music-mapping`, `piano`, `charts`, `embedded-html`, `flipbook`, `mei-studio`, `gap-genius`, `orchestration-assistant`, `pitch-analyzer`, `progression-models`), next to the built-in plugins; some have their own `CLAUDE.md`
- `src/utils/abc-tools/`, `src/utils/multitrack-audio-player/` – MusicXML/ABC conversion and the multitrack audio player, formerly the npm packages `@educandu/abc-tools` and `@educandu/multitrack-audio-player` (Phase 2d)
- `src/vendor/` – third-party code under its own license (`xml2abc.cjs`, LGPL): keep it unchanged and mark any change in the code; see `src/vendor/README.md`
- `dev-tools/` – build, Docker service, lint and migration helpers, formerly `@educandu/dev-tools`
- `tools/` – maintenance scripts `copy-data`, `dump-db`, `prune-env`, formerly the `tools` repository; never run them against staging or production without being asked

Nothing is an npm package any more: there is no package build, no `exports`, and nothing imports `@educandu/educandu`. There are no extension points for a host application either (custom resolvers, additional controllers, theme file and so on were removed in Phase 2b): the code is used only with its own configuration: the fixed values in `src/bootstrap/app-config.js` and the `OMA_*` environment variables read by `src/bootstrap/environment-config.js`.

## Common Commands

The `package.json` scripts call the tasks in `dev-tools/tasks.js` (`node dev-tools/run.js <task>`); arguments follow the script name. Run pnpm as `npx corepack@0.37.0 pnpm …` (Node 26 ships no corepack) with the Node of `.node-version` (fnm).

### Development
- `pnpm dev` - Build the client, start the Docker services and run the server from the sources with tsx on port 3000; rebuilds and restarts on changes (`--instances <n>`, `--tunnel`)
- `pnpm test` - Run all unit tests with coverage (under a minute); starts its own MongoDB container `mongo-test` (port 27018, data in RAM)
- `pnpm lint` / `pnpm lint:fix` - Run Biome (lint rules and formatting, `biome.json`), checking or fixing
- `pnpm typecheck` - Run the TypeScript compiler over the `.ts` and `.tsx` files (no output files, under a second)
- `pnpm services:up` / `pnpm services:down` - MongoDB, MinIO and Maildev in Docker
- `pnpm ui:add <component…>` - Add shadcn/ui components to `src/components/ui/` with the pinned CLI and `components.json` (see `dev-tools/shadcn.js`); then add the packages it names with pnpm. Existing (adapted) components are kept unless `--overwrite` is given
- `/tests` (development only, for admins) - the application's components, one tab each, in their states and in a playground of their main props, plus widgets for larger parts (`src/components/pages/tests.tsx`, tabs listed in `src/components/pages/tests/entries.ts`; Phase 5a, D-072). A new component gets a sample in `src/components/pages/tests/samples/`

### Build
- `pnpm build` - Build `dist/`: client bundle and CSS in `dist/client/`, translations in `dist/resources.json`, the server compiled file by file into `dist/server/`; no pre-compression
- `pnpm start` - Run the compiled server with plain node (as the Docker image does)
- `pnpm compress` - Pre-compress `dist/client/` and `src/static/` (for the Docker image)
- `pnpm clean` - Remove `dist/` and coverage
- `pnpm verify` - Workflow check, lint, type check, unit tests and build, as in CI

### Testing Individual Files
Use vitest directly:
```bash
pnpm exec vitest run path/to/file.spec.js
pnpm exec vitest watch path/to/file.spec.js
```
Specs that use the database need the `mongo-test` container: `pnpm mongo:test:up` (`pnpm test` starts it itself).

## Architecture

### Core Layers

**Bootstrap Layer** (`src/bootstrap/`)
- `server-bootstrapper.js` - Creates and configures the DI container, registers all services, stores, managers
- `client-bootstrapper.js` - Hydrates React app on client, sets up client-side DI container with managers (resources, licenses, plugins), preloads the page component
- `server-config.js` - Validates and manages server configuration using a Zod schema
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
- `validation.ts` - `validate(data, schema)`, throws a `ValidationError` naming all problems; plugins use it in `validateContent`
- `needs-authentication-middleware.js`, `needs-permission-middleware.js` - Auth guards
- `schemas/` - Zod schemas for API requests and database documents (`import * as z from 'zod'`): `z.strictObject` for objects (unknown keys are an error), `z.string().min(1)` unless an empty string makes sense; shared ones in `shared-schemas.ts`

### Frontend Architecture

**Components** (`src/components/`)
- React components organized by feature area
- `pages/` - Full page components (admin, dashboard, document, etc.); each is a chunk of its own (`src/domain/page-resolver.js`), named like the page. The build lists the files each page needs in `dist/page-files.json`, and the server preloads them (`modulepreload`)
- Context providers: `user-context.jsx`, `settings-context.js`, `container-context.js`
- Shared UI components for forms, media, navigation

**Plugins System** (`src/plugins/`)
- Extensible content plugin architecture
- Each plugin has (`.tsx` with typed content, see `plugin-types.ts`; only the specs are JavaScript):
  - `{name}-info.tsx` - Plugin metadata and registration
  - `{name}-display.tsx` - Component for displaying content to users
  - `{name}-editor.tsx` - Component for editing content
  - `{name}-icon.tsx` - Plugin icon component
  - `{name}.css` - Plain CSS (optional, only for what cannot be classes, see Styling), imported in `src/tailwind.css`
  - `{name}.yml` - Plugin-specific translations (optional)
- `plugin-registry.js` - Lists all plugins (`builtInPluginInfos`): educandu's (markdown, image, video, audio, abc-notation, ear-training, interactive-media, etc.) and the 11 OMA plugins
- The `plugins` list in `src/bootstrap/app-config.js` enables plugins and sets the order in which they are offered (`annotation` is not enabled; `OMA_DISABLED_PLUGINS` disables more); translations in a plugin folder are picked up by the translation build (`buildTranslations` in `dev-tools/tasks.js`); its CSS file and the files that use Tailwind classes must be named in `src/tailwind.css` (`@import`, `@source`)
- Plugin type names (for example `musikisum/educandu-plugin-charts`) are stored in documents: never change them. Class names are internal and can change: no content uses them (Markdown is rendered without HTML, embedded HTML runs in a sandboxed frame with only its own CSS)

**UI/API Layer**
- `src/ui/` - Client-side utilities (api-helper, mime-type-helper)
- `src/api-clients/` - Client-side API wrappers
- Server-side rendering support via `bootstrap/server-renderer.js`

### Data Flow

1. **Request Flow**: HTTP → Controller → Service → Store → Database/CDN
2. **DI Container** (`src/common/di.ts`): Custom singleton-only dependency injection
   - Retrieve instances via `container.get(MyService)`
   - Most classes auto-instantiated with dependencies injected into constructor
   - Dependencies declared via static `dependencies` property on class
   - Complex instances (Database, Cdn, etc.) manually instantiated in in `server-bootstrapper.js` (server-side) or `client-bootstrapper.js` (client-side) and registered via `container.registerInstance()`
   - Detects circular dependencies automatically
3. **Client Hydration**: Server renders initial HTML with data in `window.__*__` globals (user, settings, resources, licenses, etc.), then `client-bootstrapper.js` hydrates React app using `ReactDOMClient.hydrateRoot()`
4. **Migrations**: Database migrations in `migrations/` directory, managed by umzug
5. **Resources**: i18n translations in YAML files (`src/**/*.yml`), merged by the build into `dist/resources.json`, which the server reads at startup, and into one file for each language, which the browser loads and caches. The browser has only the current language: switch with `useChangeUiLanguage()` (`locale-context.jsx`), not with `i18n.changeLanguage`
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

- Test files: `*.spec.js` (new ones `*.spec.ts`) alongside source files
- Test framework: Vitest with coverage via `@vitest/coverage-v8`
- `vitest.global-setup.js` builds `dist/resources.json` before the specs run: specs that bootstrap the server container read the translations from it
- Spec files share their worker's loaded modules (`isolate: false`): a spec must undo what it changes in shared modules or globals (`sandbox.restore()` in `afterEach`)
- No timeout overrides for slow tests: make them fast. A heavy component tree is imported at the top of the spec, not inside a test
- Mocking: Sinon for stubs/spies, `node-mocks-http` for HTTP mocking
- Run specific tests: `pnpm exec vitest run path/to/file.spec.js`
- The specs run without Node's global `navigator` (`--no-experimental-global-navigator` in `vitest.config.js`), like the server: libraries such as plyr take it as the sign of a browser

### End-to-end tests (Playwright)

The suite in `e2e/` is the safety net for the modernization; read [e2e/README.md](e2e/README.md) before changing it.

- Run from the repo root with the pinned Node: `pnpm e2e [--spec path] [--grep title]`. It starts the Docker services and its own environment (ports 3100/10100, database `e2e-educandu-db`, bucket `e2e-educandu-cdn`). Other scripts: `e2e:ui` (Playwright UI mode), `e2e:debug` (Inspector), `e2e:serve`, `e2e:report`, and `e2e:gallery` / `e2e:gallery:update` (screenshot comparison with a local baseline taken from `oma-web`; run it after changes that can affect rendering), and `e2e:styles` / `e2e:styles:update` (computed styles of the same views at three widths, at rest, hovered and focused, against a local baseline taken on `main`; for changes that must not change the look).
- While iterating: `pnpm e2e:serve` in one terminal, `pnpm e2e --external …` in another.
- The e2e environment runs the production build: the compiled server with plain node.
- CI (`.github/workflows/verify.yml`) runs lint with type check, unit tests, build, the Docker image build (not pushed, not run) and `pnpm e2e` as parallel jobs on every push.
- The suite tests this repository (`E2E_TARGET=oma-app`, the default; see `e2e/harness/targets.js`). The `oma-web` target (the frozen checkout next to this repo) is only needed to take the screenshot baseline.
- Tests create their own data with the helpers in `e2e/support/`; the fixture is read-only. Selectors use roles, labels and text.
- A behavior change in the app that breaks a test needs a deliberate decision: fix the app, or change the test and say why in the commit.

### GitHub workflows

Workflows may only lint, test and build. Nothing is published or deployed from this repository until the cutover: no npm publish, Docker push, releases or deployments, also not when workflows come in with imported repositories (decision D-021). `pnpm verify:workflows` enforces this in CI for all workflows and local actions in `.github/`. The package is marked `private`.

### Build System

- Tasks: `dev-tools/tasks.js` (plain async functions), run by `dev-tools/run.js` from the `package.json` scripts; the helpers next to them (esbuild, Tailwind CSS, Docker containers, processes, migrations) were `@educandu/dev-tools`
- Client: esbuild bundles `src/main.js` into `dist/client/` (metafile in `dist/.meta.json`)
- Styles: Tailwind CSS compilation of `src/tailwind.css` into `tailwind-[hash].css` (`dev-tools/tailwind.js`): the theme, the utilities used by the files its `@source` rules name, and the plain CSS files it imports. Every page links it
- Translations: the YAML files merged into `dist/resources.json` (server), and `dist/client/translations-[language]-[hash].json` (browser)
- Server: `src/` compiled file by file into `dist/server/` (`.jsx`, `.ts` and `.tsx` become `.js`), run with plain node and `SERVER_NODE_ARGS` (`dev-tools/node-process.js`); in development tsx runs `src/index.js` directly. Files the server reads at runtime (client build, static files, favicon data, migrations) are resolved from the application root in `src/utils/app-paths.js`, so both work
- Docker image: the multi-stage `Dockerfile` builds the application inside the image and copies only runtime files into the final stage. Whatever the server reads at runtime outside `dist/` (`src/utils/app-paths.js`) must be copied there; check with `E2E_TARGET=oma-app-image pnpm e2e`
- Served at `/`: `dist/client/` and the static files of `src/static/` (which include the images in `src/static/images/`); `dist/server/` is not served

### Local Development Environment

Required services (Docker containers):
- **MongoDB** (port 27017) - Main database with replica set
- **MinIO** (port 9000) - S3-compatible CDN storage, UI at http://localhost:9000
- **Maildev** (ports 8025 SMTP, 8000 UI) - Email testing at http://localhost:8000
- **OMA app** (port 3000 or 400x for multiple instances)

### Key Technical Details

- **Node.js version**: 26 (`.node-version`). The server runs with `--no-experimental-global-navigator` (see `dev-tools/node-process.js`). The native addons `canvas`, `@napi-rs/canvas` and `gl`, which only optional dependencies wanted for running fabric, pdf.js and OpenSheetMusicDisplay in Node, are not installed (`overrides` in `pnpm-workspace.yaml`)
- **React**: ~19.3.1 (server-side and client-side rendering). Function components take their defaults as default parameters (`defaultProps` is ignored); optional callbacks default to `noop` (`src/utils/noop.ts`), other non-primitive defaults to a module constant, so that their identity stays the same between renders.
- **Database**: MongoDB with replica set required
- **Authentication**: Passport.js with local and SAML strategies
- **File uploads**: Multer with S3 storage
- **Styling**: Tailwind CSS with shadcn/ui, and a few plain CSS files; Ant Design was removed in Phase 5 (step 14), LESS in Phase 5b, most of the plain CSS in Phase 5c (D-058, D-074, D-078)
  - OMA's design values (colors, font, radius, control heights) are defined once, as `--oma-*` custom properties in `src/styles/theme.css`, with Tailwind theme names for colors and some spacings (`bg-primary`, `p-content`). `cn` knows only Tailwind's own names: it takes an unknown `text-<name>` for a color and drops the other color class, so font sizes have no names (`text-(length:--oma-font-size-sm)`), and spacings in classes that `cn` merges are written with the variable (`p-(--oma-control-spacing)`)
  - Parts of a component are styled with Tailwind classes where they are rendered. Don't add class names that only serve as hooks: the former SuitCSS names (`UsedStorage-progress`) are left mostly in the components that are not converted to TypeScript yet, and go when a component is worked on (unless plain CSS or a test needs them). A state is a condition in the JSX (`cn(…, isActive && '…')`), not a class set on the element
  - Don't style a component from outside (no `[&_[data-slot=…]]` classes) and avoid `!` classes: where a caller needs another look, the component gets a prop or a variant (`Card variant="tile"`, `MediaPlayer underPlayerContentClassName`)
  - Shared class strings in `src/components/utility-classes.ts` (they replaced the former `u-*` helper classes): `contentWidthClassName(width)` for a section's stored width (0–100 %, full width on phones), action buttons, page titles, dialogs (`modalClassName`, `modalBodyClassName`) and others; use them instead of repeating the classes
  - Plain CSS stays only for the theme, the font, the preflight scope, the element rules (`src/styles/`), rendered Markdown and other libraries' markup (plyr, abcjs), and for the page shown to old browsers (`browser-not-supported.css`), which may not support cascade layers. It is in a file next to the component (`{name}.css`), under one class of the component, and is imported unlayered in `src/tailwind.css`. The breakpoint variants `phone`, `not-phone`, `desktop`, `not-desktop`, `tablet`, `phone-portrait`, `phone-landscape` keep the former media queries; `hovered:` is `:hover` also on touch devices (Tailwind's `hover:` is not), `can-hover:` applies only where the device can hover
  - shadcn/ui: components in `src/components/ui/` (style `radix-nova`, Tabler icons, `components.json`), added with `pnpm ui:add`, then adapted to Ant Design's look, which the application keeps (D-060; each file says what was changed in a comment, and the colors, radii and font sizes come from `src/styles/theme.css`). They import each other relatively with the extension and merge classes with `cn` (package `cn`)
  - Icons: Tabler (`@tabler/icons-react`) and the application's own SVG icons (`src/components/icons/`), plain SVG elements without a wrapper. The Tabler icons in use are defined once in `src/components/icons/icons.tsx` under Tabler's names (`IconPlus`; 1em, stroke 2); add new ones there. Icons are hidden from assistive technology unless they have an `aria-label` (`getIconSvgProps` in `src/components/icons/icon.tsx`). An icon beside text has no name; an icon-only control gets an `aria-label` of its own, in English and not translated (D-078); an icon that stands alone (a status mark, a tooltip trigger, the only content of a clickable element that is not a button) gets a descriptive English `aria-label`
  - Tailwind's rules are all in cascade layers, so the unlayered plain CSS wins wherever both apply (the element rules in `src/styles/elements.css` therefore leave out elements with `data-slot`; the link rules sit in the layer `elements`, between the preflight and the classes, so that a component's classes decide how its links look); Tailwind's global preflight is left out, and `src/styles/ui-base.css` applies it only to elements inside shadcn/ui components (`data-slot`); it stops at the children of a part marked `data-slot-content` (a panel body, a dialog body, a card title), so the application's content inside a component keeps the browser's defaults. A file that uses Tailwind classes must be named by an `@source` rule in `src/tailwind.css`
- **i18n**: i18next with ICU format support (i18next-icu)
  - Translation YAML files co-located with components
  - Namespaced translation structure
- **Module system**: ES modules (type: "module")
- **TypeScript**: the code base moves from JavaScript to TypeScript step by step (`tsconfig.json`)
  - New files are TypeScript: `.ts`, or `.tsx` if they contain JSX. Existing `.js` and `.jsx` (files with JSX) are converted when their layer is worked on
  - `.ts` and `.tsx` files are checked with `strict`; JavaScript files are not checked (`// @ts-check` at the top opts one in), they only supply inferred types. Where those are too narrow or too loose for a TypeScript importer, convert the imported file first
  - Imports name the real file with its extension (`./di.ts`, `./icons.jsx`); converting a file means `git mv` and changing the imports of it
  - Types instead of `propTypes`, default parameters instead of `defaultProps`; `import type` for types; no enums, namespaces or parameter properties (`erasableSyntaxOnly`), so plain Node can run `.ts` files in `dev-tools/` and `migrations/`. `any` is a lint error
  - A package without its own types needs its `@types/…` package (dev dependency) once a TypeScript file imports it
- **Lint and format**: Biome (`biome.json`), the replacement of an ESLint config with `eslint:all` and `react/all` (Phase 3). Single quotes, semicolons, 2 spaces, no trailing commas, line width 120. A rule is suppressed for the next line with `// biome-ignore lint/<group>/<rule>: <reason>` (in JSX children `{/* … */}`); the reason is required. `.git-blame-ignore-revs` lists the one-time reformat commit
- **Package manager**: pnpm (through corepack, pinned in `package.json`), strict layout: code can only import packages declared in `package.json`. Version overrides and the dependencies allowed to run build scripts (`allowBuilds`) are in `pnpm-workspace.yaml`
