# End-to-end tests

This Playwright suite is the safety net for the OMA modernization. It drives the app as a black box
in Chromium. That means real browser, real server, MongoDB, MinIO and Maildev, and no mocks.
Today it tests the frozen `oma-web` (production code). After the consolidation (Phase 2) it tests
`oma-app`, and it must pass there just as it does against `oma-web`.

## Running

Requirements: the Docker services from `gulp up` (MongoDB, MinIO, Maildev) and the `oma-web`
checkout next to `oma-app` with its dependencies installed. Run everything from the `oma-app` root
with the pinned Node version:

```bash
fnm exec --using=.node-version yarn e2e                 # whole suite, starts and stops the environment
fnm exec --using=.node-version yarn e2e tests/rooms     # one folder or file
fnm exec --using=.node-version yarn e2e -g "homework"   # by test title
fnm exec --using=.node-version yarn e2e:report          # HTML report of the last run
```

While writing tests, keep the environment running in a second terminal and reuse it:

```bash
fnm exec --using=.node-version yarn e2e:serve                         # terminal 1, Ctrl+C to stop
E2E_EXTERNAL_SERVER=1 fnm exec --using=.node-version yarn e2e tests/…  # terminal 2
```

| Variable | Effect |
| --- | --- |
| `E2E_EXTERNAL_SERVER=1` | Use the environment started by `yarn e2e:serve` instead of starting one. Only clears the login rate limit before the run. |
| `E2E_WORKERS=<n>` | Number of parallel workers (default 4). |
| `E2E_TARGET=<name>` | Application under test (`oma-web` today; `oma-app` is added in Phase 2), see `harness/targets.js`. |
| `E2E_GALLERY=1` | Run the screenshot gallery instead of the tests (`yarn e2e:gallery` sets it). |

Everything the suite produces goes to `e2e/.state/` (git-ignored): the fixture summary, login
states, test results with traces and screenshots of failures, the HTML report and the gallery.

## What a run does

1. **Build** (`harness/targets.js`). Creates a production build of `oma-web` (JS and CSS only),
   unless a build made by the suite is already there.
2. **Reset** (`harness/reset.js`). Empties the database `e2e-educandu-db` and the bucket
   `e2e-educandu-cdn`. The developer's own database and bucket are never touched.
3. **Start** (`harness/environment.js`). Runs the app on port 3100 and the rooms CDN proxy
   (`@educandu/rooms-auth-lambda` dev server) on port 10100, with test settings from
   `harness/config.js`. Both ports must be free.
4. **Seed** (`fixture/seed.js`). Loads the fixture through the app's own API and saves a summary
   (IDs, slugs, URLs) to `.state/fixture.json` plus a login state per user to `.state/auth/`.
5. **Test.** Tests read the summary with `getFixture()` and log in with
   `test.use({ storageState: authStateOf('<user>') })`.

## Fixture

Synthetic data in git (decision D-017). Nothing comes from production, and no test depends on
external websites.

- `fixture/users.js`: one user per role (`user`, `accredited-author`, `editor`, `maintainer`, `admin`),
  a room owner, two room members and an outsider.
- `fixture/documents.js`: public documents with different metadata (German, protected, allowed
  editors, verified, under review, archived).
- `fixture/plugins/`: one public document per enabled plugin (39), built from each plugin's
  default content with synthetic text and fixture media.
- `fixture/rooms.js`: a private and a collaborative room with published, draft and homework
  documents.
- `fixture/media/`: small generated test files (`generate.js`) for the media library and rooms.

The hand-written documents and all media carry the tag `e2e-fixture`, so searches can find exactly them.

## Writing tests

- **Own data.** Tests that change data create it themselves. Helpers in `support/`:
  `createUser`, `apiClientFor`, `signIn`, `createPublicDocument`, `createRoom`,
  `uploadMediaLibraryItem`. Fixture data is only read.
- **Global settings.** Tests that change them run serially and restore them
  (see `tests/admin/admin.spec.js`).
- **Selectors.** Use roles, labels and visible text. Ant Design does not link form labels to
  inputs; use `formItem(container, /^Label$/)`. Icon-only buttons are found by their tooltip
  (`clickSectionAction`, `clickDocumentAction`). A few plugin-internal class names are used where
  nothing else exists (`section.SectionDisplay`, upload dropzones).
