# End-to-end tests

This Playwright suite is the safety net for the OMA modernization. It drives the app as a black box
in Chromium. That means real browser, real server, MongoDB, MinIO and Maildev, and no mocks.
It was written against the frozen `oma-web` (production code). Since Phase 2 it tests `oma-app`
itself, and it must pass there just as it does against `oma-web`.

## Running

Requirements: Docker. Only the screenshot baseline needs the `oma-web` checkout next to
`oma-app` with its dependencies installed (see below). The scripts start the Docker services (MongoDB, MinIO, Maildev) themselves, like
`pnpm services:up`. Run them from the `oma-app` root with the pinned Node version (`.node-version`):

| Script | What it does |
| --- | --- |
| `pnpm e2e` | Runs the suite headless, with a list in the terminal and an HTML report. This is also the CI command; with `CI=1`, failed tests are retried once and `test.only` fails the run. |
| `pnpm e2e:ui` | Opens Playwright's UI mode: test tree, single runs, watch mode, and a snapshot of the page for every step of a test. The environment stays up while the window is open. |
| `pnpm e2e:debug` | Runs tests in a visible browser with the Playwright Inspector, one worker, paused before every action. Use it with `--grep` or `--spec`. |
| `pnpm e2e:serve` | Starts the test environment and keeps it running until Ctrl+C. |
| `pnpm e2e:gallery` | Compares screenshots of all pages and plugins with the baseline (see below). |
| `pnpm e2e:gallery:update` | Takes the screenshots as the new baseline. |
| `pnpm e2e:styles` | Compares the computed styles of the gallery's views with the baseline (see below). |
| `pnpm e2e:styles:update` | Reads the computed styles as the new baseline. |
| `pnpm e2e:report` | Opens the HTML report of the last run, with traces of failed tests. |

Arguments for all scripts except `e2eServe` and `e2eReport`:

| Argument | Effect |
| --- | --- |
| `--spec <path>` | Only test files whose path matches, e.g. `--spec rooms` or `--spec tests/auth/login`. Can be repeated. |
| `--grep <text>` | Only tests whose title matches, e.g. `--grep "closed homework"`. |
| `--workers <n>` | Number of parallel workers (default 4). |
| `--external` | Use the environment from `pnpm e2e:serve` instead of starting one; saves the startup time of every run. Only clears the login rate limit before the run. |

While writing tests, keep the environment running in a second terminal and reuse it:

```bash
pnpm e2e:serve                               # terminal 1, Ctrl+C to stop
pnpm e2e --external --spec rooms            # terminal 2
pnpm e2e:debug --external --grep "homework"  # terminal 2
```

Tests that change data are not repeatable against the same environment; restart it to reset.

Environment variables (the scripts set them from the arguments; Playwright reads them directly):

| Variable | Effect |
| --- | --- |
| `E2E_EXTERNAL_SERVER=1` | Set by `--external`. |
| `E2E_WORKERS=<n>` | Default number of workers if `--workers` is not given. |
| `E2E_TARGET=<name>` | Application under test: `oma-app` (default, this repository), `oma-app-image` (its Docker image, built from the `Dockerfile` on every run) or `oma-web` (the frozen checkout next to it, for the screenshot baseline), see `harness/targets.js`. |
| `E2E_GALLERY=1` | Run the screenshot gallery instead of the tests (set by `pnpm e2e:gallery`). |
| `E2E_STYLES=1` | Run the style comparison instead of the tests (set by `pnpm e2e:styles`); with `E2E_STYLES_UPDATE=1` it writes the baseline. |

Everything the suite produces goes to `e2e/.state/` (git-ignored): the fixture summary, login
states, test results with traces and screenshots of failures, and the HTML report. The screenshot
baselines are kept separately in `e2e/.baseline/` (git-ignored).

## CI

The `Verify` workflow ([.github/workflows/verify.yml](../.github/workflows/verify.yml)) runs on
every push to any branch, with parallel jobs: lint, unit tests, build, Docker image and e2e. The e2e job
installs Chromium and tests `oma-app`; `pnpm e2e` starts MongoDB, MinIO and Maildev itself
(`MongoContainer` in `dev-tools/` gives MongoDB a higher open-files limit); the shared steps are in `.github/actions/`. The HTML report of every run is attached to the workflow run as the
`e2e-report` artifact (kept 14 days). The screenshot comparison does not run in CI, because its
baseline is local (D-020).

