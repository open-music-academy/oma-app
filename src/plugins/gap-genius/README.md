# Gap genius

Gap texts and footnote texts ("Gap or footnote text" in the plugin menu).

A gap is written as `(expression)(synonyms)`: the first pair of parentheses holds the word that the reader has to find, the second one further correct answers, separated by commas or semicolons. The second pair can be empty but must be there. With footnotes switched on, the second pair is the text of the footnote. Answers are compared loosely (fuse.js, `gap-manager.ts`), so small typing errors count as correct.

## Names

Documents store the type name: never change it. The translation namespace is the type name. The styles are Tailwind classes in the components.

- Type name and translation namespace: `musikisum/educandu-plugin-gap-genius`
- Translations: `gap-genius.yml`

## Origin

Formerly the separate repository `gap-genius-plugin` (version 1.0.11), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/plugins.md](../../../docs/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.
