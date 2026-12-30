# Add an e2e test

Examples: `e2e/tests/categories/categories.spec.js` (own data, dialogs), `e2e/tests/smoke/logged-in.spec.js` (pages by role). The helpers and rules are described in [e2e/README.md](../../e2e/README.md#writing-tests); this is the short way.

1. **Place:** the folder of the area in `e2e/tests/`. Import `test` and `expect` from `e2e/support/test.js`, not from Playwright: it waits for hydration and fails on page errors.
2. **Login:** `test.use({ storageState: authStateOf('editor') })`, for anonymous visitors `{ cookies: [], origins: [] }`.
3. **Data:** create what the test changes, with the helpers in `e2e/support/` (`createPublicDocument`, `createRoom`, `apiClientFor`, `uniqueSuffix`). The fixture (`getFixture()`) is read-only.
4. **Selectors:** roles, labels and visible text. For form fields, selects and icon buttons use the helpers in `e2e/support/components.js`.
5. **Waiting:** `await expect(…)` on what the user sees, never a fixed time.

While writing, keep the environment running:

```bash
pnpm e2e:serve                                       # terminal 1
pnpm e2e --external --spec categories --grep "name"  # terminal 2
```

It runs the production build: restart it after changing the application. To see what happens, use `pnpm e2e:debug --external --grep "name"`. Run a new test several times (`pnpm e2e --external` with a repeated `--grep`): tests run in parallel and must not depend on each other.
