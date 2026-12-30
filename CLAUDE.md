# CLAUDE.md

`oma-app` is the application behind [openmusic.academy](https://openmusic.academy), the Open Music Academy (OMA), a learning platform for music with open educational resources: an Express server, a React client rendered on the server first, MongoDB, S3 storage. The [README](README.md) has the folder layout, the prerequisites and all commands.

## Read before you change something

| Topic | File |
| --- | --- |
| Layers, dependency injection, requests, rendering, documents and revisions, database, jobs | [docs/architecture.md](docs/architecture.md) |
| Content plugins | [docs/plugins.md](docs/plugins.md), and the `CLAUDE.md` or `README.md` in the plugin's folder |
| Login, permissions, uploads, validation: checklist for changes | [docs/security.md](docs/security.md) |
| Build, TypeScript, lint, packages | [docs/development.md](docs/development.md) |
| Tailwind CSS, shadcn/ui, icons, plain CSS | [docs/styling.md](docs/styling.md) |
| Unit tests, and which e2e specs belong to which code | [docs/testing.md](docs/testing.md) |
| Writing and running e2e tests | [e2e/README.md](e2e/README.md) |
| Environment variables and fixed values | [docs/configuration.md](docs/configuration.md) |

[docs/recipes/](docs/recipes/README.md) has steps for common tasks: a plugin, a page, an API endpoint, a migration, a setting, a translation, an e2e test.

## Commands

Use the Node version of `.node-version`. Node ships no corepack, so pnpm runs as `npx corepack@0.37.0 pnpm <script>`.

- `pnpm check src/services` – lint, type check and the unit tests of a folder (3 seconds); without a path all unit tests (20 seconds)
- `pnpm lint:fix` – repair formatting and lint problems
- `pnpm exec vitest run <file> -t "<title>"` – one unit test; specs with a database need `pnpm mongo:test:up` once
- `pnpm e2e --spec <path>` – some e2e tests
- `pnpm verify` – what CI runs, without the Docker image and the e2e tests
- `pnpm dev` – the application on port 3000, with its containers

After a change: `pnpm check`, and the e2e specs that [docs/testing.md](docs/testing.md) names for the code.

## Where things are

A request goes controller (`src/server/`) → service (`src/services/`) → store (`src/stores/`) → MongoDB or S3. Schemas and permissions are in `src/domain/`, pages in `src/components/pages/`, plugins in `src/plugins/<name>/`, the browser's API calls in `src/api-clients/`, start-up and configuration in `src/bootstrap/`, migrations in `migrations/`. Translations (`*.yml`) and specs (`*.spec.ts`) are next to the code they belong to.

## Rules

**Code**
- New files are TypeScript. Types of data are inferred from the Zod schemas; write a type by hand only for what has no schema. No `any`.
- Imports name the real file with its extension.
- Classes get their dependencies through the constructor and a static `dependencies` property (`src/common/di.ts`).
- Request data is validated with a Zod schema (`z.strictObject`; `z.string().min(1)` unless an empty string makes sense), and every route that needs a login or a permission has its middleware.
- Texts for users come from the translation files, in English and German. Switch the language with `useChangeUiLanguage()`, not with `i18n.changeLanguage`: the browser has only the current language.
- A file that uses Tailwind classes must be named by an `@source` rule in `src/tailwind.css`.

**Never change**
- Plugin type names such as `musikisum/educandu-plugin-charts`: they are stored in documents.
- Migrations that have already run: write a new one.
- `src/vendor/`: third-party code; mark any change that cannot be avoided.

**Careful**
- Media players (plyr, the multitrack players and the libraries behind them) break easily. `plyr` is pinned to its version on purpose. After any change near them run `pnpm e2e --spec media/playback`.
- A changed behavior that breaks an e2e test needs a decision: correct the application, or change the test and say why in the commit.
- `tools/` works on real databases and storage: never run it against staging or production without being asked.
- Nothing is published or deployed from this repository: workflows only lint, test and build (`pnpm verify:workflows` checks this).

**Documentation**
- Documentation, comments and commit messages are in English.
- When a change makes a statement in the docs wrong, correct it in the same commit.
- The repository is public: security problems never go into docs, comments or commit messages.
