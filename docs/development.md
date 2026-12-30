# Development

The commands are listed in the [README](../README.md#commands), the tests in [testing.md](testing.md).

## Build

The tasks are plain async functions in `dev-tools/tasks.ts`; `dev-tools/run.ts` runs them for the `package.json` scripts. `pnpm build` writes to `dist/`:

| Part | From | To |
| --- | --- | --- |
| Client | `src/main.ts`, bundled by esbuild; each page is a chunk of its own | `dist/client/`; the files each page needs are listed in `dist/page-files.json`, esbuild's report is in `dist/.meta.json` |
| Styles | `src/tailwind.css` | `dist/client/tailwind-[hash].css` |
| Translations | `src/**/*.yml` | `dist/resources.json` for the server, `dist/client/translations-[language]-[hash].json` for the browser |
| Server | `src/`, compiled file by file; `.jsx`, `.ts` and `.tsx` become `.js` | `dist/server/`, run with plain Node |

In development, tsx runs `src/index.ts` directly. `dist/client/` and `src/static/` are served at `/`; `dist/server/` is not served.

Files that the server reads at runtime are resolved in `src/utils/app-paths.ts`, so that they are found from the sources and from `dist/`. A new one outside `dist/` must also be copied in the `Dockerfile`; check it with `E2E_TARGET=oma-app-image pnpm e2e`.

## TypeScript

The application is TypeScript (`tsconfig.json`), migrations included. JavaScript stays only in `src/vendor/`: `xml2abc.cjs` (third-party) and `fake-jquery.cjs`, which it loads with `require`. Still to be converted: most specs of the unit tests and their helpers.

- **New files are TypeScript:** `.ts`, or `.tsx` with JSX. Existing `.js` and `.jsx` files are converted when they are worked on, with `git mv`.
- **Types of data come from the Zod schemas** (`z.infer`); what the server sends to the client is in `src/ui/client-types.ts`. Write a type by hand only for what has no schema.
- **What is checked:** `.ts` and `.tsx` with `strict`. JavaScript files only supply inferred types (`// @ts-check` opts one in). Where those don't fit a TypeScript importer, convert the imported file first.
- **Imports name the real file with its extension:** `./di.ts`, `./alert.tsx`.
- **Not used:** `any`, enums, namespaces, parameter properties. Plain Node can therefore run the `.ts` files in `dev-tools/`, `tools/` and `migrations/`.
- **React:** types instead of `propTypes`, default parameters instead of `defaultProps`. Optional callbacks default to `noop` (`src/utils/noop.ts`), other non-primitive defaults to a module constant, so that their identity stays the same between renders.
- A package without its own types needs its `@types/…` package as a dev dependency.

## Lint and format

Biome (`biome.json`): single quotes, semicolons, 2 spaces, no trailing commas, line width 120. `pnpm lint:fix` repairs what it can. A rule is suppressed for the next line with a reason: `// biome-ignore lint/<group>/<rule>: <reason>`, in JSX children `{/* … */}`.

`.git-blame-ignore-revs` lists the commit that reformatted everything; `git config blame.ignoreRevsFile .git-blame-ignore-revs` makes `git blame` skip it.

## Packages and Node

- **pnpm** has a strict layout: code can only import packages declared in `package.json`. Version overrides and the packages allowed to run build scripts (`allowBuilds`) are in `pnpm-workspace.yaml`.
- **Native packages left out:** `canvas`, `@napi-rs/canvas` and `gl` are wanted only by optional dependencies for running fabric, pdf.js and OpenSheetMusicDisplay in Node. `overrides` keeps them from being installed.
- **`navigator`:** the server runs with `--no-experimental-global-navigator` (`dev-tools/node-process.ts`), because libraries take the global as the sign of a browser.
- **`src/vendor/`** holds third-party code under its own license (and `fake-jquery.cjs`, which belongs to it). Keep it unchanged, or mark the change in the code; see [src/vendor/README.md](../src/vendor/README.md).