Until the target switch in Phase 2 (step 1), the e2e job tested the frozen `oma-web`; since then
it tests this repository's own code.

## What a run does

1. **Build** (`harness/targets.js`). Creates a production build of `oma-app` (the tasks `clean` and `build`
   of `dev-tools/tasks.js`) on every run and runs the compiled server (`dist/server/index.js`) with plain node. For the `oma-web` target, it builds JS and CSS only, unless a build made by the
   suite is already there.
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
  `e2e-playback.webm` (8 seconds, test picture and tone) is for the playback tests and was made with ffmpeg:

  ```bash
  ffmpeg -f lavfi -i "testsrc=size=320x180:rate=10:duration=8" \
    -f lavfi -i "sine=frequency=440:duration=8:sample_rate=48000" \
    -c:v libvpx -b:v 60k -g 5 -c:a libopus -b:a 24k e2e-playback.webm
  ```

The hand-written documents and all media carry the tag `e2e-fixture`, so searches can find exactly them.

## Writing tests

- **Own data.** Tests that change data create it themselves. Helpers in `support/`:
  `createUser`, `apiClientFor`, `signIn`, `createPublicDocument`, `createRoom`,
  `uploadMediaLibraryItem`. Fixture data is only read.
- **Global settings.** Tests that change settings for the whole site (announcement, footer links,
  homepage tags) go into a file named `global-settings.spec.js`. They run in the project
  `global-settings`, which depends on all other tests, so they run last; inside, they run serially
  and restore the settings. Run in parallel, an announcement shifted the header under other tests.
  A filtered run (`--spec`, `--grep`) skips the dependency. If an earlier test fails, the
  global settings tests are reported as not run.
- **Selectors.** Use roles, labels and visible text, and the application's own class names where
  nothing else exists (`section.SectionDisplay`, upload dropzones). Never a component library's class
  names (`.ant-…`): the components are replaced one type at a time in Phase 5, and the tests must pass
  before and after (D-054).
- **Components.** How a component type is driven lives in `support/components.js`, written against what
  Ant Design and Radix UI both expose (roles, ARIA attributes, the Web Animations API). Use its helpers:
  `formItem(container, /^Label$/)` for a form field (Ant Design does not link form labels to inputs),
  `chooseSelectOption` and `chooseOption` for selects, `findButtonWithTooltip` and `clickButtonWithTooltip`
  for icon-only buttons (`clickSectionAction`, `clickDocumentAction`), `panelContent` for collapsible
  panels, `waitUntilSettled` before clicking into a popup that is still opening. If a replaced component
  breaks a helper, fix the helper, not the tests.
- **Hydration.** Clicks before React has hydrated a page are lost (issue I-002). An init script
  (`guardUntilHydrated` in `support/test.js`) makes pages ignore pointer events until then, so
  Playwright waits before clicking, also after navigations the app starts itself (login redirect,
  popups). `page.goto` and `page.reload` additionally wait for hydration. For pages in another
  browser context, use `newPageIn(context)` instead of `context.newPage()`.
- **Language switch.** Use `switchLanguage(page, 'EN', 'DE - Deutsch')` from `support/language.js`.
- **New contexts.** `browser.newContext()` inherits the test's `storageState`. Pass
  `{ storageState: { cookies: [], origins: [] } }` for an anonymous visitor.
- **Errors.** Every test fails on uncaught page errors, console errors and 5xx responses. A test
  can accept specific messages with `test.use({ allowedErrors: [...] })`. Pass one RegExp or several
  strings: Playwright reads a two-element array whose second entry is an object as a fixture tuple.
  Shared allowlists live in `support/known-errors.js`, each with a reason.
- **SAML login.** The environment starts SimpleSAMLphp in Docker as a local identity provider
  (`harness/saml-idp.js`, configuration in `saml-idp/`, port 8100) that behaves like Shibboleth with its
  default settings: signed response, encrypted assertion, persistent user ID. Its keys are created on every
  start. It has the users `student1` to `student40`; every test needs its own. It is not started for the
  screenshot comparison (the login page would show one more button) and for the target `oma-web`; for
  `pnpm e2e:gallery --external`, start the environment with `E2E_GALLERY=1 pnpm e2e:serve`.