- **Hydration.** `page.goto` and `page.reload` wait until React has hydrated; clicks before that
  are lost. Pages opened from a new `browser.newContext()` don't get this automatically; see
  `newPageAs` in `tests/rooms/homework.spec.js`.
- **New contexts.** `browser.newContext()` inherits the test's `storageState`. Pass
  `{ storageState: { cookies: [], origins: [] } }` for an anonymous visitor.
- **Errors.** Every test fails on uncaught page errors, console errors and 5xx responses. A test
  can accept specific messages with `test.use({ allowedErrors: [...] })`. Pass one RegExp or several
  strings: Playwright reads a two-element array whose second entry is an object as a fixture tuple.
  Shared allowlists live in `support/known-errors.js`, each with a reason.
- **Background jobs.** Events become notifications through a job; wait for the `events`
  collection instead of sleeping (see `tests/notifications/notifications.spec.js`).
- **Known bugs.** A test that hits a known app bug is marked `test.fail()` with a comment and listed
  below. When the bug is fixed, Playwright reports "expected to fail, but passed"; then remove
  `test.fail()`.

## Coverage

| Folder | What is covered |
| --- | --- |
| `tests/smoke` | Every page type as anonymous visitor, user and admin; pages a role may not see are denied. |
| `tests/auth` | Login, logout, redirect after login, registration with email code, password reset, profile, notification settings, role change by an admin. |
| `tests/documents` | Creating and editing sections, metadata, revisions (history, comparison, restore), archiving, duplicating, comments, ratings, favorites. |
| `tests/categories` | Creating, editing, deleting categories, assigning documents, permissions. |
| `tests/media` | Media library upload (single, multiple, licenses), editing, filters, usage, trash, picking media in the editor. |
| `tests/search` | Search by tags, filters by type and tag, sorting, media search. |
| `tests/rooms` | Rooms, invitations, members, room media through the CDN proxy, drafts, collaborative editing, message board, homework submissions with all input plugins, comments on submissions, closed homework. |
| `tests/plugins` | All 39 plugins: rendering for anonymous visitors, then one edit in the section editor that is saved and shown. |
| `tests/admin` | Announcement, recommended tags, footer links, document validation batch, statistics. |
| `tests/notifications` | Notifications for edits of favorite documents. |
| `tests/i18n` | Switching the interface to German and back. |

Not covered: SAML login, the AMB endpoint, sending of notification emails (cron job).

## Screenshot gallery

`yarn e2e:gallery` (with a running environment: `E2E_EXTERNAL_SERVER=1`) saves full-page
screenshots of every page type, and of every plugin as display and editor, to `e2e/.state/gallery/`.
They are a reference for the UI migration and are not compared automatically.

## Findings

### App bugs found by the suite

| Area | Bug | Test |
| --- | --- | --- |
| Document categories | Creating a category with a name that is already in use answers HTTP 500 (`TypeError: Cannot read properties of null (reading 'createdBy')` in `ClientDataMappingService._getUserMapForDocumentCategories`). The dialog never shows "The category name is already used". | `tests/categories/categories.spec.js` › category names must be unique (`test.fail()`) |
| Charts plugin | Server and browser render different markup, so React reports hydration errors #418 and #423 on every page with a charts section in voting mode. The page still works after React re-renders it. | Accepted with `CHARTS_HYDRATION_ERRORS` in `tests/rooms/homework.spec.js` |

### Behavior worth knowing

- **Search matches tags only.** Words from titles or descriptions find nothing.
- **Login rate limit.** 60 logins per hour and IP. Every test logs in from 127.0.0.1, so the
  harness clears the counter (`requestLimitRecords`) before each API login.
- **Sessions are bound to the client IP.** Node and Chromium must both use IPv4 for `localhost`.
- **API errors are HTML without `Accept: application/json`.** A 403 then turns into a 500 page.
  The suite's API client always sends the header.
- **Media references in documents are portable URLs** (`cdn://media-library/…`,
  `cdn://room-media/<roomId>/…`). Full HTTP URLs work for display, but the "used in documents"
  overview does not find them.
