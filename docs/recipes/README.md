# Recipes

Steps for common tasks. Each names an existing example to copy from. If a step no longer fits the code, correct the recipe in the same commit.

- [Add a plugin](add-a-plugin.md)
- [Add a page](add-a-page.md)
- [Add an API endpoint](add-an-api-endpoint.md)
- [Write a migration](write-a-migration.md)
- [Add a setting](add-a-setting.md)
- [Add or change a translation](add-a-translation.md)
- [Add an e2e test](add-an-e2e-test.md)

For all of them:

- New files are TypeScript. Imports name the real file with its extension. Types of data that has a Zod schema are inferred from it (`z.infer`), not written by hand.
- **A file that uses Tailwind classes needs a line `@source` in `src/tailwind.css`.** Without it, classes that no other file uses are missing, and nothing reports it.
- At the end: `pnpm lint:fix`, `pnpm typecheck`, `pnpm test`, and the e2e tests of the area ([testing.md](../testing.md)).