- **Media players.** `support/playback.js` uploads longer media, opens a document with one plugin and presses
  the buttons of its player. Check what the browser's media elements do (`getMediaStates`, `expectPlaying`,
  `expectPaused`), not only what the player displays. `simulateYoutube` (`support/youtube.js`) replaces
  YouTube's IFrame API with a silent player that has a clock, so plyr and the app's YouTube code run
  without the real site. Whether YouTube itself still behaves like that has to be checked by hand.
  `simulateInstrumentSamples` does the same for the piano sounds that players for notes load from the web.
- **Background jobs.** Events become notifications through a job; wait for the `events`
  collection instead of sleeping (see `tests/notifications/notifications.spec.js`).
- **Known bugs.** A test that hits a known app bug is marked `test.fail()` with a comment and listed
  below. When the bug is fixed, Playwright reports "expected to fail, but passed"; then remove
  `test.fail()`.

## Coverage

| Folder | What is covered |
| --- | --- |
| `tests/smoke` | Every page type as anonymous visitor, user and admin; pages a role may not see are denied. |
| `tests/auth` | Login, logout, redirect after login, registration with email code, password reset, profile, notification settings, role change by an admin. SAML login (`saml.spec.js`): connecting a university login to an account, logging in with it, rejected responses. |
| `tests/documents` | Creating and editing sections, metadata, revisions (history, comparison, restore), archiving, duplicating, comments, ratings, favorites. |
| `tests/categories` | Creating, editing, deleting categories, assigning documents, permissions. |
| `tests/media` | Media library upload (single, multiple, licenses), editing, filters, usage, trash, picking media in the editor. Playback (`playback.spec.js`): play, pause, seek, end, repeat, playback range, volume, speed and fullscreen of the audio, video and YouTube players, both multitrack players, the plugins that control a player, and the sound made from abc notation, MEI and MIDI files. |
| `tests/search` | Search by tags, filters by type and tag, sorting, media search. |
| `tests/rooms` | Rooms, invitations, members, room media through the CDN proxy, drafts, collaborative editing, message board, homework submissions with all input plugins, comments on submissions, closed homework. |
| `tests/plugins` | All 39 plugins: rendering for anonymous visitors, then one edit in the section editor that is saved and shown. |
| `tests/admin` | Announcement, recommended tags, footer links (`global-settings.spec.js`, run last), document validation batch, statistics. |
| `tests/notifications` | Notifications for edits of favorite documents. |
| `tests/i18n` | Switching the interface to German and back. |
| `tests/components` | The behavior of each component type that Phase 5 replaces, one file per type: tooltip, dialog and confirmation, select (pointer and keyboard), form validation (messages, `aria-invalid`, description), toast, table sorting (`aria-sort`), tabs, collapse, date picker, upload. Written and green against Ant Design before the type is replaced; run them with `--spec components/<type>` (D-054). |
| `tests/site` | The parts oma-web adds to educandu: homepage template (document cards, presentations, trust logos, hero images, scroll indicator), header logo and sticky header, mobile navigation, favicons and web manifest, Lato font, OMA texts in German, response headers, AMB metadata endpoint. |

Not covered: sending of notification emails (cron job), the real YouTube, the real instrument samples, MIDI keyboards.

## Screenshot comparison

`gallery/` takes full-page screenshots of 43 pages, 5 pages at phone size plus the open mobile
navigation, every plugin as display and editor, and the result view of gap-genius (128 screenshots,
about 3 minutes). It catches styling problems that functional tests miss, for example a plugin
that loses its styles when its code moves.

```bash
pnpm e2e:gallery:update   # take the baseline (e2e/.baseline/gallery/, git-ignored)
pnpm e2e:gallery         # compare with the baseline; differences fail the run
pnpm e2e:report          # expected, actual and diff image of every difference
```

- **Always on a fresh environment.** Run the gallery without `--external`, so it starts its own
  environment with only the fixture. Data from other test runs changes the lists on many pages.
