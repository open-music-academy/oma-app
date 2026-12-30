# Testing

| Command | Runs | Time |
| --- | --- | --- |
| `pnpm check <paths…>` | Lint, type check, and the unit tests in these files or folders | 3 s |
| `pnpm check` | The same with all unit tests | 20 s |
| `pnpm verify` | Workflow check, lint, type check, unit tests with coverage, build | 25 s |
| `pnpm e2e --spec <path>` | Some e2e tests against a fresh build | from 25 s |
| `pnpm e2e` | All e2e tests | 5 to 7 min |
| `pnpm e2e:gallery`, `pnpm e2e:styles` | Screenshots or computed styles compared with a local baseline | 3 and 8 min |

While working: `pnpm check` with the folder you work in. Before a commit: `pnpm check` and the e2e specs from the table below. Before a merge: `pnpm verify` and the whole e2e suite; CI runs both on every push.

## Unit tests

Vitest, in `*.spec.ts` next to the file they test. Mocks come from Sinon, HTTP mocks from `node-mocks-http`.

- **One test:** `pnpm exec vitest run src/services/room-service.spec.ts -t "part of the title"`; `pnpm exec vitest watch <path>` repeats it on changes. `pnpm test:watch` watches everything.
- **Database:** specs that need it use `setupTestEnvironment` from `src/test-helper.ts`. The container `mongo-test` (port 27018, data in memory) is started by `pnpm check` and `pnpm test`, otherwise with `pnpm mongo:test:up`.
- **Types of test data** (`src/test-types.ts`): `partial({ … })` for an object that has only some of its properties, `Stubbed<RoomService>` for a service with Sinon stubs, `TestRequest` for a request that fits every handler. An argument that is wrong on purpose is cast with `as never`.
- **Shared modules:** a worker keeps loaded modules from one spec file to the next (`isolate: false`). A spec undoes what it changes in shared modules or globals: `sandbox.restore()` in `afterEach`.
- **No longer timeouts for slow tests:** make them fast. Import a heavy component tree at the top of the spec, not inside a test.
- `vitest.global-setup.ts` builds `dist/resources.json` before the specs run, because the server container reads the translations from it.
- The specs run without Node's global `navigator`, like the server (`--no-experimental-global-navigator`): libraries such as plyr take it as the sign of a browser.

## e2e tests: which specs for which change

Playwright against the production build, see [e2e/README.md](../e2e/README.md) for running and writing them. Paths are below `e2e/tests/` and go to `--spec`, which can be repeated: `pnpm e2e --spec rooms --spec documents`.

| Changed | Specs |
| --- | --- |
| `src/plugins/<name>/` | `plugins`, with `--grep <name>`; with input from readers also `rooms/homework` |
| Players: `src/components/media-player/`, `src/utils/multitrack-audio-player/`, plugins with sound or video, plyr | `media/playback`, always |
| Document page, sections, `document-service`, revisions | `documents`, `plugins` |
| Comments, ratings, favorites | `documents/community` |
| Rooms, document inputs, room media | `rooms` |
| Media library, uploads, resource selector | `media/media-library`, `components/upload`, `documents/editing` |
| Login, registration, sessions, user settings | `auth`, `smoke` |
| Permissions, middleware, `src/server/` in general | `smoke`, `auth`, and the area of the controller |
| Events, notifications, jobs | `notifications`, `admin` (batches) |
| Administration, settings | `admin` |
| Categories, search | `categories`, `search` |
| Shared components (`src/components/*.tsx`, `src/components/ui/`) | `components/<type>`, and an area that uses the component; `pnpm e2e:gallery` if the look can change |
| Page template, header, footer, homepage | `site`, `smoke` |
| Translations, language | `i18n` |
| Page loading: `page-resolver`, `page-renderer`, `client-bootstrapper`, the build | `smoke`, `i18n`, `site` |
| Styles: `src/tailwind.css`, `src/styles/` | `pnpm e2e:gallery`; `pnpm e2e:styles` if the look must not change |
| `Dockerfile`, production dependencies, files read at runtime | the whole suite with `E2E_TARGET=oma-app-image` |

A change in behavior that breaks a test needs a decision: correct the application, or change the test and say why in the commit.
