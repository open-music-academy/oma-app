# Add a plugin

Example: `src/plugins/separator/`, a small plugin with a Markdown text. With media files: `src/plugins/image/`. With input from readers: `src/plugins/select-field/`. The contract is described in [plugins.md](../plugins.md).

1. **Copy** `src/plugins/separator/` to `src/plugins/<name>/` and rename the files: `<name>-info.tsx`, `-display.tsx`, `-editor.tsx`, `-icon.tsx`, `<name>.yml`.
2. **Choose the type name.** It equals the folder name and can never be changed once documents use it.
3. **Info class:** define the content schema, infer the content type from it, and write `getDefaultContent`. Check `redactContent` and `getCdnResources`: they must cover every property that can hold a media URL or Markdown.
4. **Display and editor.** The display is rendered on the server, too: use `window` and `document` only in effects and handlers.
5. **Translations** in `<name>.yml`, with the folder name as the top key and at least `name`.
6. **Register:** import and list the info class in `src/plugins/plugin-registry.ts`, and add the type name to `plugins` in `src/bootstrap/app-config.ts`, at the place where it should appear in the selector.
7. **Styles:** add `@source` lines for the display and the editor to `src/tailwind.css`, if they use classes.
8. **Unit test** `<name>-info.spec.js` for `validateContent` (the default content passes), `redactContent` and `getCdnResources`. Example: `src/plugins/image/image-info.spec.js`.
9. **e2e tests:** add a content to `PLUGIN_CONTENTS` in `e2e/fixture/plugins/contents.ts` and a case to `PLUGIN_CASES` in `e2e/tests/plugins/plugins.spec.ts`. One test fails as long as an enabled plugin has no case.

Check: `pnpm e2e --spec plugins/plugins --grep <name>`. The new plugin also appears in the screenshot comparison, which needs a baseline for it (`pnpm e2e:gallery:update --grep <name>`).
