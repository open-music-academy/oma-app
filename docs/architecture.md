# Architecture

How the application works beyond what single files show. The short overview and the rules are in [CLAUDE.md](../CLAUDE.md), the plugin contract in [plugins.md](plugins.md), authentication and permissions in [security.md](security.md).

If a change makes a statement here wrong, correct it in the same commit.

## Layers

| Layer | Folder | Task |
| --- | --- | --- |
| Bootstrap | `src/bootstrap/` | Configuration, the dependency injection containers of server and client |
| Server | `src/server/` | Express application, one controller for each area, page rendering |
| Services | `src/services/` | Business logic, transactions, locks, background jobs |
| Stores | `src/stores/` | MongoDB collections and the CDN (S3); each store validates what it saves |
| Domain | `src/domain/` | Constants, permissions, Zod schemas, middleware, page names |
| Client | `src/components/`, `src/api-clients/`, `src/ui/` | React components, API calls, browser helpers |
| Plugins | `src/plugins/` | The section types of documents, used by server and client |

A request passes from the controller to services to stores. Services and `src/utils/` hold the rules, controllers only translate between HTTP and services. `ClientDataMappingService` turns database records into what the client may see (no internal fields, dates as ISO strings, user IDs replaced by user objects); controllers send records only through it.

## Dependency injection

`src/common/di.ts` is a small container of singletons.

- A class names its dependencies in `static dependencies = [...]` and receives the instances in its constructor, in the same order. The container creates an instance when it is first needed; classes need no registration.
- Instances that need asynchronous or special setup (`ServerConfig`, `Database`, `Cdn`, `ResourceManager`, `PluginRegistry` and others) are created in `src/bootstrap/server-bootstrapper.js` or `client-bootstrapper.js` and registered with `container.registerInstance()`.
- Circular dependencies throw an error that names the circle.
- On shutdown, objects with a `[getDisposalInfo]()` method are disposed in groups: server, domain (the job scheduler), storage.
- React components get instances with `useService(SomeClass)` from `src/components/container-context.js`.

## Start of the server

`src/index.js`:

1. Create the container: read the configuration, connect to MongoDB and S3, load translations and plugins, load all page components and plugin components, so that rendering needs no asynchronous import.
2. Listen, in maintenance mode: requests get status 503, `/healthcheck` answers with `mode: "maintenance"`.
3. Run the maintenance under a lock, so that only one of several instances does it at a time: migrations, collections and indexes, CDN folders. `OMA_SKIP_MAINTENANCE` skips this step.
4. Create the initial user if one is configured, start the job scheduler, leave maintenance mode.

## Requests

`src/server/educandu-server.js` registers, in this order: healthcheck, permanent redirects, user agent, cookies, maintenance mode, session, the controllers' middleware, the APIs, basic auth, the pages, the error handlers.

A controller is a class with any of these methods, each called with the router; the order of the controllers is the list in `src/server/controller-factory.js`:

| Method | For |
| --- | --- |
| `registerMiddleware`, `registerAfterMiddleware` | Middleware for all requests (static files, language, settings, authentication) |
| `registerBeforeApi`, `registerApi`, `registerAfterApi` | API routes, `/api/v1/…` |
| `registerBeforePages`, `registerPages`, `registerAfterPages` | Page routes |
| `registerBeforeErrorHandler`, `registerErrorHandler` | Error handling (`ErrorController`) |

Middleware for a single route comes before the handler: `needsPermission(…)` or `needsAuthentication()`, a body parser, `validateParams` / `validateQuery` / `validateBody`. Handlers throw `http-errors` (`NotFound`, `Forbidden`, …), also asynchronously.

**Errors:** `ErrorController` answers with JSON if the request accepts JSON but not HTML, otherwise with the error page. A `ValidationError` from the request validation becomes status 400. A page that needs a login redirects to `/login`. API requests should always send `Accept: application/json` (the `HttpClient` does).

### Routes

The URLs of pages are built with `src/utils/routes.js`, never by hand.

| Controller | Pages | API below `/api/v1` |
| --- | --- | --- |
| `index` | `/` | |
| `document` | `/docs/:documentId/:slug` | `/docs` |
| `revision`, `comparison` | `/revs/:id`, `/comparison/:documentId` | |
| `document-category` | `/document-categories/:id/:slug` | `/document-categories` |
| `document-comment`, `document-rating` | | `/document-comments`, `/document-ratings` |
| `document-input` | `/doc-inputs/:id` | `/doc-inputs` |
| `room` | `/rooms/:roomId/:slug`, `/room-membership-confirmation/:token` | `/rooms`, `/room-media`, `/room-media-overview`, `/room-invitations` |
| `media-library`, `media-trash` | `/media-library/:id` | `/media-library`, `/media-trash` |
| `search` | `/search` | `/search` |
| `user` | `/login`, `/logout`, `/register`, `/reset-password`, `/connect-external-account`, `/user-profile/:userId`, `/saml-auth/…` | `/users` |
| `dashboard`, `recent-contributions` | `/dashboard`, `/recent-contributions` | `/recent-contributions` |
| `notification` | | `/notifications` |
| `content-management`, `statistics` | `/content-management`, `/statistics` | `/statistics` |
| `admin`, `batch`, `settings`, `storage-plan` | `/admin`, `/batches/:batchId` | `/admin`, `/batches`, `/latest-batches`, `/batch-request`, `/settings`, `/storage-plans` |
| `amb`, `pdfjs-api` | | `/amb/metadata`, `/pdfjs-dist` |
| `user-agent`, `tests` | `/browser-not-supported`, `/tests` (development only) | |