- **The baseline comes from `oma-web`.** It is taken from the frozen production code and stays
  local: it depends on the fonts and rendering of the machine, and it can be taken again at any time
  with `E2E_TARGET=oma-web pnpm e2e:gallery:update`; it starts `oma-web` with Node 20 (through fnm). After an intended visual change, take a new one.
- **No tolerance.** The comparison allows no differing pixels (antialiasing aside); two runs on
  fresh environments produce identical screenshots.
- **Content that changes between runs is fixed before each screenshot:** dates and times, generated
  IDs (in file names and links), the random order of the homepage document cards, and `Math.random`
  (seeded, for plugins that shuffle). Stack traces in the error details are reduced to the
  error itself (D-047). Pages are scrolled to the top. The rows of the statistics
  tables are masked, because their request counts depend on the order in which pages are visited.
- **Rendering artifacts are kept out.** For a full-page screenshot Chromium fires window resize
  events, sometimes with a 1 × 1 px viewport; an init script drops those (mei-studio would show its
  "window was resized" hint). Plugins that render after the page has loaded (mei-studio's verovio
  notation) are waited for (`PLUGIN_READY` in `gallery/gallery.spec.js`), because two equal
  screenshots of the unrendered state would count as stable.
- **Changes that are meant to happen** (Phase 5, shadcn/ui; decision D-057 in the bookkeeping): the
  comparison lists the images that differ; after review, the accepted ones are taken from `oma-app`
  (`pnpm e2e:gallery:update --grep <name>`), the others stay from `oma-web`. Taken from `oma-app` so far:
  - two since Phase 4 (D-047): `plugin-gap-genius-evaluation.png`, `plugin-music-xml-viewer-display.png`;
  - 94 since Phase 5, step 1 (antd 5.29, React 19): sub-pixel shifts of text and icons in buttons, plus
    the mobile menu icon and the date range field 1 px lower, the shadow of the switch knob and a lighter
    "repeat off" icon in the player. A new baseline from `oma-web` shows these differences.

## Style comparison

`styles/` reads the computed styles of every element in the gallery's views (the views are shared in
`support/views.js`) and compares them with a baseline. It was written for Phase 5b (LESS → Tailwind, D-074), where
the look must not change, and is useful for any refactoring of styles. It runs on request only, not in CI.

```bash
pnpm e2e:styles:update   # on main (or a commit with the styles to keep): take the baseline (e2e/.baseline/styles/)
pnpm e2e:styles          # on the branch: compare; any difference fails the view's test
```

- **What is read.** Every element of the page (not inside iframes) and its `::before`, `::after` and `::placeholder`,
  identified by its path of tag names and positions (`html>body:0>div:0>…`), so changed class names don't matter.
  All properties except custom properties and the logical ones that repeat the physical ones. Each view at three
  widths: desktop (1280 px), tablet (800 px) and phone (390 px, as a touch device); the open mobile navigation at
  phone width only.
- **Three states.** At rest; with `:hover` forced on all elements; with `:focus`, `:focus-visible` and
  `:focus-within` forced on all elements. The states are forced through the DevTools protocol, so no events fire
  (no tooltips, no React state). Transitions are finished and endless animations stopped at their start first.
- **Same values, other notation.** Values that LESS and Tailwind write differently but that render the same count as
  equal: `color-mix()` and `rgba()` colors, `0%` and `0px` in background positions and gradient color stops, gradient
  directions as sides (`to bottom`) and as angles (`180deg`), the prefixed properties LESS's
  autoprefixer added (`-webkit-box-*` outside `display: -webkit-box`, `-webkit-transform` in transition lists), and
  the outline width when there is no outline.
- **Output.** A failed test lists the differences as `[state] path (tag.classes) property: baseline → actual`; all
  of them are written to `e2e/.state/styles/<width>-<view>.txt`.
- **Same content.** The views are prepared as in the gallery (fixed dates and IDs, sorted homepage cards, seeded
  `Math.random`); generated IDs in URLs are fixed too, and the rows of the statistics tables are left out. Run it
  without `--external`. Two runs on fresh environments report no differences.
- 367 views, about 8 minutes with 4 workers; the baseline is about 12 MB.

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