## Pages: server rendering and hydration

A page component gets everything it shows at first as `initialState` from its controller:

1. The controller calls `pageRenderer.sendPage(req, res, PAGE_NAME.x, initialState)`.
2. `PageRenderer` (`src/server/page-renderer.jsx`) renders the page inside `Root` to HTML and writes the data into `window.__*__` globals, escaped with `htmlescape`: user, settings, language, licenses, client configuration, `initialState` and others.
3. The browser runs `hydrateApp()` (`src/bootstrap/client-bootstrapper.js`): it builds the client container from the globals, loads the page's chunk and the translations, runs the page's preloader and hydrates.

- **Every page is a chunk of its own.** `src/domain/page-resolver.js` maps page names to dynamic imports, and the component file is named like the page. The build writes the files that each page and each plugin's display need to `dist/page-files.json`, and the server adds preload links for them, so loading on demand causes no chain of requests.
- **`clientPreloader`:** a class that a page component names as a static property. Its `preload({ initialState, request })` loads what the first render needs, before hydration. The document, revision, comparison and document input pages load the displays of the plugins they show this way. Without it, the first client render would differ from the server's HTML.
- Server and first client render must produce the same markup: no dates in the local time zone, random values or `window` checks that change the output.
- The global for the initial state is spelled `window.__initalState__`, in several places. Use it as it is.
- `req.settings` holds the settings that every page contains, reduced by `getPageSettings` (`src/domain/page-settings.ts`). Large settings stay out of it and are loaded by API.

## Documents, revisions and sections

- A **document** consists of sections. Each section has a `key`, a `type` (the plugin's type name) and a `content` that only the plugin understands.
- Every change creates a **document revision**, the complete state at that time. The document record is always rebuilt from its revisions (`DocumentService._buildDocumentFromRevisions`): never change one without the other.
- Sections have revisions, too: an unchanged section keeps its `revision` ID from one document revision to the next (`src/services/section-helper.js`).
- A document belongs to a room (`roomId`, `roomContext`) or is public (`publicContext`), never both.
- `cdnResources` lists the media files of the content, collected with the plugins' `getCdnResources`. The usage overview of the media library relies on it.
- Media URLs are stored in the portable form `cdn://media-library/…`, `cdn://room-media/<roomId>/…` and turned into real URLs when shown (`src/utils/source-utils.ts`).
- **Document inputs** are what room members hand in for a document: data by section key for plugins with `allowsInput`, plus files.

## Database

- `src/stores/database.js` connects and creates the collections and indexes of `src/stores/collection-specs/`. MongoDB runs as a replica set, because the services use transactions.
- One store for each collection. Methods take `{ session }` as the last argument; saving validates the record with the schema `…DbSchema` of `src/domain/schemas/`.
- `TransactionRunner.run(async session => …)` runs a transaction. Pass `session` to every store call inside.
- `LockStore` provides locks for a document, room, user and so on. Services take a lock before the transaction and release it in `finally`. A second attempt fails with a duplicate key error, and locks expire on their own.
- **Migrations** in `migrations/` run at every start (umzug, names of finished ones in the collection `migrations`). They are plain classes with `up()` and `down()` that use the database driver directly. Collections and indexes from the specs are created after the migrations.

## Events and background jobs

Services record **events** (new document revision, comment, room message, document input) in the transaction of the change. A job turns each event into notifications for the users it concerns.

`src/services/scheduling/job-scheduler.js` lists the jobs. They live in `src/services/scheduling/jobs/` and are created by the container; `OMA_DISABLE_SCHEDULING` turns them all off.

| Kind | Behavior | Jobs |
| --- | --- | --- |
| `alwaysRunning` | Runs again after `busyPollIntervalInMs` when `process()` returned a truthy value (more work), else after `idlePollIntervalInMs` | `process-events`, `process-batches` |
| `intervalBased` | Fixed interval (toad-scheduler) | `load-saml-metadata` (every 60 minutes and at the start) |
| `cron` | Cron expression | `send-notification-emails` (daily at 20:00), `cleanup-media-trash` (daily at 4:00) |

`preventOverrun` (interval and cron jobs) keeps a run from starting while the previous one is still going. Several server instances run the jobs at the same time: a job must take a lock for each item it processes.

**Batches** are maintenance runs that an administrator starts, for example validating all documents. A batch consists of tasks; `process-batches` hands each to a task processor in `src/services/scheduling/batch-task-processors/`.

## Translations

- YAML files next to the components, with the namespace as the top key: `src/**/*.yml`; shared texts in `src/resources/common.yml`. Every key has `en` and `de`. Texts use the ICU format: `{name}` with single braces.
- The build merges them into `dist/resources.json` for the server and one file for each language for the browser. The browser loads only the current language: switch with `useChangeUiLanguage()` (`src/components/locale-context.jsx`), never with `i18n.changeLanguage`.

## Configuration

`src/bootstrap/environment-config.js` reads the `OMA_*` environment variables, `src/bootstrap/app-config.js` holds the fixed values (application name, plugins, AMB metadata, SAML identity providers). `ServerConfig` combines and validates both. The part the browser needs is `ClientConfig` (`exportClientConfigValues`): everything in it is public. All options: [configuration.md](configuration.md).

## Files read at runtime

`src/utils/app-paths.js` resolves the files the server reads at runtime (client build, static files, favicon data, migrations) from the application's root, so the sources (development, tsx) and the compiled server (`dist/server/`) both find them. A new one must also be copied in the `Dockerfile`; `E2E_TARGET=oma-app-image pnpm e2e` checks that.
